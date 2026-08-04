import type { Feature } from 'geojson';
import type { ExpressionSpecification } from 'maplibre-gl';
import { area } from '@turf/turf';
import { MAJOR_LABEL_CODES, politySortKey } from './polityColors';

/** 0 = great power, 1 = regional power, 2 = minor state, 3 = micro-state */
export type LabelTier = 0 | 1 | 2 | 3;

/** Area thresholds (m²) — geodesic via Turf. */
const TIER1_AREA_SQ_M = 40_000 * 1e6; // ~40k km² (Bavaria, Austria-sized fragments)
const TIER2_AREA_SQ_M = 10_000 * 1e6; // ~10k km² (Saxony, Württemberg)
const TIER3_AREA_SQ_M = 2_000 * 1e6; // ~2k km² — below = micro

/** Curated great powers by normalized name (early-modern + modern). */
const GREAT_POWER_NAMES = new Set([
	'france',
	'kingdom of france',
	'spain',
	'kingdom of spain',
	'austria',
	'austrian empire',
	'austro-hungarian empire',
	'austria-hungary',
	'habsburg monarchy',
	'holy roman empire',
	'ottoman empire',
	'russia',
	'russian empire',
	'tsardom of russia',
	'prussia',
	'kingdom of prussia',
	'united kingdom',
	'united kingdom of great britain and ireland',
	'kingdom of great britain',
	'kingdom of england',
	'england',
	'sweden',
	'swedish empire',
	'polish-lithuanian commonwealth',
	'poland-lithuania',
	'poland–lithuanian commonwealth',
	'denmark-norway',
	'denmark',
	'german empire',
	'german reich',
	'third reich',
	'nazi germany',
	'soviet union',
	'united states',
	'united states of america',
	'china',
	'qing empire',
	'qing china',
	'japan',
	'japanese empire',
	'italy',
	'kingdom of italy'
]);

/** Regional powers — visible one zoom step earlier than area-only peers. */
const REGIONAL_POWER_NAMES = new Set([
	'bavaria',
	'saxony',
	'electoral saxony',
	'hanover',
	'electoral brandenburg',
	'brandenburg',
	'venice',
	'republic of venice',
	'papal states',
	'papacy',
	'piedmont',
	'kingdom of sardinia',
	'kingdom of the two sicilies',
	'savoy',
	'genoa',
	'republic of genoa',
	'poland',
	'hungary',
	'kingdom of hungary',
	'bohemia',
	'croatia',
	'switzerland',
	'swiss confederation',
	'naples',
	'kingdom of naples',
	'luxembourg',
	'portugal',
	'kingdom of portugal',
	'netherlands',
	'dutch republic',
	'united provinces',
	'morocco',
	'persia',
	'iran',
	'egypt',
	'ethiopia',
	'mexico',
	'brazil',
	'argentina',
	'canada',
	'australia',
	'india',
	'british raj',
	'pakistan',
	'indonesia',
	'saudi arabia',
	'south africa',
	'turkey',
	'ukraine'
]);

const TIER_1_CODES = new Set(['GT', 'HN', 'NI', 'CR', 'PA', 'SV', 'GY', 'BZ']);

const TIER_2_CODES = new Set([
	'HT',
	'DO',
	'JM',
	'BS',
	'PR',
	'BB',
	'AG',
	'GD',
	'TT',
	'LC',
	'VC',
	'KN',
	'DM'
]);

const TIER_3_CODES = new Set([
	'AI',
	'VG',
	'KY',
	'BM',
	'TC',
	'AW',
	'CW',
	'SX',
	'BL',
	'MF',
	'PM',
	'MS',
	'VI',
	'GP',
	'MQ'
]);

const MAJOR_EMPIRE_NAMES = new Set([
	'united states',
	'united states of america',
	'confederate states of america',
	'united states (union)',
	'canada',
	'british north america',
	'mexico',
	'new spain',
	'vice-royalty of new spain',
	'greenland',
	'spanish empire',
	'british colonial empire',
	'english colonial empire',
	'new france',
	'russian empire',
	'cuba',
	'cuba (spain)',
	'colombia',
	'venezuela',
	'republic of texas',
	'centralist mexico',
	'federated republic of mexico',
	'confederate states',
	'communist cuba',
	'ottoman empire',
	'soviet union',
	'qing empire',
	'mughal empire',
	'holy roman empire',
	'austrian empire',
	'prussia',
	'byzantine empire',
	'mongol empire',
	'persian empire',
	'british empire',
	'french empire',
	'spanish empire',
	'german empire',
	'qing china',
	'ming china',
	'ming chinese empire',
	'japanese empire',
	'safavid empire',
	'ethiopian empire',
	'ethiopia',
	'songhai',
	'songhai empire',
	'mali empire',
	'mamluk sultanate',
	'asante',
	'asante empire',
	'sokoto caliphate',
	'oyo',
	'oyo empire',
	'bornu-kanem',
	'kanem-bornu',
	'kong empire',
	'rozwi',
	'mwenemutapa',
	'mali empire',
	'kingdom of benin',
	'oyo empire',
	'bornu empire',
	'luba',
	'bagirmi',
	'mahra',
	'expansionist kingdom of merina',
	'kong empire',
	'hausa states',
	'mossi states',
	'zulu kingdom',
	'zulu',
	'zululand',
	'fulani empire',
	'tsardom of muscovy',
	'joseon',
	'korea',
	'ayutthaya',
	'ayutthaya kingdom',
	'burmese kingdoms',
	'wadai',
	'hadramaut',
	'lunda',
	'darfur',
	'tibet',
	'madagascar',
	'portuguese ceylon',
	'kingdom of england',
	'kingdom of great britain',
	'kingdom of france',
	'kingdom of spain',
	'kingdom of portugal',
	'kingdom of italy',
	'kingdom of prussia',
	'kingdom of the two sicilies',
	'kingdom of sardinia',
	'polish-lithuanian commonwealth',
	'poland-llituania',
	'austro-hungarian empire',
	'austria-hungary',
	'tsardom of russia',
	'united kingdom of great britain and ireland',
	'empire of brazil',
	'gran colombia',
	'vice-royalty of brazil',
	'vice-royalty of new granada',
	'vice-royalty of peru',
	'vice royalty of peru',
	"rupert's land",
	'luisiana',
	'quebec',
	'dutch settlements',
	'kingdom of brazil',
	'kingdom of hawaii',
	"kingdom of hawaï'i",
	'acadian peninsula (uk)',
	'(spanish empire)',
	'portuguese empire',
	'new netherland',
	'new sweden',
	'first mexican empire',
	'united provinces of central america',
	'united provinces of la plata',
	'santo domingo (spain)',
	// South Asia
	'vijayanagara',
	'maratha confederacy',
	'maratha empire',
	'islamic and hindu states',
	'hindu kingdoms',
	'ahmadnagar',
	'bijapur',
	'golconda',
	'orissa',
	'oudh',
	'travancore',
	'rajputana',
	'mahratta states',
	"nizam's dominions",
	'british raj',
	'british east india company',
	// China & Mongolia
	'manchu empire',
	'post-ming warlords',
	// Southeast Asia
	'burmese kingdoms',
	'lan na',
	'ayutthaya',
	'rattanakosin kingdom',
	'dai viet',
	'dại việt',
	'annam',
	'cochin china',
	'siam',
	'dutch east indies',
	'french indochina',
	'malaysian islamic states',
	'malacca',
	'aceh',
	'minang',
	// Japan & Korea
	'tokugawa shogunate',
	'kingdom of joseon',
	'joseon dynasty',
	// Pacific (pre-1900 basemap polities)
	"tuʻi tonga empire",
	"tu'i tonga empire",
	'kongldom of hawaii',
	'polynesians',
	'maoris',
	'maori',
	'new south wales',
	'new south wales (uk)',
	'queensland (uk)',
	'victoria (uk)',
	'western australia (uk)',
	'south australia (uk)',
	'northern territory (uk)',
	'papua new guinea',
	'ato trading confederacy',
	'inca empire',
	// WW2 / interwar European polities
	'german reich',
	'germany',
	'bohemia and moravia',
	'protectorate of bohemia and moravia',
	'vichy france',
	'slovak republic',
	'slovakia',
	'soviet-occupied poland',
	'occupied poland (general government)',
	'occupied western europe',
	'occupied balkans',
	'independent state of croatia',
	'italian social republic',
	'czechoslovakia',
	'yugoslavia',
	'hungary',
	'romania',
	'bulgaria',
	'finland',
	'poland',
	'belgium',
	'netherlands',
	'denmark',
	'norway',
	'sweden',
	'switzerland',
	'portugal',
	'spain',
	'united kingdom',
	'france',
	'italy',
	'austria',
	'greece',
	// Early-modern European great powers (Cliopatria / historical-basemaps)
	'swedish empire',
	'dutch republic',
	'united provinces',
	'republic of the seven united netherlands',
	'electorate of saxony',
	'electorate of bavaria',
	'electorate of brandenburg',
	'brandenburg-prussia',
	'hapsburg empire',
	'habsburg empire',
	'archduchy of austria',
	'papal states',
	'republic of venice',
	'republic of genoa',
	'commonwealth of england',
	'denmark-norway',
	'kalmar union'
]);

const REGIONAL_EMPIRE_NAMES = new Set([
	'quebec',
	'hispaniola (spain)',
	'vice-royalty of new granada',
	'new granada',
	'louisiana (france)',
	'florida (spain)',
	'central america',
	'british honduras'
]);

function normalizeName(name: string): string {
	return name.trim().toLowerCase().replace(/\s+/g, ' ');
}

export function isMajorEmpireName(name: string): boolean {
	return MAJOR_EMPIRE_NAMES.has(normalizeName(name));
}

export function computeFeatureAreaSqM(feature: Feature): number {
	try {
		return area(feature);
	} catch {
		return 0;
	}
}

function tierFromArea(areaSqM: number): LabelTier {
	if (areaSqM >= TIER1_AREA_SQ_M) return 1;
	if (areaSqM >= TIER2_AREA_SQ_M) return 2;
	if (areaSqM >= TIER3_AREA_SQ_M) return 3;
	return 3;
}

export function labelTierForPolity(
	name: string,
	countryCode?: string,
	areaSqM?: number
): LabelTier {
	const code = countryCode?.toUpperCase();
	const normalized = normalizeName(name);

	if (GREAT_POWER_NAMES.has(normalized) || MAJOR_EMPIRE_NAMES.has(normalized)) return 0;
	if (REGIONAL_POWER_NAMES.has(normalized) || REGIONAL_EMPIRE_NAMES.has(normalized)) return 1;

	// Area before broad ISO codes — DE/IT host many early-modern micro-states.
	if (areaSqM !== undefined && areaSqM > 0) {
		const areaTier = tierFromArea(areaSqM);
		if (code && MAJOR_LABEL_CODES.has(code) && areaSqM >= TIER1_AREA_SQ_M * 4) {
			return 0;
		}
		return areaTier;
	}

	if (code && MAJOR_LABEL_CODES.has(code)) return 0;

	if (code) {
		if (TIER_3_CODES.has(code)) return 3;
		if (TIER_2_CODES.has(code)) return 2;
		if (TIER_1_CODES.has(code)) return 1;
	}

	const sortKey = politySortKey(code);
	if (sortKey >= 72) return 0;
	if (sortKey >= 45) return 1;
	if (sortKey >= 35) return 2;

	if (
		/\b(is\.|islands?|antilles|martinique|guadeloupe|barbuda|anguilla|montserrat|bermuda|aruba|cura[cç]ao|bonaire|cayman|virgin|turks|caicos|saint|st\.|barth)/i.test(
			name
		)
	) {
		return 3;
	}

	return normalized.length > 18 ? 1 : 2;
}

/** Zoom at which a tier's label layer turns on (MapLibre layer minzoom). */
export const LABEL_TIER_MIN_ZOOM: Record<LabelTier, number> = {
	0: 2,
	1: 5,
	2: 6,
	3: 7.5
};

export const BORDER_LABEL_LAYER_CONFIG: {
	tier: LabelTier;
	id: string;
	minzoom: number;
}[] = [
	{ tier: 0, id: 'border-labels-t0', minzoom: LABEL_TIER_MIN_ZOOM[0] },
	{ tier: 1, id: 'border-labels-t1', minzoom: LABEL_TIER_MIN_ZOOM[1] },
	{ tier: 2, id: 'border-labels-t2', minzoom: LABEL_TIER_MIN_ZOOM[2] },
	{ tier: 3, id: 'border-labels-t3', minzoom: LABEL_TIER_MIN_ZOOM[3] }
];

export function tierFeatureFilter(tier: LabelTier): ExpressionSpecification {
	return ['==', ['to-number', ['get', 'labelTier']], tier];
}

export function formatLabelText(name: string, subtext: string): string {
	if (!subtext) return name;
	return `${name}\n${subtext}`;
}

/** MapLibre text-field: polity name only below zoom 5, full label with leader subtext above. */
export const labelTextFieldExpression: ExpressionSpecification = [
	'step',
	['zoom'],
	['get', 'name'],
	5,
	['get', 'labelText']
];

/** Higher value wins collision — tier 0 (great power) beats tier 3 (micro). */
export const labelSymbolSortKey: ExpressionSpecification = [
	'-',
	3,
	['to-number', ['get', 'labelTier']]
];

export function labelTierFromProperty(value: unknown): LabelTier {
	const tier = Number(value);
	if (tier === 0 || tier === 1 || tier === 2 || tier === 3) return tier;
	return 2;
}

export function isLabelTierVisibleAtZoom(tier: LabelTier, zoom: number): boolean {
	return zoom >= LABEL_TIER_MIN_ZOOM[tier];
}

export function filterLabelFeaturesForZoom(features: Feature[], zoom: number): Feature[] {
	return features.filter((feature) => {
		const tier = labelTierFromProperty(feature.properties?.labelTier);
		return isLabelTierVisibleAtZoom(tier, zoom);
	});
}
