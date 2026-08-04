/**
 * Early-modern era (1600–1800) overlap resolution and render filtering.
 *
 * Cliopatria encodes many polities as global empire overlays that coexist with
 * their constituent regions (Holy Roman Empire vs Bavaria/Saxony, Qing Empire vs
 * China, Mughal Empire vs Rajputana/Bengal). For a legible world map we drop the
 * parent overlay when a child is present, or drop children while the sovereign
 * state is present — decided per case with hand-authored rules.
 *
 * Sources consulted: Peace of Westphalia 1648, Treaty of Utrecht 1713, Treaty of
 * Paris 1763/1783, US Declaration of Independence 1776, French Consulate
 * 1799–1804, Qing tributary relations, Mughal decline 1707–1757.
 */

import { area, type Feature } from '@turf/turf';
import { CLIOPATRIA_REGIONAL_COLONIAL, isColonialEraYear } from './colonial.js';

export const EARLY_MODERN_FROM = 1600;
export const EARLY_MODERN_TO = 1800;

export function isEarlyModernYear(year: number): boolean {
	return year >= EARLY_MODERN_FROM && year <= EARLY_MODERN_TO;
}

export interface OverlapRule {
	fromYear: number;
	toYear: number;
	/** drop-parent: drop `parent` when any of `whenPresent`/`whenCodePresent` exists. */
	action: 'drop-parent' | 'drop-children' | 'drop';
	/** Raw `polity` prop of the feature to drop (any source). */
	parent?: string;
	/** Names to drop unconditionally (any source). */
	drop?: string | readonly string[];
	/** Child names whose presence triggers a drop-parent. */
	whenPresent?: readonly string[];
	/** ISO codes whose presence triggers a drop-parent. */
	whenCodePresent?: readonly string[];
	/** Names dropped while `parent` is present (drop-children). */
	children?: readonly string[];
	reason: string;
}

/**
 * Hand-authored overlap rules for the early-modern era. Names match the raw
 * `polity` property as it appears in Cliopatria / historical-basemaps features.
 */
export const OVERLAP_RESOLUTION_RULES: readonly OverlapRule[] = [
	// --- Holy Roman Empire overlay vs its German member states (all DE) ---
	{
		fromYear: 1600,
		toYear: 1806,
		action: 'drop-parent',
		parent: 'Holy Roman Empire',
		whenPresent: ['Bavaria', 'Saxony', 'Hanover', 'Württemberg', 'Baden', 'Prussia'],
		reason: 'HRE overlay duplicates constituent German states (all DE).'
	},
	// --- Qing Empire vs China core (same CN state) ---
	{
		fromYear: 1644,
		toYear: 1800,
		action: 'drop-parent',
		parent: 'Qing Empire',
		whenPresent: ['China'],
		reason: 'Qing Empire and China are the same CN state.'
	},
	// --- Mughal Empire is the sovereign state; constituent mosaic is noise ---
	{
		fromYear: 1600,
		toYear: 1750,
		action: 'drop-children',
		parent: 'Mughal Empire',
		children: ['Rajputana', 'Rajputs', 'Bengal', 'Gujarat', 'Orissa', 'Sindh', 'Multan'],
		reason: 'Mughal Empire (IN) is the sovereign state; constituent mosaic is noise.'
	},
	// --- Regime duplicates (deterministic pick — see REGIME_NAME_PRIORITY) ---
	{
		fromYear: 1600,
		toYear: 1800,
		action: 'drop',
		drop: 'French Consulate',
		whenCodePresent: ['FR'],
		reason: 'French Consulate duplicates France (FR).'
	},
	// --- Anachronistic labels ---
	{
		fromYear: 1600,
		toYear: 1803,
		action: 'drop',
		drop: 'Austrian Empire',
		reason: 'Austrian Empire proclaimed 1804; Habsburg Monarchy is correct before then.'
	},
	// --- Spanish America: Jesuit missions inside viceroyalty polygons ---
	{
		fromYear: 1600,
		toYear: 1800,
		action: 'drop-children',
		parent: 'Vice Royalty of Peru',
		children: ['Jesuit Reducciones'],
		reason: 'Jesuit Reducciones are a subset of the Peruvian viceroyalty footprint.'
	},
	{
		fromYear: 1600,
		toYear: 1800,
		action: 'drop-children',
		parent: 'Vice-Royalty of Peru',
		children: ['Jesuit Reducciones'],
		reason: 'Jesuit Reducciones are a subset of the Peruvian viceroyalty footprint.'
	},
	{
		fromYear: 1600,
		toYear: 1800,
		action: 'drop-children',
		parent: 'Vice-Royalty of Brazil',
		children: ['Jesuit Reducciones'],
		reason: 'Jesuit Reducciones are a subset of the Brazilian viceroyalty footprint.'
	},
	{
		fromYear: 1600,
		toYear: 1800,
		action: 'drop-children',
		parent: 'Paraguay',
		children: ['Jesuit Reducciones'],
		reason: 'Jesuit Reducciones overlap the Paraguay colonial polygon.'
	},
	{
		fromYear: 1600,
		toYear: 1800,
		action: 'drop-children',
		parent: 'Viceroyalty of the Río de la Plata',
		children: ['Jesuit Reducciones'],
		reason: 'Jesuit Reducciones are a subset of the Río de la Plata viceroyalty.'
	},
	// --- Itza enclave inside New Spain ---
	{
		fromYear: 1600,
		toYear: 1800,
		action: 'drop-children',
		parent: 'Vice Royalty of New Spain',
		children: ['Itza Mayans'],
		reason: 'Itza Mayans are an enclave inside the New Spain polygon.'
	},
	{
		fromYear: 1600,
		toYear: 1800,
		action: 'drop-children',
		parent: 'Vice-Royalty of New Spain',
		children: ['Itza Mayans'],
		reason: 'Itza Mayans are an enclave inside the New Spain polygon.'
	},
	// --- Irish Confederate Wars: contested overlap with Stuart crown lands ---
	{
		fromYear: 1640,
		toYear: 1652,
		action: 'drop-children',
		parent: 'England and Ireland',
		children: ['Irish Catholic Confederation'],
		reason: 'Irish Catholic Confederation overlaps the Stuart crown polygon during the Confederate Wars.'
	},
	// --- Ottoman global overlay vs North African / Caucasus constituents ---
	{
		fromYear: 1600,
		toYear: 1800,
		action: 'drop-parent',
		parent: 'Ottoman Empire',
		whenPresent: ['Regency of Algiers', 'Beylik of Tunis'],
		reason: 'Ottoman Empire overlay duplicates the Algiers and Tunis regencies.'
	},
	// --- Greenland is part of Denmark-Norway ---
	{
		fromYear: 1600,
		toYear: 1800,
		action: 'drop-parent',
		parent: 'Greenland',
		whenPresent: ['Denmark-Norway'],
		reason: 'Greenland is a dependency of Denmark-Norway, not a separate sovereign polity.'
	},
	// --- Haudenosaunee vs United States (basemap shows US before 1776) ---
	{
		fromYear: 1600,
		toYear: 1800,
		action: 'drop-parent',
		parent: 'Haudenosaunee',
		whenPresent: ['United States of America'],
		reason: 'Haudenosaunee overlaps the US polygon when both are present.'
	}
];

/**
 * Deterministic same-code duplicate picker, applied per ISO code (for codes NOT
 * in CODES_WITH_DISTINCT_POLITIES). Replaces the area-based tie-break so regime
 * duplicates resolve to the canonical name instead of whichever polygon is larger.
 */
export const REGIME_NAME_PRIORITY: Record<string, readonly string[]> = {
	FR: ['France', 'French First Republic', 'French Republic', 'French Consulate', 'Kingdom of France'],
	ZA: ['Cape Colony', 'British Cape Colony', 'Dutch Cape Colony'],
	SE: ['Sweden', 'Swedish Empire'],
	PL: ['Polish-Lithuanian Commonwealth', 'Poland-Lithuania', 'Poland'],
	AT: ['Habsburg Monarchy', 'Austrian Empire', 'Austria']
};

const HISTORICAL_BASEMAPS_SOURCE = 'aourednik/historical-basemaps';
const CLIOPATRIA_SOURCE = 'seshat/cliopatria-v0.2.0';

function readPolityLabel(feature: Feature): string {
	return String(feature.properties?.polity ?? feature.properties?.name ?? '').trim();
}

function readCountryCode(feature: Feature): string | undefined {
	const code = feature.properties?.countryCode;
	return typeof code === 'string' && code ? code.toUpperCase() : undefined;
}

function isBasemapFeature(feature: Feature): boolean {
	return String(feature.properties?.source ?? '').includes('historical-basemaps');
}

function isCliopatriaFeature(feature: Feature): boolean {
	return String(feature.properties?.source ?? '').includes('cliopatria');
}

function isEthnographicName(name: string): boolean {
	return /hunter[- ]?gatherer|shellfish|marine mammal|aboriginal|pampas cultures|papous|city-states$/i.test(
		name
	);
}

/** Drop parent features when the listed children are present (any source). */
function applyDropParentRules(
	features: Feature[],
	year: number,
	rules: readonly OverlapRule[]
): Feature[] {
	const names = new Set(features.map(readPolityLabel));
	const codes = new Set(features.map(readCountryCode).filter(Boolean));

	const dropNames = new Set<string>();
	for (const rule of rules) {
		if (rule.action !== 'drop-parent') continue;
		if (year < rule.fromYear || year > rule.toYear) continue;
		if (!rule.parent) continue;
		const triggered =
			(rule.whenPresent?.some((n) => names.has(n)) ?? false) ||
			(rule.whenCodePresent?.some((c) => codes.has(c)) ?? false);
		if (triggered) dropNames.add(rule.parent);
	}

	if (dropNames.size === 0) return features;
	return features.filter((f) => !dropNames.has(readPolityLabel(f)));
}

/** Drop the listed children while the parent feature is present. */
function applyDropChildrenRules(
	features: Feature[],
	year: number,
	rules: readonly OverlapRule[]
): Feature[] {
	const present = new Set(features.map(readPolityLabel));
	const dropNames = new Set<string>();

	for (const rule of rules) {
		if (rule.action !== 'drop-children') continue;
		if (year < rule.fromYear || year > rule.toYear) continue;
		if (!rule.parent || !rule.children) continue;
		if (present.has(rule.parent)) {
			for (const child of rule.children) dropNames.add(child);
		}
	}

	if (dropNames.size === 0) return features;
	return features.filter((f) => !dropNames.has(readPolityLabel(f)));
}

/** Drop named features unconditionally (when active in year range). */
function applyUnconditionalDrops(
	features: Feature[],
	year: number,
	rules: readonly OverlapRule[]
): Feature[] {
	const present = new Set(features.map(readPolityLabel));
	const codes = new Set(features.map(readCountryCode).filter(Boolean));
	const dropNames = new Set<string>();

	for (const rule of rules) {
		if (rule.action !== 'drop') continue;
		if (year < rule.fromYear || year > rule.toYear) continue;
		const names = typeof rule.drop === 'string' ? [rule.drop] : (rule.drop ?? []);
		let triggered =
			(rule.whenCodePresent?.some((c) => codes.has(c)) ?? false) ||
			(rule.whenPresent?.some((n) => present.has(n)) ?? false);
		if (!rule.whenCodePresent && !rule.whenPresent) triggered = true;
		if (triggered) for (const n of names) dropNames.add(n);
	}

	if (dropNames.size === 0) return features;
	return features.filter((f) => !dropNames.has(readPolityLabel(f)));
}

/**
 * Deterministic same-code duplicate picker. For codes with a REGIME_NAME_PRIORITY
 * list, keep the first feature whose polity name is in the priority list (in
 * priority order) and drop the rest of that code. Codes without a list are left
 * untouched (dedupeBorderFeatures still applies its own logic afterwards).
 */
function applyRegimeNamePriority(features: Feature[]): Feature[] {
	const priorityCodes = Object.keys(REGIME_NAME_PRIORITY);
	const byCode = new Map<string, Feature[]>();

	for (const feature of features) {
		const code = readCountryCode(feature);
		if (!code || !priorityCodes.includes(code)) continue;
		const group = byCode.get(code) ?? [];
		group.push(feature);
		byCode.set(code, group);
	}

	if (byCode.size === 0) return features;

	const keep = new Set<Feature>();
	for (const [code, group] of byCode) {
		if (group.length < 2) {
			keep.add(group[0]);
			continue;
		}
		const priority = REGIME_NAME_PRIORITY[code];
		const ranked = [...group].sort((a, b) => {
			const ai = priority.findIndex((n) => n === readPolityLabel(a));
			const bi = priority.findIndex((n) => n === readPolityLabel(b));
			const ar = ai === -1 ? priority.length : ai;
			const br = bi === -1 ? priority.length : bi;
			return ar - br;
		});
		keep.add(ranked[0]);
	}

	return features.filter((f) => {
		const code = readCountryCode(f);
		if (!code || !priorityCodes.includes(code)) return true;
		return keep.has(f);
	});
}

/**
 * Resolve empire-overlay / constituent overlaps with curated rules, then apply
 * deterministic same-code regime priority. Idempotent. Runs BEFORE the uncoded
 * basemap drop so rule triggers (Tibet, Siam, …) are still visible.
 */
export function resolveOverlappingPolities(features: Feature[], year: number): Feature[] {
	let result = applyDropParentRules(features, year, OVERLAP_RESOLUTION_RULES);
	result = applyDropChildrenRules(result, year, OVERLAP_RESOLUTION_RULES);
	result = applyUnconditionalDrops(result, year, OVERLAP_RESOLUTION_RULES);
	return applyRegimeNamePriority(result);
}

/** Uncoded Cliopatria polities worth drawing in the early-modern world view. */
const EARLY_MODERN_UNCODED_CLIOPATRIA_WHITELIST = new Set<string>([
	...CLIOPATRIA_REGIONAL_COLONIAL,
	'Jesuit Reducciones',
	'Haudenosaunee',
	'Itza Mayans',
	'Greenland',
	'Ethiopian Empire'
]);

/** Drop uncoded ethnographic basemap fragments and redundant Cliopatria overlays. */
export function filterEarlyModernRenderFeatures(
	features: Feature[],
	year: number
): Feature[] {
	if (!isEarlyModernYear(year)) return features;

	return features.filter((feature) => {
		const name = readPolityLabel(feature);
		if (!name) return false;
		if (isEthnographicName(name)) return false;

		const countryCode = readCountryCode(feature);

		if (!countryCode && isBasemapFeature(feature)) {
			return false;
		}

		if (!countryCode && isCliopatriaFeature(feature)) {
			return EARLY_MODERN_UNCODED_CLIOPATRIA_WHITELIST.has(name);
		}

		return true;
	});
}

/** Drop tiny uncoded slivers that add visual noise without historical signal. */
export function filterEarlyModernAreaThreshold(
	features: Feature[],
	year: number,
	minAreaKm2 = 25_000
): Feature[] {
	if (!isEarlyModernYear(year)) return features;

	return features.filter((feature) => {
		if (feature.properties?.curated) return true;
		const name = readPolityLabel(feature);
		if (EARLY_MODERN_UNCODED_CLIOPATRIA_WHITELIST.has(name)) return true;
		return area(feature) / 1e6 >= minAreaKm2;
	});
}

/** Back-compat re-exports (colonial-render uses these names; keep behavior). */
export function filterColonialEraRenderFeatures(
	features: Feature[],
	year: number
): Feature[] {
	return filterEarlyModernRenderFeatures(features, year);
}

export function filterColonialEraAreaThreshold(
	features: Feature[],
	year: number,
	minAreaKm2 = 25_000
): Feature[] {
	return filterEarlyModernAreaThreshold(features, year, minAreaKm2);
}

export { isColonialEraYear };
