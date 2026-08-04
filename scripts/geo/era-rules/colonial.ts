/**
 * Colonial & Revolution era border rules (1600–1783).
 *
 * Cliopatria encodes many Atlantic empires as single global polygons that span
 * Europe, Africa, and the Americas. For the Americas view we exclude those parent
 * overlays and keep (or clip) regional colonial polities instead.
 *
 * Sources consulted: Treaty of Paris 1763, Treaty of Westminster 1674, Jamestown
 * 1607, Quebec/New France cessions, US Declaration of Independence 1776,
 * Treaty of Paris 1783 (US independence recognized).
 */

/** Inclusive year range for colonial-era filtering. */
export const COLONIAL_ERA_FROM = 1600;
export const COLONIAL_ERA_TO = 1783;

export const COLONIAL_KEY_YEARS = [1600, 1700, 1776, 1783] as const;

export function isColonialEraYear(year: number): boolean {
	return year >= COLONIAL_ERA_FROM && year <= COLONIAL_ERA_TO;
}

/** Early-modern window (1600–1800) — the full range of overlap/metadata rules. */
export const EARLY_MODERN_FROM = 1600;
export const EARLY_MODERN_TO = 1800;

export function isEarlyModernYear(year: number): boolean {
	return year >= EARLY_MODERN_FROM && year <= EARLY_MODERN_TO;
}

/**
 * Parenthetical / alliance overlays and European metropole layers.
 * Always exclude in the Americas pipeline — use regional colonial polities instead.
 */
export const CLIOPATRIA_GLOBAL_EXCLUSIONS = [
	'(Alliance between Papal States and Spanish Empire)',
	'(British Empire)',
	'(Spanish Empire)',
	'(Kingdom of England)',
	'(Kingdom of France)',
	'(Bourbon Kingdom of France)',
	'(Dutch Republic)',
	'(Portuguese Empire)',
	'(French Second Republic)',
	'Bourbon Kingdom of France',
	'French Second Republic',
	'Patagonian shellfish and marine mammal hunters',
	'Hispaniola (Spain)'
] as const;

/**
 * Global empire names whose geometry spans continents — exclude entirely.
 * Regional holdings are represented by other Cliopatria layers (see CLIP_TO_AMERICAS).
 */
export const CLIOPATRIA_GLOBAL_EMPIRE_NAMES = [
	'Kingdom of England',
	'Kingdom of France'
] as const;

/**
 * Empire / colonial layers kept for the Americas view after bbox clipping.
 * British Colonial Empire ≈ Thirteen Colonies + British North America footprint.
 * Spanish Empire clipped ≈ New Spain, Peru, Caribbean presidios, etc.
 */
export const CLIOPATRIA_CLIP_TO_AMERICAS = [
	'Spanish Empire',
	'British Colonial Empire',
	'English Colonial Empire',
	'Portuguese Empire',
	'Dutch Republic',
	'Russian Empire'
] as const;

/**
 * Regional colonial polities to prefer over metropole/global layers.
 * Subject to ANACHRONISM_CUTOFFS when Cliopatria date ranges are too wide.
 */
export const CLIOPATRIA_REGIONAL_COLONIAL = [
	'New France',
	'New Netherland',
	'New Sweden',
	'United States of America',
	'Vermont Republic',
	'Haudenosaunee',
	'Itza Mayans',
	'Greenland'
] as const;

/** Cliopatria date ranges that extend past historical cession — trim by year. */
export const ANACHRONISM_CUTOFFS: ReadonlyArray<{ name: string; lastValidYear: number; reason: string }> = [
	{
		name: 'New France',
		lastValidYear: 1763,
		reason: 'Ceded to Britain (Treaty of Paris 1763); became British Quebec/Canada'
	},
	{
		name: 'New Netherland',
		lastValidYear: 1674,
		reason: 'Ceded to England (Treaty of Westminster 1674)'
	},
	{
		name: 'New Sweden',
		lastValidYear: 1655,
		reason: 'Absorbed by New Netherland after Dutch conquest (1655)'
	}
];

/**
 * Natural Earth ISO codes allowed as Caribbean / small-territory supplements during
 * the colonial era. Mainland modern states (US, CA, MX, …) are omitted because
 * Cliopatria clipped empire polygons cover them.
 */
export const COLONIAL_CARIBBEAN_SUPPLEMENT_CODES = new Set([
	'AG',
	'AI',
	'AW',
	'BB',
	'BM',
	'BQ',
	'BS',
	'CW',
	'DM',
	'GD',
	'GP',
	'HT',
	'JM',
	'KN',
	'KY',
	'LC',
	'MF',
	'MQ',
	'MS',
	'PM',
	'PR',
	'SX',
	'TC',
	'TT',
	'VC',
	'VG',
	'VI',
	'BL',
	'CU' // Cuba — Cliopatria Spanish clip may miss some islands
]);

export interface ColonialSnapshotExpectation {
	year: number;
	summary: string;
	/** Polities that should appear after filtering (Cliopatria + Caribbean NE). */
	expectedMajor: string[];
	/** Known Cliopatria data gaps. */
	notes: string[];
}

/** Fact-checked expectations for anchor years — used for docs and validation. */
export const COLONIAL_SNAPSHOT_EXPECTATIONS: ColonialSnapshotExpectation[] = [
	{
		year: 1600,
		summary:
			'Early contact period: Spanish hold Caribbean, Mexico, and Peru; English at Jamestown (1607); French Acadia; no Dutch New Netherland yet.',
		expectedMajor: [
			'Spanish Empire (Americas clip)',
			'Haudenosaunee',
			'Itza Mayans',
			'Caribbean territories (NE supplement)'
		],
		notes: [
			'Cliopatria has no separate Viceroyalty of New Spain polygon — Spanish Empire clip is the best proxy.',
			'English Colonial Empire polygon begins ~1700; pre-1700 British presence not modeled.'
		]
	},
	{
		year: 1700,
		summary:
			'French & Indian War era prelude: New France, English colonies, Spanish America, Dutch New Netherland (Cliopatria dates run long).',
		expectedMajor: [
			'Spanish Empire (Americas clip)',
			'British Colonial Empire / English Colonial Empire (Americas clip)',
			'New France',
			'New Netherland',
			'Haudenosaunee',
			'Caribbean territories (NE supplement)'
		],
		notes: [
			'Kingdom of France / (Kingdom of England) are European metropole overlays — excluded.',
			'New Netherland should end 1674 but Cliopatria extends it; anachronism cutoff applied.'
		]
	},
	{
		year: 1776,
		summary:
			'American Revolution: US declares independence; Britain retains Canada and loyalist areas; Spain holds Mexico, Florida, Louisiana west of Mississippi.',
		expectedMajor: [
			'United States of America',
			'British Colonial Empire (Americas clip — Canada & remaining colonies)',
			'Spanish Empire (Americas clip)',
			'Russian America (Alaska clip)',
			'Haudenosaunee',
			'Greenland',
			'Caribbean territories (NE supplement)'
		],
		notes: [
			'New France excluded after 1763 cutoff.',
			'New Netherland excluded after 1674 cutoff.',
			'France has no mainland North American possessions except Saint Pierre and Miquelon (NE supplement).'
		]
	},
	{
		year: 1783,
		summary:
			'Treaty of Paris ends Revolutionary War: US independence recognized; Vermont Republic (1777–1791); Britain keeps Canada; Spain holds Florida and Louisiana.',
		expectedMajor: [
			'United States of America',
			'Vermont Republic',
			'British Colonial Empire (Americas clip)',
			'Spanish Empire (Americas clip)',
			'Russian America (Alaska clip)',
			'Greenland',
			'Caribbean territories (NE supplement)'
		],
		notes: [
			'Vermont operated as a de facto republic until statehood in 1791.',
			'British Colonial Empire clip approximates Canada + remaining British American holdings.'
		]
	}
];

export function shouldExcludeCliopatriaByName(name: string): boolean {
	if (name.startsWith('(') && name.endsWith(')')) return true;
	if ((CLIOPATRIA_GLOBAL_EXCLUSIONS as readonly string[]).includes(name)) return true;
	if ((CLIOPATRIA_GLOBAL_EMPIRE_NAMES as readonly string[]).includes(name)) return true;
	return false;
}

export function shouldClipToAmericas(name: string): boolean {
	return (CLIOPATRIA_CLIP_TO_AMERICAS as readonly string[]).includes(name);
}

export function isAnachronisticPolity(name: string, year: number): boolean {
	for (const cutoff of ANACHRONISM_CUTOFFS) {
		if (cutoff.name === name && year > cutoff.lastValidYear) return true;
	}
	return false;
}
