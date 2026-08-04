import { area, simplify, type Feature, type FeatureCollection } from '@turf/turf';
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { formatPolityDisplayName } from '../../src/lib/polity/displayNames.js';
import { flagIdForPolity } from '../../src/lib/polity/flags.js';
import type { PolityType } from './government-types.js';
import { getPolityMetadata } from './government-types.js';
import { resolveLeader } from '../../src/lib/polity/leaders.js';
import { CLIOPATRIA_MAX } from './border-era.js';
import { isAnachronisticPolity, shouldExcludeCliopatriaByName } from './era-rules/colonial.js';
import { getCliopatriaCacheMtime, loadCliopatriaPolities } from './fetch-cliopatria.js';
import { resolveLabelCentroid } from './label-anchors.js';
import { loadMergedRegionalData } from './regions/merge.js';
import { resolveExplicitCountryCode } from './resolve-country-code.js';
import { correctMislabeledHawaiiPolityName } from './hawaii-polity-correction.js';

const PICK_ID_PREFIX = 'polity:';

const __dirname = dirname(fileURLToPath(import.meta.url));
const CACHE_DIR = join(__dirname, 'cache');
const WORLD_INDEX_CACHE = join(CACHE_DIR, 'cliopatria_world_index.json');
const WORLD_INDEX_META = join(CACHE_DIR, 'cliopatria_world_index.meta.json');

export const CLIOPATRIA_WORLD_SOURCE_ID = 'seshat/cliopatria-v0.2.0';

const SIMPLIFY_TOLERANCE = 0.02;

/** Minimum area (km²) for world-scope Cliopatria polities. */
const WORLD_AREA_THRESHOLD_KM2 = 5_000;

export interface CliopatriaProperties {
	Name: string;
	FromYear: number;
	ToYear: number;
	Area?: number;
	Type?: string;
	Wikipedia?: string;
	Wikidata?: string;
	SeshatID?: string;
}

/** Wikidata Q-id → ISO-like code for flag colors and leader lookup. */
const WIKIDATA_COUNTRY_CODE: Record<string, string> = {
	Q30: 'US',
	Q81931: 'CSA',
	Q16: 'CA',
	Q96: 'MX',
	Q5062192: 'MX',
	Q1109279: 'MX',
	Q170588: 'TX',
	Q241: 'CU',
	Q223: 'GL',
	Q766: 'JM',
	Q734: 'GY',
	Q774: 'GT',
	Q783: 'HN',
	Q790: 'HT',
	Q792: 'SV',
	Q786: 'DO',
	Q754: 'TT',
	Q784: 'DM',
	Q778: 'BS',
	Q757: 'VC',
	Q760: 'LC',
	Q204989: 'KN',
	Q717: 'VE',
	Q739: 'CO',
	Q800: 'CR',
	Q811: 'NI',
	Q804: 'PA',
	Q769: 'GD',
	Q781: 'AG',
	Q244: 'BB',
	Q242: 'BZ',
	Q145: 'GB',
	Q142: 'FR',
	Q29: 'ES',
	Q183: 'DE',
	Q38: 'IT',
	Q17: 'JP',
	Q148: 'CN',
	Q159: 'RU',
	Q794: 'IR',
	Q12560: 'TR',
	Q79: 'EG',
	Q668: 'IN'
};

const NAME_COUNTRY_CODE: Record<string, string> = {
	'United States of America': 'US',
	'Confederate States of America': 'CSA',
	'Communist Cuba': 'CU',
	Cuba: 'CU',
	Mexico: 'MX',
	'Centralist Mexico': 'MX',
	'Federated Republic of Mexico': 'MX',
	'Republic of Texas': 'TX',
	Greenland: 'GL',
	Canada: 'CA',
	Jamaica: 'JM',
	Guatemala: 'GT',
	Honduras: 'HN',
	Nicaragua: 'NI',
	'Republic of Nicaragua': 'NI',
	'Republic of Costa Rica': 'CR',
	'Republic of El Salvador': 'SV',
	'Republic of Haiti': 'HT',
	'Empire of Haiti': 'HT',
	Barbados: 'BB',
	'British Honduras': 'BZ',
	'Republic of Colombia': 'CO',
	Guyana: 'GY',
	'Dominican Republic': 'DO',
	'Commonwealth of The Bahamas': 'BS',
	'Commonwealth of Dominica': 'DM',
	'Republic of Trinidad and Tobago': 'TT',
	'Saint Lucia': 'LC',
	'Saint Vincent': 'VC',
	'Saint Kitts': 'KN',
	Venezuela: 'VE',
	'Kingdom of Hawaï\u2019i': 'US',
	'Kingdom of Hawaii': 'US',
	'United Kingdom': 'GB',
	'United Kingdom of Great Britain and Ireland': 'GB',
	France: 'FR',
	Spain: 'ES',
	'Russian Empire': 'RU',
	'Ottoman Empire': 'TR',
	'Qing Empire': 'CN',
	'Manchu Empire': 'CN',
	China: 'CN',
	Japan: 'JP',
	'Mughal Empire': 'IN',
	'Maratha Empire': 'IN',
	'Persian Empire': 'IR',
	Egypt: 'EG',
	'Ethiopian Empire': 'ET',
	Morocco: 'MA',
	Portugal: 'PT',
	Netherlands: 'NL',
	'Swedish Empire': 'SE',
	'Polish-Lithuanian Commonwealth': 'PL',
	'Austrian Empire': 'AT',
	'Prussia': 'DE'
};

interface WorldIndexEntry {
	featureIndex: number;
	name: string;
	fromYear: number;
	toYear: number;
	areaKm2: number;
}

let cachedCollection: FeatureCollection | null = null;
let cachedWorldIndex: WorldIndexEntry[] | null = null;

async function ensureCliopatriaWorldCache(): Promise<{
	collection: FeatureCollection;
	worldIndex: WorldIndexEntry[];
}> {
	if (!cachedCollection) {
		cachedCollection = await loadCliopatriaPolities();
	}
	if (!cachedWorldIndex) {
		cachedWorldIndex = await buildWorldIndex(cachedCollection);
	}
	return { collection: cachedCollection, worldIndex: cachedWorldIndex };
}

export function clearCliopatriaWorldBuildCache(): void {
	cachedCollection = null;
	cachedWorldIndex = null;
}

function slugPolityId(name: string): string {
	return name
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/^-|-$/g, '')
		.slice(0, 48);
}

function resolveCliopatriaCountryCode(
	name: string,
	wikidataId: string | undefined,
	nameCountryCode: Record<string, string>
): string | undefined {
	if (wikidataId && WIKIDATA_COUNTRY_CODE[wikidataId]) {
		return WIKIDATA_COUNTRY_CODE[wikidataId];
	}
	return resolveExplicitCountryCode(name, { ...NAME_COUNTRY_CODE, ...nameCountryCode });
}

function inferPolityType(name: string, countryCode?: string): PolityType {
	if (countryCode === 'CSA') return 'confederacy';
	const lower = name.toLowerCase();
	if (lower.includes('empire') || name.startsWith('(')) return 'empire';
	if (lower.includes('kingdom')) return 'kingdom';
	if (lower.includes('colonial') || lower.includes('colony')) return 'colony';
	if (lower.includes('territor')) return 'territory';
	return 'nation';
}

function isActiveInYear(fromYear: number, toYear: number, year: number): boolean {
	return fromYear <= year && toYear >= year;
}

function simplifyFeature(feature: Feature): Feature {
	try {
		return simplify(feature, { tolerance: SIMPLIFY_TOLERANCE, highQuality: false }) as Feature;
	} catch {
		return feature;
	}
}

function loadWorldIndexCache(sourceMtime: number): WorldIndexEntry[] | null {
	if (!existsSync(WORLD_INDEX_CACHE) || !existsSync(WORLD_INDEX_META)) return null;
	try {
		const meta = JSON.parse(readFileSync(WORLD_INDEX_META, 'utf8')) as { sourceMtime?: number };
		if (meta.sourceMtime !== sourceMtime) return null;
		const parsed = JSON.parse(readFileSync(WORLD_INDEX_CACHE, 'utf8')) as WorldIndexEntry[];
		return Array.isArray(parsed) ? parsed : null;
	} catch {
		return null;
	}
}

function writeWorldIndexCache(entries: WorldIndexEntry[], sourceMtime: number): void {
	mkdirSync(CACHE_DIR, { recursive: true });
	writeFileSync(WORLD_INDEX_CACHE, JSON.stringify(entries), 'utf8');
	writeFileSync(
		WORLD_INDEX_META,
		JSON.stringify({ sourceMtime, count: entries.length }),
		'utf8'
	);
}

async function buildWorldIndex(collection: FeatureCollection): Promise<WorldIndexEntry[]> {
	const sourceMtime = getCliopatriaCacheMtime();
	const cached = loadWorldIndexCache(sourceMtime);
	if (cached) {
		console.log(`Using cached Cliopatria world index (${cached.length} features).`);
		return cached;
	}

	console.log('Indexing Cliopatria polities (world scope)…');
	const entries: WorldIndexEntry[] = [];

	for (let i = 0; i < collection.features.length; i++) {
		const feature = collection.features[i] as Feature;
		const props = feature.properties as CliopatriaProperties | null;
		if (!props?.Name || !feature.geometry) continue;

		const areaKm2 = area(feature) / 1e6;
		if (areaKm2 < WORLD_AREA_THRESHOLD_KM2) continue;

		entries.push({
			featureIndex: i,
			name: props.Name,
			fromYear: props.FromYear,
			toYear: props.ToYear,
			areaKm2
		});
	}

	writeWorldIndexCache(entries, sourceMtime);
	console.log(`Indexed ${entries.length} Cliopatria polities (world, area ≥ ${WORLD_AREA_THRESHOLD_KM2} km²).`);
	return entries;
}

function annotateCliopatriaWorldFeature(
	feature: Feature,
	year: number,
	countryCode: string | undefined,
	labelAnchors: Record<string, [number, number]>
): Feature {
	const props = feature.properties as CliopatriaProperties;
	const rawName = correctMislabeledHawaiiPolityName(props.Name, feature);
	const displayName = formatPolityDisplayName(rawName);
	const wikidataId = props.Wikidata?.trim() || undefined;
	const curated = Boolean(countryCode);
	const metadata = curated ? getPolityMetadata(countryCode!, year) : null;
	const polityType = curated ? metadata!.polityType : inferPolityType(rawName, countryCode);
	const governmentType = curated ? metadata!.governmentType : undefined;
	const leader = curated ? resolveLeader(rawName, countryCode!, year) : undefined;
	const pickId = countryCode
		? `${PICK_ID_PREFIX}${countryCode}`
		: wikidataId
			? `${PICK_ID_PREFIX}wd:${wikidataId}`
			: `${PICK_ID_PREFIX}${slugPolityId(rawName)}`;

	const labelCentroid = resolveLabelCentroid(feature, countryCode, rawName, labelAnchors);
	const wikipediaSlug = props.Wikipedia?.trim();
	const wikidataUrl = wikidataId ? `https://www.wikidata.org/wiki/${wikidataId}` : undefined;
	const wikipediaUrl = wikipediaSlug
		? `https://en.wikipedia.org/wiki/${encodeURIComponent(wikipediaSlug.replace(/ /g, '_'))}`
		: undefined;

	return {
		...feature,
		id: pickId,
		properties: {
			name: displayName,
			polity: rawName,
			countryCode,
			...(governmentType ? { governmentType } : {}),
			polityType,
			curated,
			historicalEarthId: pickId,
			snapshotYear: year,
			leaderName: leader?.leaderName,
			leaderTitle: leader?.leaderTitle,
			labelCentroidLon: labelCentroid?.lon,
			labelCentroidLat: labelCentroid?.lat,
			simplified: true,
			simplifyToleranceDeg: SIMPLIFY_TOLERANCE,
			source: CLIOPATRIA_WORLD_SOURCE_ID,
			flagId: flagIdForPolity({ countryCode, name: rawName, year }),
			wikidataId,
			wikidataUrl,
			wikipediaUrl,
			seshatId: props.SeshatID?.trim() || undefined,
			cliopatriaFromYear: props.FromYear,
			cliopatriaToYear: props.ToYear
		}
	};
}

export async function buildCliopatriaWorldBorderFeatures(
	year: number,
	labelAnchors: Record<string, [number, number]>
): Promise<Feature[]> {
	const merged = await loadMergedRegionalData();
	const nameCountryCode = merged.nameCountryCode;
	const { collection, worldIndex } = await ensureCliopatriaWorldCache();
	const active = worldIndex.filter((entry) => isActiveInYear(entry.fromYear, entry.toYear, year));

	const features: Feature[] = [];
	for (const entry of active) {
		const raw = collection.features[entry.featureIndex] as Feature;
		if (!raw?.geometry) continue;

		const props = raw.properties as CliopatriaProperties;
		const wikidataId = props.Wikidata?.trim() || undefined;
		const countryCode = resolveCliopatriaCountryCode(props.Name, wikidataId, nameCountryCode);
		const simplified = simplifyFeature(raw);
		features.push(
			annotateCliopatriaWorldFeature(simplified, year, countryCode, labelAnchors)
		);
	}

	return filterCliopatriaWorldFeatures(features, year);
}

function dedupeByCountryCode(features: Feature[]): Feature[] {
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
		if (!existing || area(feature) > area(existing)) {
			byCode.set(code, feature);
		}
	}

	return [...byCode.values(), ...unkeyed];
}

/** World-scope filter — drop global parenthetical empire overlays; no Americas bbox clip. */
function filterCliopatriaWorldFeatures(features: Feature[], year: number): Feature[] {
	return dedupeByCountryCode(
		features.filter((f) => {
			const name = String(f.properties?.polity ?? f.properties?.name ?? '');
			if (shouldExcludeCliopatriaByName(name)) return false;
			return !isAnachronisticPolity(name, year);
		})
	);
}

/** Stable signature for deduplicating snapshot years with identical polity sets. */
export function cliopatriaWorldPolitySetSignature(features: Feature[]): string {
	return features
		.map((f) => String(f.properties?.polity ?? f.properties?.name ?? ''))
		.sort()
		.join('|');
}

/** Years where a world Cliopatria polity starts or ends (+1). */
export async function deriveCliopatriaWorldChangeYears(
	minYear = 1000,
	maxYear = CLIOPATRIA_MAX
): Promise<number[]> {
	const { worldIndex } = await ensureCliopatriaWorldCache();
	const years = new Set<number>();

	for (const entry of worldIndex) {
		if (entry.fromYear >= minYear && entry.fromYear <= maxYear) {
			years.add(entry.fromYear);
		}
		if (entry.toYear + 1 >= minYear && entry.toYear + 1 <= maxYear) {
			years.add(entry.toYear + 1);
		}
	}

	return [...years].sort((a, b) => a - b);
}
