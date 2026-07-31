/**
 * Merges per-region curated data modules into build-time lookup tables.
 * Regional subagents add files under scripts/geo/regions/{regionId}/.
 */

import type { LeaderTerm } from '../../../src/lib/polity/leaders.js';
import type { PolityMetadata } from '../government-types.js';

export interface RegionalBorderData {
	nameCountryCode: Record<string, string>;
	labelAnchors: Record<string, [number, number]>;
	anchorYears: number[];
}

export interface RegionalCurationBundle {
	border: RegionalBorderData;
	leaderTerms: Record<string, LeaderTerm[]>;
	polityMetadata: Record<string, PolityMetadata>;
	granularityRules: import('../../../src/lib/types/data.js').GranularityRule[];
}

function mergeRecords<T extends Record<string, unknown>>(bundles: T[]): T {
	return Object.assign({}, ...bundles) as T;
}

/** Import all regional modules that exist at build time. */
async function loadRegionalBundles(): Promise<RegionalCurationBundle[]> {
	const regionIds = [
		'british-isles',
		'western-europe',
		'nordics-baltics',
		'eastern-europe',
		'russia-caucasus',
		'middle-east',
		'north-africa',
		'west-africa',
		'east-africa-horn',
		'southern-africa',
		'south-asia',
		'china-taiwan-mongolia',
		'japan-korea',
		'southeast-asia',
		'oceania-pacific',
		'brazil',
		'andean-southern-cone',
		'south-america-north',
		'us-canada',
		'caribbean-central-america'
	];

	const bundles: RegionalCurationBundle[] = [];

	for (const id of regionIds) {
		try {
			const mod = await import(`./${id}/index.ts`);
			if (mod?.default) bundles.push(mod.default as RegionalCurationBundle);
		} catch {
			// Region module not yet created — skip
		}
	}

	return bundles;
}

let cached: {
	nameCountryCode: Record<string, string>;
	labelAnchors: Record<string, [number, number]>;
	anchorYears: number[];
	leaderTerms: Record<string, LeaderTerm[]>;
	polityMetadata: Record<string, PolityMetadata>;
	granularityRules: import('../../../src/lib/types/data.js').GranularityRule[];
} | null = null;

export async function loadMergedRegionalData() {
	if (cached) return cached;

	const bundles = await loadRegionalBundles();

	const borderNameMaps = bundles.map((b) => b.border.nameCountryCode);
	const labelAnchorMaps = bundles.map((b) => b.border.labelAnchors);
	const anchorYearLists = bundles.flatMap((b) => b.border.anchorYears);
	const leaderMaps = bundles.map((b) => b.leaderTerms);
	const metadataMaps = bundles.map((b) => b.polityMetadata);

	cached = {
		nameCountryCode: mergeRecords(borderNameMaps),
		labelAnchors: mergeRecords(labelAnchorMaps),
		anchorYears: [...new Set(anchorYearLists)],
		leaderTerms: mergeRecords(leaderMaps),
		polityMetadata: mergeRecords(metadataMaps),
		granularityRules: bundles.flatMap((b) => b.granularityRules)
	};

	return cached;
}
