import type { GranularityRule } from '$lib/types/data';
import { DEFAULT_GRANULARITY_RULES } from './granularityRules';

/** Worldwide timeline windows (wars, crises) that apply regardless of active region. */
export const GLOBAL_GRANULARITY_RULES: GranularityRule[] = [
	{
		regionId: 'world',
		from: '1000-01-01',
		to: '1599-12-31',
		stepDays: 365,
		reason: 'Medieval era — yearly stepping'
	},
	{
		regionId: 'world',
		from: '1600-01-01',
		to: '1774-12-31',
		stepDays: 365,
		reason: 'Early modern era — yearly stepping'
	},
	{
		regionId: 'world',
		from: '1914-01-01',
		to: '1918-12-31',
		stepDays: 30,
		reason: 'World War I'
	},
	{
		regionId: 'world',
		from: '1939-09-01',
		to: '1945-09-30',
		stepDays: 30,
		reason: 'World War II'
	},
	{
		regionId: 'world',
		from: '1970-01-01',
		to: '2026-12-31',
		stepDays: 365,
		reason: 'Default yearly stepping (1970–today)'
	}
];

/** All granularity rules: global + legacy NA defaults + regional (merged at build). */
export function buildAllGranularityRules(
	regionalRules: GranularityRule[] = []
): GranularityRule[] {
	const naRules = DEFAULT_GRANULARITY_RULES.filter((r) => r.regionId === 'north-america').map(
		(r) => ({ ...r, regionId: r.regionId === 'north-america' ? 'us-canada' : r.regionId })
	);

	const seen = new Set<string>();
	const merged: GranularityRule[] = [];

	for (const rule of [...GLOBAL_GRANULARITY_RULES, ...naRules, ...regionalRules]) {
		const key = `${rule.regionId}:${rule.from}:${rule.to}:${rule.stepDays}`;
		if (seen.has(key)) continue;
		seen.add(key);
		merged.push(rule);
	}

	return merged;
}
