import { simplify } from '@turf/turf';
import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Feature, FeatureCollection } from 'geojson';
import { flagIdForPolity } from '../../src/lib/polity/flags.js';
import type { BorderSnapshot } from '../../src/lib/types/data.js';
import {
	BORDER_SNAPSHOT_MIN_YEAR,
	getBorderEra,
	MEDIEVAL_ANCHOR_YEARS,
	MODERN_FROM
} from './border-era.js';
import {
	buildCShapesBorderFeatures,
	cshapesPolitySetSignature,
	deriveCShapesChangeYears
} from './cshapes-borders.js';
import { CSHAPES_SOURCE_ID } from './fetch-cshapes.js';
import {
	buildCliopatriaWorldBorderFeatures,
	cliopatriaWorldPolitySetSignature,
	deriveCliopatriaWorldChangeYears
} from './cliopatria-world-borders.js';
import { CLIOPATRIA_WORLD_SOURCE_ID } from './cliopatria-world-borders.js';
import {
	buildHistoricalBasemapBorderFeatures,
	deriveHistoricalBasemapChangeYears
} from './historical-basemaps-borders.js';
import { buildMedievalPlaceholderFeatures } from './medieval-placeholders.js';
import { filterDisplayedPolities } from './cliopatria-filters.js';
import {
	filterColonialEraAreaThreshold,
	filterColonialEraRenderFeatures
} from './era-rules/colonial-render.js';
import { EARLY_MODERN_FROM, isColonialEraYear, isEarlyModernYear } from './era-rules/colonial.js';
import { resolveOverlappingPolities } from './era-rules/overlaps.js';
import {
	buildScenarioBorderGeoJSON,
	CIVIL_WAR_SCENARIO_SOURCE,
	MEXICAN_AMERICAN_WAR_SCENARIO_SOURCE,
	WW2_SCENARIO_SOURCE
} from './scenarios/index.js';
import { formatPolityDisplayName } from '../../src/lib/polity/displayNames.js';
import {
	mergeTerritoriesByCountryCode,
	prepareBorderFeatures
} from '../../src/lib/geo/borderGeometry.js';
import { getPolityMetadata } from './government-types.js';
import { getLeaderForYear } from './polity-leaders.js';
import { readNaturalEarthIso2 } from './iso-codes.js';
import { loadMergedRegionalData } from './regions/merge.js';
import { loadLabelAnchors, resolveLabelCentroid } from './label-anchors.js';
import { loadNaturalEarthAdmin0, getNaturalEarthCacheMtime } from './fetch-natural-earth.js';
import {
	SUB_YEAR_SNAPSHOT_DATES_BY_YEAR,
	WAR_TRANSITION_ANCHOR_YEARS
} from './war-transition-anchors.js';
import { WW2_SNAPSHOT_DATES } from './scenarios/ww2.js';

const CIVIL_WAR_STATES_SOURCE_ID = 'historical-earth/civil-war-states';
const PICK_ID_PREFIX = 'polity:';
const __dirname = dirname(fileURLToPath(import.meta.url));
const CACHE_DIR = join(__dirname, 'cache');
const WORLD_SIMPLIFIED_CACHE = join(CACHE_DIR, 'ne_world_admin0_simplified.json');
const WORLD_SIMPLIFIED_META = join(CACHE_DIR, 'ne_world_simplified.meta.json');
const SIMPLIFY_TOLERANCE = 0.015;
const NATURAL_EARTH_SOURCE_ID = 'natural-earth/ne_50m_admin_0_countries';

/** Key political transition years worldwide + regional anchors (merged at build). */
export const WORLD_BORDER_ANCHOR_YEARS = [
	...MEDIEVAL_ANCHOR_YEARS,
	1600,
	1648,
	1650,
	1700,
	1713,
	1715,
	1750,
	1763,
	1776,
	1783,
	1789,
	1800,
	1803,
	1815,
	1821,
	1836,
	1845,
	1846,
	1848,
	1860,
	1861,
	1866,
	1871,
	1910,
	1914,
	1918,
	1919,
	1920,
	1923,
	1939,
	1945,
	1947,
	1949,
	1960,
	1962,
	1989,
	1991,
	1898,
	1950,
	1970,
	2000,
	2010,
	2020,
	2024
] as const;

function readIso2(properties: Record<string, unknown> | null): string {
	return readNaturalEarthIso2(properties);
}

function readName(properties: Record<string, unknown> | null): string {
	if (!properties) return 'Unknown';
	return String(properties.NAME ?? properties.name ?? properties.ADMIN ?? 'Unknown');
}

function simplifyFeature(feature: Feature): Feature {
	try {
		return simplify(feature, { tolerance: SIMPLIFY_TOLERANCE, highQuality: false }) as Feature;
	} catch {
		return feature;
	}
}

function annotateNaturalEarthFeature(
	feature: Feature,
	year: number,
	labelAnchors: Record<string, [number, number]>
): Feature {
	const props = feature.properties ?? {};
	const rawName = readName(props);
	const countryCode = readIso2(props);
	const code = countryCode !== '-99' && countryCode ? countryCode : undefined;
	const name = formatPolityDisplayName(rawName);
	const metadata = code ? getPolityMetadata(code, year) : getPolityMetadata('');
	const leader = code ? getLeaderForYear(code, year) : undefined;
	const pickId = code ? `${PICK_ID_PREFIX}${code}` : `${PICK_ID_PREFIX}${name}`;

	const labelCentroid = resolveLabelCentroid(feature, code, rawName, labelAnchors);
	const labelCentroidLon = labelCentroid?.lon;
	const labelCentroidLat = labelCentroid?.lat;

	return {
		...feature,
		id: code ?? name,
		properties: {
			...props,
			name,
			polity: rawName,
			countryCode: code,
			governmentType: metadata.governmentType,
			polityType: metadata.polityType,
			historicalEarthId: pickId,
			snapshotYear: year,
			leaderName: leader?.leaderName,
			leaderTitle: leader?.leaderTitle,
			labelCentroidLon,
			labelCentroidLat,
			simplified: true,
			simplifyToleranceDeg: SIMPLIFY_TOLERANCE,
			source: NATURAL_EARTH_SOURCE_ID,
			curated: true,
			flagId: flagIdForPolity({ countryCode: code, name: rawName, year })
		}
	};
}

function loadWorldSimplifiedCache(sourceMtime: number): Feature[] | null {
	if (!existsSync(WORLD_SIMPLIFIED_CACHE) || !existsSync(WORLD_SIMPLIFIED_META)) return null;
	try {
		const meta = JSON.parse(readFileSync(WORLD_SIMPLIFIED_META, 'utf8')) as {
			sourceMtime?: number;
			tolerance?: number;
		};
		if (meta.sourceMtime !== sourceMtime || meta.tolerance !== SIMPLIFY_TOLERANCE) return null;
		const parsed = JSON.parse(readFileSync(WORLD_SIMPLIFIED_CACHE, 'utf8')) as Feature[];
		return Array.isArray(parsed) ? parsed : null;
	} catch {
		return null;
	}
}

function writeWorldSimplifiedCache(features: Feature[], sourceMtime: number): void {
	mkdirSync(CACHE_DIR, { recursive: true });
	writeFileSync(WORLD_SIMPLIFIED_CACHE, JSON.stringify(features), 'utf8');
	writeFileSync(
		WORLD_SIMPLIFIED_META,
		JSON.stringify({ sourceMtime, tolerance: SIMPLIFY_TOLERANCE, count: features.length }),
		'utf8'
	);
}

async function buildSimplifiedWorldFeatures(): Promise<Feature[]> {
	const sourceMtime = getNaturalEarthCacheMtime();
	const cached = loadWorldSimplifiedCache(sourceMtime);
	if (cached) return cached;

	console.log('Loading Natural Earth admin-0 (worldwide)…');
	const world = await loadNaturalEarthAdmin0();
	const simplified: Feature[] = [];
	for (const feature of world.features) {
		const code = readIso2(feature.properties as Record<string, unknown> | null);
		if (!code || code === '-99') continue;
		simplified.push(simplifyFeature(feature as Feature));
	}

	writeWorldSimplifiedCache(simplified, sourceMtime);
	return simplified;
}

async function buildNaturalEarthBorderFeatures(
	year: number,
	labelAnchors: Record<string, [number, number]>
): Promise<Feature[]> {
	const neBase = await buildSimplifiedWorldFeatures();
	return neBase.map((feature) => annotateNaturalEarthFeature(feature, year, labelAnchors));
}

function resolveModernBorderDuplicates(features: Feature[], year: number): Feature[] {
	if (year < 1900) return features;

	const byCode = new Map<string, Feature>();
	const unkeyed: Feature[] = [];

	for (const feature of features) {
		const code =
			typeof feature.properties?.countryCode === 'string'
				? feature.properties.countryCode.toUpperCase()
				: undefined;
		if (!code) {
			unkeyed.push(feature);
			continue;
		}

		const existing = byCode.get(code);
		if (!existing) {
			byCode.set(code, feature);
			continue;
		}

		const existingIsNe = existing.properties?.source === NATURAL_EARTH_SOURCE_ID;
		const incomingIsNe = feature.properties?.source === NATURAL_EARTH_SOURCE_ID;
		if (incomingIsNe && !existingIsNe) {
			byCode.set(code, feature);
		}
	}

	return [...byCode.values(), ...unkeyed];
}

/** Merge North America scenario overrides (Civil War, Mexican–American War) into world features. */
async function applyNorthAmericaScenarios(
	worldFeatures: Feature[],
	date: string
): Promise<Feature[]> {
	const scenarioGeo = await buildScenarioBorderGeoJSON(date, worldFeatures);
	if (!scenarioGeo) return worldFeatures;

	const overrideCodes = new Set(
		scenarioGeo.features
			.map((f) => String(f.properties?.countryCode ?? '').toUpperCase())
			.filter(Boolean)
	);

	if (overrideCodes.size === 0) return worldFeatures;

	const stripped = worldFeatures.filter((f) => {
		const code = String(f.properties?.countryCode ?? '').toUpperCase();
		return !overrideCodes.has(code);
	});

	return [...stripped, ...scenarioGeo.features];
}

async function buildModernBorderFeatures(
	year: number,
	labelAnchors: Record<string, [number, number]>
): Promise<Feature[]> {
	return buildNaturalEarthBorderFeatures(year, labelAnchors);
}

async function buildCshapesEraBorderFeatures(
	year: number,
	labelAnchors: Record<string, [number, number]>,
	date: string
): Promise<Feature[]> {
	let features = await buildCShapesBorderFeatures(year, labelAnchors, date);
	features = await applyNorthAmericaScenarios(features, date);
	features = await applyEuropeScenarios(features, date);
	return resolveModernBorderDuplicates(features, year);
}

/** Merge WW2 occupation scenario overrides into cshapes-era world features. */
async function applyEuropeScenarios(
	worldFeatures: Feature[],
	date: string
): Promise<Feature[]> {
	const { buildWw2BorderGeoJSON, isWw2Date } = await import('./scenarios/ww2.js');
	if (!isWw2Date(date)) return worldFeatures;

	const scenarioGeo = await buildWw2BorderGeoJSON(date, worldFeatures);
	if (!scenarioGeo.features.length) return worldFeatures;

	return scenarioGeo.features;
}

async function buildCliopatriaEraBorderFeatures(
	year: number,
	labelAnchors: Record<string, [number, number]>,
	date: string
): Promise<Feature[]> {
	const basemapFeatures = await buildHistoricalBasemapBorderFeatures(year, { scope: 'world' });
	const basemapCoded = basemapFeatures.filter((f) => f.properties?.countryCode);
	const basemapUncoded = basemapFeatures.filter((f) => !f.properties?.countryCode);
	const basemapMerged = mergeTerritoriesByCountryCode(basemapCoded);
	const overrideCodes = new Set(
		basemapMerged.map((f) => String(f.properties?.countryCode ?? '').toUpperCase()).filter(Boolean)
	);

	let cliopatria = await buildCliopatriaWorldBorderFeatures(year, labelAnchors);
	cliopatria = filterDisplayedPolities(cliopatria, year);
	cliopatria = cliopatria.filter((f) => {
		const code = String(f.properties?.countryCode ?? '').toUpperCase();
		return !code || !overrideCodes.has(code);
	});

	let features = [...cliopatria, ...basemapMerged, ...basemapUncoded];

	if (isEarlyModernYear(year)) {
		// Overlap rules run BEFORE the uncoded drop so rule triggers (Tibet,
		// Siam, constituent states) are still visible to the rule engine.
		features = resolveOverlappingPolities(features, year);
		features = filterColonialEraRenderFeatures(features, year);
		features = filterColonialEraAreaThreshold(features, year);
	}

	if (year < EARLY_MODERN_FROM) {
		// Medieval era: fill Cliopatria's coverage gaps (pre-Columbian Americas,
		// Aboriginal Australia, Zimbabwe-complex) with hand-authored placeholders.
		features = [...features, ...buildMedievalPlaceholderFeatures(year)];
	}

	features = await applyNorthAmericaScenarios(features, date);
	return features;
}

export async function buildWorldBorderGeoJSON(date: string): Promise<FeatureCollection> {
	const year = Number.parseInt(date.slice(0, 4), 10) || BORDER_SNAPSHOT_MIN_YEAR;
	const labelAnchors = await loadLabelAnchors();
	const era = getBorderEra(year);

	let features: Feature[];
	switch (era) {
		case 'modern':
			features = await buildModernBorderFeatures(year, labelAnchors);
			break;
		case 'cshapes':
			features = await buildCshapesEraBorderFeatures(year, labelAnchors, date);
			break;
		case 'cliopatria':
			features = await buildCliopatriaEraBorderFeatures(year, labelAnchors, date);
			break;
	}

	features = prepareBorderFeatures(features);
	console.log(`World borders (${era}): ${features.length} polities for ${date}`);

	return { type: 'FeatureCollection', features };
}

function resolveSnapshotSource(
	year: number,
	geojson: FeatureCollection
): string {
	const era = getBorderEra(year);
	const usesCivilWarScenario = geojson.features.some(
		(f) => f.properties?.source === CIVIL_WAR_STATES_SOURCE_ID
	);
	const usesMexicanWarScenario = geojson.features.some(
		(f) => String(f.properties?.source ?? '').startsWith('historical-earth/mexican-american-war')
	);
	const usesWw2Scenario = geojson.features.some(
		(f) => String(f.properties?.source ?? '') === WW2_SCENARIO_SOURCE
	);
	const usesMapimportWw2 = geojson.features.some((f) =>
		String(f.properties?.source ?? '').startsWith('mapimport:ww2-europe-1942-colored')
	);

	if (usesMapimportWw2) {
		return 'mapimport:ww2-europe-1942-colored';
	}

	if (usesCivilWarScenario) {
		return era === 'cshapes'
			? `${CIVIL_WAR_SCENARIO_SOURCE}+${CSHAPES_SOURCE_ID}`
			: CIVIL_WAR_SCENARIO_SOURCE;
	}
	if (usesMexicanWarScenario) {
		return era === 'cshapes'
			? `${MEXICAN_AMERICAN_WAR_SCENARIO_SOURCE}+${CSHAPES_SOURCE_ID}`
			: MEXICAN_AMERICAN_WAR_SCENARIO_SOURCE;
	}
	if (usesWw2Scenario) {
		return `${WW2_SCENARIO_SOURCE}+${CSHAPES_SOURCE_ID}`;
	}

	switch (era) {
		case 'modern':
			return NATURAL_EARTH_SOURCE_ID;
		case 'cshapes':
			return CSHAPES_SOURCE_ID;
		case 'cliopatria':
			return CLIOPATRIA_WORLD_SOURCE_ID;
	}
}

export async function buildBorderSnapshot(date: string): Promise<BorderSnapshot> {
	const geojson = await buildWorldBorderGeoJSON(date);
	return {
		date,
		geojson,
		source: resolveSnapshotSource(Number.parseInt(date.slice(0, 4), 10) || BORDER_SNAPSHOT_MIN_YEAR, geojson)
	};
}

async function politySetSignatureForYear(year: number): Promise<string> {
	const era = getBorderEra(year);
	switch (era) {
		case 'modern': {
			const ne = await buildNaturalEarthBorderFeatures(year, {});
			return ne
				.map((f) => String(f.properties?.countryCode ?? f.properties?.name ?? ''))
				.sort()
				.join('|');
		}
		case 'cshapes': {
			const features = await buildCShapesBorderFeatures(year, {});
			return cshapesPolitySetSignature(features);
		}
		case 'cliopatria': {
			const features = await buildCliopatriaEraBorderFeatures(year, {}, `${year}-01-01`);
			return cliopatriaWorldPolitySetSignature(features);
		}
	}
}

export async function resolveBorderSnapshotYears(): Promise<number[]> {
	const merged = await loadMergedRegionalData();
	const [cliopatriaChanges, cshapesChanges, basemapChanges] = await Promise.all([
		deriveCliopatriaWorldChangeYears(BORDER_SNAPSHOT_MIN_YEAR),
		deriveCShapesChangeYears(),
		deriveHistoricalBasemapChangeYears(BORDER_SNAPSHOT_MIN_YEAR, MODERN_FROM - 1)
	]);

	const candidates = [
		...new Set<number>([
			...WORLD_BORDER_ANCHOR_YEARS,
			...WAR_TRANSITION_ANCHOR_YEARS,
			...merged.anchorYears,
			...cliopatriaChanges,
			...cshapesChanges,
			...basemapChanges
		])
	]
		.filter((year) => year >= BORDER_SNAPSHOT_MIN_YEAR)
		.sort((a, b) => a - b);

	const years: number[] = [];
	let lastSignature = '';

	for (const year of candidates) {
		const signature = await politySetSignatureForYear(year);
		const isAnchor = (WORLD_BORDER_ANCHOR_YEARS as readonly number[]).includes(year);

		if (isAnchor || signature !== lastSignature) {
			years.push(year);
			lastSignature = signature;
		}
	}

	return years;
}

export async function resolveBorderSnapshotDates(): Promise<string[]> {
	const years = await resolveBorderSnapshotYears();

	const dateSet = new Set<string>();
	for (const year of years) {
		if (year === 1861) {
			const { CIVIL_WAR_SNAPSHOT_DATES } = await import('./scenarios/civil-war.js');
			for (const d of CIVIL_WAR_SNAPSHOT_DATES) dateSet.add(d);
		} else if (SUB_YEAR_SNAPSHOT_DATES_BY_YEAR[year]) {
			for (const d of SUB_YEAR_SNAPSHOT_DATES_BY_YEAR[year]) dateSet.add(d);
		} else {
			dateSet.add(`${year}-01-01`);
		}
	}

	// WW2 occupation sub-snapshots (some overlap with war-transition anchors).
	for (const d of WW2_SNAPSHOT_DATES) dateSet.add(d);

	return [...dateSet].sort();
}

export async function buildAllBorderSnapshots(
	dates?: readonly string[]
): Promise<BorderSnapshot[]> {
	const snapshotDates = dates ?? (await resolveBorderSnapshotDates());
	const snapshots: BorderSnapshot[] = [];

	for (const date of snapshotDates) {
		snapshots.push(await buildBorderSnapshot(date));
	}

	return snapshots;
}

export const BORDER_SNAPSHOT_ANCHOR_YEARS = WORLD_BORDER_ANCHOR_YEARS;
