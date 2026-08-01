import type { Feature } from 'geojson';
import type { ExpressionSpecification } from 'maplibre-gl';
import { MAJOR_LABEL_CODES, politySortKey } from './polityColors';

/** 0 = continental / empire, 1 = nation, 2 = small state, 3 = micro territory */
export type LabelTier = 0 | 1 | 2 | 3;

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
	'inca empire'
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

export function labelTierForPolity(name: string, countryCode?: string): LabelTier {
	const code = countryCode?.toUpperCase();
	if (code && MAJOR_LABEL_CODES.has(code)) return 0;

	const normalized = normalizeName(name);
	if (MAJOR_EMPIRE_NAMES.has(normalized)) return 0;
	if (REGIONAL_EMPIRE_NAMES.has(normalized)) return 1;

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
	0: 1,
	1: 2.3,
	2: 2.55,
	3: 2.85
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
