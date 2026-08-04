import {
	bboxPolygon,
	booleanIntersects,
	simplify,
	type Feature,
	type FeatureCollection,
	type Polygon,
	type MultiPolygon
} from '@turf/turf';
import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { formatPolityDisplayName } from '../../src/lib/polity/displayNames.js';
import { flagIdForPolity } from '../../src/lib/polity/flags.js';
import { AMERICAS_BBOX } from './americas-bbox.js';
import { getPolityMetadata, type PolityType } from './government-types.js';
import { getLeaderForYear } from './polity-leaders.js';
import { getCliopatriaCacheMtime, loadCliopatriaPolities } from './fetch-cliopatria.js';
import { filterCliopatriaFeatures } from './cliopatria-filters.js';
import { loadLabelAnchors, resolveLabelCentroid } from './label-anchors.js';
import { correctMislabeledHawaiiPolityName } from './hawaii-polity-correction.js';

const PICK_ID_PREFIX = 'polity:';

const __dirname = dirname(fileURLToPath(import.meta.url));
const CACHE_DIR = join(__dirname, 'cache');
const NA_INDEX_CACHE = join(CACHE_DIR, 'cliopatria_na_index.json');
const NA_INDEX_META = join(CACHE_DIR, 'cliopatria_na_index.meta.json');

export const CLIOPATRIA_SOURCE_ID = 'seshat/cliopatria-v0.2.0';

const SIMPLIFY_TOLERANCE = 0.02;

/** Label anchors for clipped global empires — centroid often lands outside the Americas view. */
const CLIOPATRIA_LABEL_ANCHORS: Record<string, [number, number]> = {
	'Spanish Empire': [-102, 24],
	'British Colonial Empire': [-95, 56],
	'English Colonial Empire': [-78, 42],
	'New France': [-72, 50],
	'Russian Empire': [-155, 64],
	'Haudenosaunee': [-77, 43]
};

export interface CliopatriaProperties {
	Name: string;
	FromYear: number;
	ToYear: number;
	Area?: number;
	Type?: string;
	Wikipedia?: string;
	Wikidata?: string;
	SeshatID?: string;
	Components?: string;
	MemberOf?: string;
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
	Q242: 'BZ'
};

const NAME_COUNTRY_CODE: Record<string, string> = {
	'United States of America': 'US',
	'Confederate States of America': 'CSA',
	'Communist Cuba': 'CU',
	'Cuba': 'CU',
	'Mexico': 'MX',
	'Centralist Mexico': 'MX',
	'Federated Republic of Mexico': 'MX',
	'Republic of Texas': 'TX',
	'Greenland': 'GL',
	'Canada': 'CA',
	'Jamaica': 'JM',
	'Guatemala': 'GT',
	'Honduras': 'HN',
	'Nicaragua': 'NI',
	'Republic of Nicaragua': 'NI',
	'Republic of Costa Rica': 'CR',
	'Republic of El Salvador': 'SV',
	'Republic of Haiti': 'HT',
	'Empire of Haiti': 'HT',
	'Barbados': 'BB',
	'Republic of Colombia': 'CO',
	'Guyana': 'GY',
	'Dominican Republic': 'DO',
	'Commonwealth of The Bahamas': 'BS',
	'Commonwealth of Dominica': 'DM',
	'Republic of Trinidad and Tobago': 'TT',
	'Saint Lucia': 'LC',
	'Saint Vincent': 'VC',
	'Saint Kitts': 'KN',
	'Venezuela': 'VE',
	'Kingdom of Hawaï\u2019i': 'US',
	'Kingdom of Hawaii': 'US'
};

interface NaIndexEntry {
	featureIndex: number;
	name: string;
	fromYear: number;
	toYear: number;
}

let cachedCollection: FeatureCollection | null = null;
let cachedNaIndex: NaIndexEntry[] | null = null;

async function ensureCliopatriaCache(): Promise<{
	collection: FeatureCollection;
	naIndex: NaIndexEntry[];
}> {
	if (!cachedCollection) {
		cachedCollection = await loadCliopatriaPolities();
	}
	if (!cachedNaIndex) {
		cachedNaIndex = await buildNaIndex(cachedCollection);
	}
	return { collection: cachedCollection, naIndex: cachedNaIndex };
}

export function clearCliopatriaBuildCache(): void {
	cachedCollection = null;
	cachedNaIndex = null;
}

function slugPolityId(name: string): string {
	return name
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/^-|-$/g, '')
		.slice(0, 48);
}

export function inferCountryCode(name: string, wikidataId?: string): string | undefined {
	if (wikidataId && WIKIDATA_COUNTRY_CODE[wikidataId]) {
		return WIKIDATA_COUNTRY_CODE[wikidataId];
	}
	if (NAME_COUNTRY_CODE[name]) {
		return NAME_COUNTRY_CODE[name];
	}
	return undefined;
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

function loadNaIndexCache(sourceMtime: number): NaIndexEntry[] | null {
	if (!existsSync(NA_INDEX_CACHE) || !existsSync(NA_INDEX_META)) return null;
	try {
		const meta = JSON.parse(readFileSync(NA_INDEX_META, 'utf8')) as { sourceMtime?: number };
		if (meta.sourceMtime !== sourceMtime) return null;
		const parsed = JSON.parse(readFileSync(NA_INDEX_CACHE, 'utf8')) as NaIndexEntry[];
		return Array.isArray(parsed) ? parsed : null;
	} catch {
		return null;
	}
}

function writeNaIndexCache(entries: NaIndexEntry[], sourceMtime: number): void {
	mkdirSync(CACHE_DIR, { recursive: true });
	writeFileSync(NA_INDEX_CACHE, JSON.stringify(entries), 'utf8');
	writeFileSync(NA_INDEX_META, JSON.stringify({ sourceMtime, count: entries.length }), 'utf8');
}

async function buildNaIndex(collection: FeatureCollection): Promise<NaIndexEntry[]> {
	const sourceMtime = getCliopatriaCacheMtime();
	const cached = loadNaIndexCache(sourceMtime);
	if (cached) {
		console.log(`Using cached Cliopatria Americas index (${cached.length} features).`);
		return cached;
	}

	console.log('Indexing Cliopatria polities intersecting Americas bbox…');
	const naBox = bboxPolygon(AMERICAS_BBOX);
	const entries: NaIndexEntry[] = [];

	for (let i = 0; i < collection.features.length; i++) {
		const feature = collection.features[i] as Feature;
		const props = feature.properties as CliopatriaProperties | null;
		if (!props?.Name || !feature.geometry) continue;

		try {
			if (!booleanIntersects(feature, naBox)) continue;
		} catch {
			continue;
		}

		entries.push({
			featureIndex: i,
			name: props.Name,
			fromYear: props.FromYear,
			toYear: props.ToYear
		});
	}

	writeNaIndexCache(entries, sourceMtime);
	console.log(`Indexed ${entries.length} Cliopatria polities in Americas bbox.`);
	return entries;
}

function annotateCliopatriaFeature(
	feature: Feature,
	year: number,
	labelAnchors: Record<string, [number, number]>
): Feature {
	const props = feature.properties as CliopatriaProperties;
	const rawName = correctMislabeledHawaiiPolityName(props.Name, feature);
	const displayName = formatPolityDisplayName(rawName);
	const wikidataId = props.Wikidata?.trim() || undefined;
	const countryCode = inferCountryCode(rawName, wikidataId);
	const metadata = countryCode ? getPolityMetadata(countryCode) : getPolityMetadata('');
	const polityType = countryCode ? metadata.polityType : inferPolityType(rawName, countryCode);
	const governmentType = metadata.governmentType;
	const leader = countryCode ? getLeaderForYear(countryCode, year) : undefined;
	const pickId = countryCode
		? `${PICK_ID_PREFIX}${countryCode}`
		: wikidataId
			? `${PICK_ID_PREFIX}wd:${wikidataId}`
			: `${PICK_ID_PREFIX}${slugPolityId(rawName)}`;

	const mergedAnchors = CLIOPATRIA_LABEL_ANCHORS[rawName]
		? { ...labelAnchors, [rawName]: CLIOPATRIA_LABEL_ANCHORS[rawName] }
		: labelAnchors;
	const labelCentroid = resolveLabelCentroid(feature, countryCode, rawName, mergedAnchors);
	const labelCentroidLon = labelCentroid?.lon;
	const labelCentroidLat = labelCentroid?.lat;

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
			governmentType,
			polityType,
			historicalEarthId: pickId,
			snapshotYear: year,
			leaderName: leader?.leaderName,
			leaderTitle: leader?.leaderTitle,
			labelCentroidLon,
			labelCentroidLat,
			simplified: true,
			simplifyToleranceDeg: SIMPLIFY_TOLERANCE,
			source: CLIOPATRIA_SOURCE_ID,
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

export async function buildCliopatriaBorderFeatures(year: number): Promise<Feature[]> {
	const labelAnchors = await loadLabelAnchors();
	const { collection, naIndex } = await ensureCliopatriaCache();
	const active = naIndex.filter((entry) => isActiveInYear(entry.fromYear, entry.toYear, year));

	const features: Feature[] = [];
	for (const entry of active) {
		const raw = collection.features[entry.featureIndex] as Feature<Polygon | MultiPolygon>;
		if (!raw?.geometry) continue;
		const simplified = simplifyFeature(raw);
		features.push(annotateCliopatriaFeature(simplified, year, labelAnchors));
	}

	return filterCliopatriaFeatures(features, year);
}

export async function buildCliopatriaBorderGeoJSON(year: number): Promise<FeatureCollection> {
	const features = await buildCliopatriaBorderFeatures(year);
	return { type: 'FeatureCollection', features };
}

/** Years where an Americas Cliopatria polity starts or ends (+1). */
export async function deriveCliopatriaChangeYears(
	minYear = 1600,
	maxYear = new Date().getFullYear()
): Promise<number[]> {
	const { naIndex } = await ensureCliopatriaCache();
	const years = new Set<number>();

	for (const entry of naIndex) {
		if (entry.fromYear >= minYear && entry.fromYear <= maxYear) {
			years.add(entry.fromYear);
		}
		if (entry.toYear + 1 >= minYear && entry.toYear + 1 <= maxYear) {
			years.add(entry.toYear + 1);
		}
	}

	return [...years].sort((a, b) => a - b);
}
