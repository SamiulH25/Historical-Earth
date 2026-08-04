import { booleanIntersects, simplify } from '@turf/turf';
import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Feature, FeatureCollection } from 'geojson';
import { flagIdForPolity } from '../../src/lib/polity/flags.js';
import type { BorderSnapshot } from '../../src/lib/types/data.js';
import {
	buildHistoricalBasemapBorderFeatures,
	basemapPolitySetSignature,
	deriveHistoricalBasemapChangeYears
} from './historical-basemaps-borders.js';
import { HISTORICAL_BASEMAPS_SOURCE_ID } from './fetch-historical-basemaps.js';
import {
	COLONIAL_CARIBBEAN_SUPPLEMENT_CODES,
	isColonialEraYear
} from './era-rules/colonial.js';
import {
	buildScenarioBorderGeoJSON,
	CIVIL_WAR_SCENARIO_SOURCE,
	MEXICAN_AMERICAN_WAR_SCENARIO_SOURCE
} from './scenarios/index.js';
import { isMexicanAmericanWarYear } from './scenarios/mexican-american-war.js';
import {
	loadNaturalEarthAdmin0,
	getNaturalEarthCacheMtime
} from './fetch-natural-earth.js';
import { formatPolityDisplayName } from '../../src/lib/polity/displayNames.js';
import { prepareBorderFeatures } from '../../src/lib/geo/borderGeometry.js';
import { loadLabelAnchors, resolveLabelCentroid } from './label-anchors.js';
import { getPolityMetadata } from './government-types.js';
import { getLeaderForYear } from './polity-leaders.js';
import { readNaturalEarthIso2 } from './iso-codes.js';

const CIVIL_WAR_STATES_SOURCE_ID = 'historical-earth/civil-war-states';

const PICK_ID_PREFIX = 'polity:';

const __dirname = dirname(fileURLToPath(import.meta.url));
const CACHE_DIR = join(__dirname, 'cache');
const SIMPLIFIED_CACHE_FILE = join(CACHE_DIR, 'ne_na_admin0_simplified.json');
const SIMPLIFIED_META_FILE = join(CACHE_DIR, 'ne_na_simplified.meta.json');

const SIMPLIFY_TOLERANCE = 0.015;
const NATURAL_EARTH_SOURCE_ID = 'natural-earth/ne_50m_admin_0_countries';
const MIXED_SOURCE_ID = `${HISTORICAL_BASEMAPS_SOURCE_ID}+${NATURAL_EARTH_SOURCE_ID}`;

/** Modern snapshots: Natural Earth coastlines replace coarse Cliopatria mainland polygons. */
const MODERN_NE_MAINLAND_CODES = new Set([
	'US',
	'CA',
	'MX',
	'CU',
	'GT',
	'BZ',
	'HN',
	'NI',
	'CR',
	'PA',
	'CO',
	'VE',
	'GY',
	'HT',
	'DO',
	'JM',
	'BB',
	'AG',
	'GD',
	'BS',
	'TT'
]);

const MAW_NE_REPLACE_CODES = new Set(['US', 'MX', 'CA']);

/** Manual label anchors [lon, lat] when pointOnFeature lands outside visible territory. */
const LABEL_ANCHOR_OVERRIDES: Record<string, [number, number]> = {
	PM: [-56.18, 46.78]
};

/** ISO 3166-1 alpha-2 codes for v1 North America focus. */
const NA_COUNTRY_CODES = new Set([
	'US',
	'CA',
	'MX',
	'AG',
	'BS',
	'BB',
	'CU',
	'DM',
	'GD',
	'HT',
	'JM',
	'KN',
	'LC',
	'VC',
	'TT',
	'BZ',
	'GT',
	'HN',
	'NI',
	'CR',
	'PA',
	'GL',
	'CO',
	'VE',
	'GY',
	'PR',
	'VI',
	'KY',
	'AW',
	'CW',
	'SX',
	'BQ',
	'GP',
	'MQ',
	'BL',
	'MF',
	'PM',
	'TC',
	'BM',
	'AI',
	'MS',
	'VG'
]);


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

async function replaceWithNaturalEarth(
	features: Feature[],
	year: number,
	codes: Set<string>,
	labelAnchors: Record<string, [number, number]>
): Promise<Feature[]> {
	const stripped = features.filter((feature) => {
		const code = String(feature.properties?.countryCode ?? '').toUpperCase();
		return !code || !codes.has(code);
	});

	const neBase = await buildSimplifiedNorthAmericaFeatures();
	const replacements = neBase
		.filter((feature) => {
			const code = readIso2(feature.properties as Record<string, unknown> | null);
			return code && codes.has(code);
		})
		.map((feature) => annotateNaturalEarthFeature(feature, year, labelAnchors));

	return [...stripped, ...replacements];
}

function readIso2(properties: Record<string, unknown> | null): string {
	return readNaturalEarthIso2(properties);
}

function readName(properties: Record<string, unknown> | null): string {
	if (!properties) return 'Unknown';
	return String(properties.NAME ?? properties.name ?? properties.ADMIN ?? 'Unknown');
}

function isNorthAmericaFeature(properties: Record<string, unknown> | null): boolean {
	if (!properties) return false;

	const continent = String(properties.CONTINENT ?? properties.continent ?? '');
	if (continent === 'North America') return true;

	const iso2 = readIso2(properties);
	if (iso2 && iso2 !== '-99' && NA_COUNTRY_CODES.has(iso2)) return true;

	return false;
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

	let displayRawName = rawName;
	if (code === 'CA' && year < 1867) {
		displayRawName = 'British North America';
	}

	const name = formatPolityDisplayName(displayRawName);
	const metadata = code ? getPolityMetadata(code) : getPolityMetadata('');
	const leader = code ? getLeaderForYear(code, year) : undefined;
	const pickId = code ? `${PICK_ID_PREFIX}${code}` : `${PICK_ID_PREFIX}${name}`;

	const mergedAnchors =
		code && LABEL_ANCHOR_OVERRIDES[code]
			? { ...labelAnchors, [code]: LABEL_ANCHOR_OVERRIDES[code] }
			: labelAnchors;
	const labelCentroid = resolveLabelCentroid(feature, code, rawName, mergedAnchors);
	const labelCentroidLon = labelCentroid?.lon;
	const labelCentroidLat = labelCentroid?.lat;

	return {
		...feature,
		id: code ?? name,
		properties: {
			...props,
			name,
			polity: displayRawName,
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
			flagId: flagIdForPolity({ countryCode: code, name: rawName, year })
		}
	};
}

function loadSimplifiedCache(sourceMtime: number): Feature[] | null {
	if (!existsSync(SIMPLIFIED_CACHE_FILE) || !existsSync(SIMPLIFIED_META_FILE)) {
		return null;
	}
	try {
		const meta = JSON.parse(readFileSync(SIMPLIFIED_META_FILE, 'utf8')) as {
			sourceMtime?: number;
			tolerance?: number;
		};
		if (meta.sourceMtime !== sourceMtime || meta.tolerance !== SIMPLIFY_TOLERANCE) {
			return null;
		}
		const parsed = JSON.parse(readFileSync(SIMPLIFIED_CACHE_FILE, 'utf8')) as Feature[];
		return Array.isArray(parsed) ? parsed : null;
	} catch {
		return null;
	}
}

function writeSimplifiedCache(features: Feature[], sourceMtime: number): void {
	mkdirSync(CACHE_DIR, { recursive: true });
	writeFileSync(SIMPLIFIED_CACHE_FILE, JSON.stringify(features), 'utf8');
	writeFileSync(
		SIMPLIFIED_META_FILE,
		JSON.stringify({ sourceMtime, tolerance: SIMPLIFY_TOLERANCE, count: features.length }),
		'utf8'
	);
}

async function buildSimplifiedNorthAmericaFeatures(): Promise<Feature[]> {
	const sourceMtime = getNaturalEarthCacheMtime();
	const cached = loadSimplifiedCache(sourceMtime);
	if (cached) {
		return cached;
	}

	console.log('Loading Natural Earth admin-0 (supplemental)…');
	const world = await loadNaturalEarthAdmin0();

	const filtered = world.features.filter((f) =>
		isNorthAmericaFeature(f.properties as Record<string, unknown> | null)
	);

	if (filtered.length === 0) {
		throw new Error('No North America country features extracted from Natural Earth');
	}

	console.log(`Simplifying ${filtered.length} Natural Earth geometries (tolerance ${SIMPLIFY_TOLERANCE}°)…`);

	const simplified: Feature[] = [];
	for (const feature of filtered) {
		simplified.push(simplifyFeature(feature as Feature));
	}

	writeSimplifiedCache(simplified, sourceMtime);
	return simplified;
}

function isCoveredByCliopatria(neFeature: Feature, cliopatriaFeatures: Feature[]): boolean {
	const code = readIso2(neFeature.properties as Record<string, unknown> | null);
	if (code && code !== '-99') {
		const coded = cliopatriaFeatures.some(
			(f) => String(f.properties?.countryCode ?? '').toUpperCase() === code
		);
		if (coded) return true;
	}

	try {
		return cliopatriaFeatures.some((cp) => booleanIntersects(cp, neFeature));
	} catch {
		return false;
	}
}

function isAllowedNaturalEarthSupplement(code: string, year: number): boolean {
	if (!NA_COUNTRY_CODES.has(code)) return false;
	// Colonial era: only Caribbean / small territories — mainland comes from clipped Cliopatria empires.
	if (isColonialEraYear(year)) {
		return COLONIAL_CARIBBEAN_SUPPLEMENT_CODES.has(code);
	}
	return true;
}

function mergeSupplementalNaturalEarth(
	cliopatriaFeatures: Feature[],
	year: number,
	labelAnchors: Record<string, [number, number]>
): Promise<Feature[]> {
	return buildSimplifiedNorthAmericaFeatures().then((neBase) => {
		const supplemental = neBase
			.filter((feature) => {
				const code = readIso2(feature.properties as Record<string, unknown> | null);
				if (!code || code === '-99') return false;
				if (!isAllowedNaturalEarthSupplement(code, year)) return false;
				return !isCoveredByCliopatria(feature, cliopatriaFeatures);
			})
			.map((feature) => annotateNaturalEarthFeature(feature, year, labelAnchors));

		return [...cliopatriaFeatures, ...supplemental];
	});
}

export async function buildNorthAmericaBorderGeoJSON(year: number): Promise<FeatureCollection> {
	const labelAnchors = await loadLabelAnchors(LABEL_ANCHOR_OVERRIDES);
	let basemapFeatures = await buildHistoricalBasemapBorderFeatures(year);

	if (year >= 1900) {
		basemapFeatures = await replaceWithNaturalEarth(
			basemapFeatures,
			year,
			MODERN_NE_MAINLAND_CODES,
			labelAnchors
		);
	} else if (isMexicanAmericanWarYear(year)) {
		basemapFeatures = await replaceWithNaturalEarth(
			basemapFeatures,
			year,
			MAW_NE_REPLACE_CODES,
			labelAnchors
		);
	}

	const scenarioGeo = await buildScenarioBorderGeoJSON(`${year}-01-01`, basemapFeatures);

	if (scenarioGeo) {
		let features = prepareBorderFeatures(
			await mergeSupplementalNaturalEarth(scenarioGeo.features, year, labelAnchors),
			{ excludeAmericasSlivers: true }
		);
		const supplementalCount = features.length - scenarioGeo.features.length;

		console.log(
			`Border geometry: ${features.length} polities for ${year} (scenario override + ${supplementalCount} Natural Earth)`
		);

		return { type: 'FeatureCollection', features };
	}

	let features = resolveModernBorderDuplicates(
		await mergeSupplementalNaturalEarth(basemapFeatures, year, labelAnchors),
		year
	);
	features = prepareBorderFeatures(features, { excludeAmericasSlivers: true });

	console.log(
		`Border geometry: ${features.length} polities for ${year} (${basemapFeatures.length} historical-basemaps + supplemental Natural Earth)`
	);

	return { type: 'FeatureCollection', features };
}

export async function buildBorderSnapshot(year: number): Promise<BorderSnapshot> {
	const geojson = await buildNorthAmericaBorderGeoJSON(year);
	const hasNe = geojson.features.some((f) => f.properties?.source === NATURAL_EARTH_SOURCE_ID);
	const usesCivilWarScenario = geojson.features.some(
		(f) => f.properties?.source === CIVIL_WAR_STATES_SOURCE_ID
	);
	const usesMexicanWarScenario = geojson.features.some(
		(f) => String(f.properties?.source ?? '').startsWith('historical-earth/mexican-american-war')
	);

	let source = HISTORICAL_BASEMAPS_SOURCE_ID;
	if (usesCivilWarScenario) {
		source = hasNe ? `${CIVIL_WAR_SCENARIO_SOURCE}+${NATURAL_EARTH_SOURCE_ID}` : CIVIL_WAR_SCENARIO_SOURCE;
	} else if (usesMexicanWarScenario) {
		source = hasNe
			? `${MEXICAN_AMERICAN_WAR_SCENARIO_SOURCE}+${NATURAL_EARTH_SOURCE_ID}`
			: MEXICAN_AMERICAN_WAR_SCENARIO_SOURCE;
	} else if (hasNe) {
		source = MIXED_SOURCE_ID;
	}

	return {
		date: `${year}-01-01`,
		geojson,
		source
	};
}

/** Anchor years for scrubbing plus Cliopatria transition years in the Americas. */
export const BORDER_SNAPSHOT_ANCHOR_YEARS = [
	1600,
	1700,
	1776,
	1783,
	1803,
	1821,
	1836,
	1845,
	1846,
	1848,
	1860,
	1861,
	1866,
	1898,
	1910,
	1945,
	1950,
	1960,
	1970,
	2000,
	2010,
	2020,
	2024
] as const;

export async function resolveBorderSnapshotYears(): Promise<number[]> {
	const changeYears = await deriveHistoricalBasemapChangeYears(
		1600,
		Math.min(new Date().getFullYear(), 2024)
	);
	const candidates = [...new Set<number>([...BORDER_SNAPSHOT_ANCHOR_YEARS, ...changeYears])].sort(
		(a, b) => a - b
	);

	const years: number[] = [];
	let lastSignature = '';

	for (const year of candidates) {
		const basemapFeatures = await buildHistoricalBasemapBorderFeatures(year);
		const signature = basemapPolitySetSignature(basemapFeatures);
		const isAnchor = (BORDER_SNAPSHOT_ANCHOR_YEARS as readonly number[]).includes(year);

		if (isAnchor || signature !== lastSignature) {
			years.push(year);
			lastSignature = signature;
		}
	}

	return years;
}

export async function buildAllBorderSnapshots(
	years?: readonly number[]
): Promise<BorderSnapshot[]> {
	const snapshotYears = years ?? await resolveBorderSnapshotYears();
	const snapshots: BorderSnapshot[] = [];

	for (const year of snapshotYears) {
		snapshots.push(await buildBorderSnapshot(year));
	}

	return snapshots;
}

/** @deprecated Use resolveBorderSnapshotYears() — kept for scripts that import a static list. */
export const BORDER_SNAPSHOT_YEARS = BORDER_SNAPSHOT_ANCHOR_YEARS;
