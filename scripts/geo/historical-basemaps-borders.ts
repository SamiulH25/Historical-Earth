import {
	area,
	bboxClip,
	bboxPolygon,
	booleanIntersects,
	pointOnFeature,
	simplify,
	type Feature,
	type FeatureCollection,
	type MultiPolygon,
	type Polygon
} from '@turf/turf';
import { formatPolityDisplayName } from '../../src/lib/polity/displayNames.js';
import { flagIdForCountryCode } from '../../src/lib/polity/flags.js';
import { AMERICAS_BBOX } from './americas-bbox.js';
import { loadMergedRegionalData } from './regions/merge.js';
import { getPolityMetadata } from './government-types.js';
import { getLeaderForYear } from './polity-leaders.js';
import {
	HISTORICAL_BASEMAP_CE_YEARS,
	HISTORICAL_BASEMAPS_SOURCE_ID,
	loadHistoricalBasemapCollection,
	resolveHistoricalBasemapYear
} from './fetch-historical-basemaps.js';

const PICK_ID_PREFIX = 'polity:';
const SIMPLIFY_TOLERANCE = 0.012;

export type BorderBuildScope = 'americas' | 'world';

export interface BasemapBuildOptions {
	scope?: BorderBuildScope;
	nameCountryCode?: Record<string, string>;
	labelAnchors?: Record<string, [number, number]>;
}

type PolyFeature = Feature<Polygon | MultiPolygon>;

const BASE_LABEL_ANCHOR_OVERRIDES: Record<string, [number, number]> = {
	US: [-98.5, 39.8],
	Canada: [-98, 60],
	Mexico: [-102.5, 23.5],
	Cuba: [-79.5, 21.5],
	Greenland: [-42, 72],
	GL: [-42, 72],
	RU: [95, 62],
	CN: [104, 35],
	BR: [-52, -12],
	AU: [134, -25],
	IN: [78, 22],
	DE: [10.5, 51],
	FR: [2.5, 46.5],
	GB: [-2, 54],
	EG: [30, 27],
	ZA: [25, -29],
	NG: [8, 10],
	JP: [138, 36],
	ID: [118, -2]
};

const BASE_NAME_COUNTRY_CODE: Record<string, string> = {
	'United States': 'US',
	'United States of America': 'US',
	Canada: 'CA',
	Mexico: 'MX',
	Greenland: 'GL',
	Cuba: 'CU',
	'Cuba (Spain)': 'CU',
	'Hispaniola (Spain)': 'HT',
	Spain: 'ES',
	'Vice-Royalty of New Spain': 'MX',
	'Vice Royalty of New Spain': 'MX',
	'Russian Empire': 'RU',
	Russia: 'RU',
	'United Kingdom of Great Britain and Ireland': 'GB',
	'United Kingdom': 'GB',
	France: 'FR',
	'British Guiana': 'GY',
	'United States Virgin Islands': 'VI',
	Colombia: 'CO',
	Venezuela: 'VE',
	Guyana: 'GY',
	Haiti: 'HT',
	'Dominican Republic': 'DO',
	Jamaica: 'JM',
	Nicaragua: 'NI',
	'Costa Rica': 'CR',
	Panama: 'PA',
	Belize: 'BZ',
	Guatemala: 'GT',
	Honduras: 'HN',
	'El Salvador': 'SV',
	Trinidad: 'TT',
	'Trinidad and Tobago': 'TT',
	Bahamas: 'BS',
	'Antigua and Barbuda': 'AG',
	Dominica: 'DM',
	'Saint Lucia': 'LC',
	Guadeloupe: 'GP',
	Martinique: 'MQ',
	'Puerto Rico': 'PR',
	Germany: 'DE',
	Italy: 'IT',
	China: 'CN',
	Japan: 'JP',
	Brazil: 'BR',
	India: 'IN',
	Australia: 'AU',
	Egypt: 'EG',
	Turkey: 'TR',
	'Ottoman Empire': 'TR',
	'Soviet Union': 'RU',
	Poland: 'PL',
	Netherlands: 'NL',
	Belgium: 'BE',
	Portugal: 'PT',
	Greece: 'GR',
	Sweden: 'SE',
	Norway: 'NO',
	Denmark: 'DK',
	Finland: 'FI',
	Austria: 'AT',
	Hungary: 'HU',
	Romania: 'RO',
	Argentina: 'AR',
	Chile: 'CL',
	Peru: 'PE',
	'South Africa': 'ZA',
	Nigeria: 'NG',
	Iran: 'IR',
	Persia: 'IR',
	'Saudi Arabia': 'SA',
	Israel: 'IL',
	Pakistan: 'PK',
	Indonesia: 'ID',
	Thailand: 'TH',
	Vietnam: 'VN',
	Philippines: 'PH',
	Korea: 'KR',
	'New Zealand': 'NZ'
};

const COLONIAL_LAYER_PATTERN =
	/Spain|New Spain|Vice.?Royalty|Britain|British|France|Portugal|Ottoman|Russia|United States|Mexico|Canada|Cuba|Empire|Kingdom|Colony|Dutch|German|Austro|Habsburg/i;

let mergedRegionalPromise: ReturnType<typeof loadMergedRegionalData> | null = null;

async function resolveLookups(
	options?: BasemapBuildOptions
): Promise<{ nameCountryCode: Record<string, string>; labelAnchors: Record<string, [number, number]> }> {
	if (!mergedRegionalPromise) mergedRegionalPromise = loadMergedRegionalData();
	const merged = await mergedRegionalPromise;

	return {
		nameCountryCode: {
			...BASE_NAME_COUNTRY_CODE,
			...merged.nameCountryCode,
			...options?.nameCountryCode
		},
		labelAnchors: {
			...BASE_LABEL_ANCHOR_OVERRIDES,
			...merged.labelAnchors,
			...options?.labelAnchors
		}
	};
}

function readBasemapName(feature: Feature): string {
	const props = feature.properties ?? {};
	return String(props.NAME ?? props.name ?? props.SUBJECTO ?? props.PARTOF ?? 'Unknown').trim();
}

function inferCountryCode(name: string, nameCountryCode: Record<string, string>): string | undefined {
	if (nameCountryCode[name]) return nameCountryCode[name];
	const normalized = name.toLowerCase();
	if (normalized.includes('united states')) return 'US';
	if (normalized === 'canada') return 'CA';
	if (normalized.includes('mexico') || normalized.includes('new spain')) return 'MX';
	if (normalized.includes('cuba')) return 'CU';
	if (normalized === 'greenland') return 'GL';
	if (normalized.includes('britain') || normalized.includes('england')) return 'GB';
	if (normalized.includes('france')) return 'FR';
	if (normalized.includes('germany') || normalized.includes('prussia')) return 'DE';
	if (normalized.includes('ottoman')) return 'TR';
	if (normalized.includes('russia') || normalized.includes('soviet')) return 'RU';
	if (normalized.includes('china')) return 'CN';
	if (normalized.includes('japan')) return 'JP';
	if (normalized.includes('india')) return 'IN';
	if (normalized.includes('brazil')) return 'BR';
	return undefined;
}

function slugPolityId(name: string): string {
	return name
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/^-|-$/g, '');
}

function asPolyFeature(feature: Feature): PolyFeature | null {
	if (!feature.geometry) return null;
	const type = feature.geometry.type;
	if (type !== 'Polygon' && type !== 'MultiPolygon') return null;
	return feature as PolyFeature;
}

function clipFeature(feature: PolyFeature, scope: BorderBuildScope): PolyFeature | null {
	if (scope === 'world') return feature;

	try {
		const box = bboxPolygon(AMERICAS_BBOX);
		if (!booleanIntersects(feature, box)) return null;
		const clipped = bboxClip(feature, AMERICAS_BBOX) as PolyFeature | null;
		if (!clipped?.geometry) return null;
		const a = area(clipped);
		if (!Number.isFinite(a) || a < 1e-8) return null;
		return clipped;
	} catch {
		return null;
	}
}

function shouldIncludeFeature(
	rawName: string,
	areaKm2: number,
	year: number,
	scope: BorderBuildScope,
	nameCountryCode: Record<string, string>
): boolean {
	if (!rawName || rawName === 'null') return false;
	if (inferCountryCode(rawName, nameCountryCode)) return true;
	if (COLONIAL_LAYER_PATTERN.test(rawName)) return true;
	if (scope === 'world') {
		if (year < 1783) return areaKm2 >= 25_000;
		return areaKm2 >= 200;
	}
	if (year < 1783) return areaKm2 >= 50_000;
	return areaKm2 >= 500;
}

function dedupeByName(features: Feature[]): Feature[] {
	const byName = new Map<string, Feature>();

	for (const feature of features) {
		const name = readBasemapName(feature);
		const existing = byName.get(name);
		if (!existing) {
			byName.set(name, feature);
			continue;
		}
		const existingArea = area(existing as PolyFeature);
		const incomingArea = area(feature as PolyFeature);
		if (incomingArea > existingArea) {
			byName.set(name, feature);
		}
	}

	return [...byName.values()];
}

function annotateBasemapFeature(
	feature: Feature,
	year: number,
	snapshotYear: number,
	lookups: { nameCountryCode: Record<string, string>; labelAnchors: Record<string, [number, number]> }
): Feature {
	const rawName = readBasemapName(feature);
	const displayName = formatPolityDisplayName(rawName);
	const countryCode = inferCountryCode(rawName, lookups.nameCountryCode);
	const metadata = countryCode ? getPolityMetadata(countryCode) : getPolityMetadata('');
	const leader = countryCode ? getLeaderForYear(countryCode, year) : undefined;
	const pickId = countryCode
		? `${PICK_ID_PREFIX}${countryCode}`
		: `${PICK_ID_PREFIX}hb:${slugPolityId(rawName)}`;

	let labelCentroidLon: number | undefined;
	let labelCentroidLat: number | undefined;
	if (countryCode && lookups.labelAnchors[countryCode]) {
		[labelCentroidLon, labelCentroidLat] = lookups.labelAnchors[countryCode];
	} else if (lookups.labelAnchors[rawName]) {
		[labelCentroidLon, labelCentroidLat] = lookups.labelAnchors[rawName];
	} else {
		try {
			const anchor = pointOnFeature(feature);
			labelCentroidLon = anchor.geometry.coordinates[0];
			labelCentroidLat = anchor.geometry.coordinates[1];
		} catch {
			// omit label when geometry is invalid
		}
	}

	return {
		...feature,
		id: pickId,
		properties: {
			name: displayName,
			polity: rawName,
			countryCode,
			governmentType: metadata.governmentType,
			polityType: metadata.polityType,
			historicalEarthId: pickId,
			snapshotYear: year,
			basemapSnapshotYear: snapshotYear,
			leaderName: leader?.leaderName,
			leaderTitle: leader?.leaderTitle,
			labelCentroidLon,
			labelCentroidLat,
			source: HISTORICAL_BASEMAPS_SOURCE_ID,
			flagId: flagIdForCountryCode(countryCode)
		}
	};
}

export async function buildHistoricalBasemapBorderFeatures(
	year: number,
	options: BasemapBuildOptions = {}
): Promise<Feature[]> {
	const scope = options.scope ?? 'americas';
	const lookups = await resolveLookups(options);
	const { collection, snapshotYear } = await loadHistoricalBasemapCollection(year);
	const kept: Feature[] = [];

	for (const feature of collection.features) {
		const poly = asPolyFeature(feature as Feature);
		if (!poly) continue;

		const rawName = readBasemapName(feature as Feature);
		const clipped = clipFeature(poly, scope);
		if (!clipped) continue;

		const areaKm2 = area(clipped) / 1e6;
		if (!shouldIncludeFeature(rawName, areaKm2, year, scope, lookups.nameCountryCode)) continue;

		let simplified: Feature = clipped;
		try {
			simplified = simplify(clipped, {
				tolerance: SIMPLIFY_TOLERANCE,
				highQuality: false
			}) as Feature;
		} catch {
			simplified = clipped;
		}

		kept.push(annotateBasemapFeature(simplified, year, snapshotYear, lookups));
	}

	return dedupeByName(kept);
}

export async function buildHistoricalBasemapBorderGeoJSON(
	year: number,
	options?: BasemapBuildOptions
): Promise<FeatureCollection> {
	const features = await buildHistoricalBasemapBorderFeatures(year, options);
	return { type: 'FeatureCollection', features };
}

/** Stable signature for deduplicating snapshot years with identical polity sets. */
export function basemapPolitySetSignature(features: Feature[]): string {
	return features
		.map((f) => readBasemapName(f))
		.sort()
		.join('|');
}

export async function deriveHistoricalBasemapChangeYears(
	fromYear: number,
	toYear: number
): Promise<number[]> {
	const years = new Set<number>();
	for (const year of HISTORICAL_BASEMAP_CE_YEARS) {
		if (year >= fromYear && year <= toYear) {
			years.add(year);
		}
	}

	return [...years].sort((a, b) => a - b);
}

export { HISTORICAL_BASEMAPS_SOURCE_ID, resolveHistoricalBasemapYear };
