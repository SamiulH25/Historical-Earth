import { get } from 'svelte/store';
import { addDays, addYears, format, isWithinInterval, parseISO, subDays, subYears } from 'date-fns';
import type { GranularityRule as DataGranularityRule } from '$lib/types/data';
import { TIME_RANGE_END, TIME_RANGE_START } from '$lib/stores/timeStore';
import { buildAllGranularityRules } from '$lib/data/granularityGlobal';
import { activeRegionId } from '$lib/stores/regionStore';
import { WORLD_REGION_ID } from '$lib/regions/registry';

/** Default step size outside curated windows (~1 year). */
export const DEFAULT_STEP_DAYS = 365;

/**
 * Active-war fine-step override (days). Set by warStore when a war is active so
 * stepping inside a war window uses the war's cadence (e.g. weekly) regardless
 * of region rules. Null when no war is active.
 */
let warStepOverride: number | null = null;

export function setWarStepOverride(days: number | null): void {
	warStepOverride = days;
}

export function getWarStepOverride(): number | null {
	return warStepOverride;
}

export interface GranularityRule {
	regionId: string;
	/** Inclusive ISO start date. */
	start: string;
	/** Inclusive ISO end date. */
	end: string;
	stepDays: number;
	label?: string;
}

function mapDataRules(rules: DataGranularityRule[]): GranularityRule[] {
	return rules.map((rule) => ({
		regionId: rule.regionId,
		start: rule.from,
		end: rule.to,
		stepDays: rule.stepDays,
		label: rule.reason
	}));
}

/** Bundled fallback until SQLite data store initializes in the browser. */
const bundledRules = buildAllGranularityRules();

/** Active rules — replaced from SQLite on `initDataStore()`. */
export const GRANULARITY_RULES: GranularityRule[] = mapDataRules(bundledRules);

const WAR_RULE_PREFIX = 'war:';

/** Cached `war:*` rules — rebuilt when rules are replaced. */
let warRulesCache: GranularityRule[] | null = null;

function rebuildWarRulesCache(): GranularityRule[] {
	warRulesCache = GRANULARITY_RULES.filter((rule) => rule.regionId.startsWith(WAR_RULE_PREFIX));
	return warRulesCache;
}

function getWarRules(): GranularityRule[] {
	return warRulesCache ?? rebuildWarRulesCache();
}

export function replaceGranularityRules(rules: DataGranularityRule[]): void {
	GRANULARITY_RULES.length = 0;
	GRANULARITY_RULES.push(...mapDataRules(rules));
	warRulesCache = null;
}

function toDate(date: string | Date): Date {
	return typeof date === 'string' ? parseISO(date) : date;
}

function finestStepForRules(d: Date, rules: GranularityRule[]): number | null {
	let step: number | null = null;
	for (const rule of rules) {
		if (
			isWithinInterval(d, {
				start: parseISO(rule.start),
				end: parseISO(rule.end)
			})
		) {
			step = step === null ? rule.stepDays : Math.min(step, rule.stepDays);
		}
	}
	return step;
}

/**
 * Returns the finest step among rules for the active region (or world/global rules),
 * plus any `war:*` windows that contain the date on the global timeline.
 */
export function getStepDays(date: string | Date, regionId?: string): number {
	const d = toDate(date);
	const activeRegion = regionId ?? get(activeRegionId);
	let step = DEFAULT_STEP_DAYS;

	for (const rule of GRANULARITY_RULES) {
		if (rule.regionId.startsWith(WAR_RULE_PREFIX)) continue;

		const applies =
			rule.regionId === 'world' ||
			rule.regionId === 'global' ||
			(activeRegion !== WORLD_REGION_ID && rule.regionId === activeRegion);

		if (
			applies &&
			isWithinInterval(d, {
				start: parseISO(rule.start),
				end: parseISO(rule.end)
			})
		) {
			step = Math.min(step, rule.stepDays);
		}
	}

	const warStep = finestStepForRules(d, getWarRules());
	if (warStep !== null) {
		step = Math.min(step, warStep);
	}

	if (warStepOverride !== null) {
		step = Math.min(step, warStepOverride);
	}

	return step;
}

function advanceByStepDays(date: string, days: number, direction: 'forward' | 'backward'): string {
	const d = parseISO(date);
	const next =
		days >= DEFAULT_STEP_DAYS
			? direction === 'forward'
				? addYears(d, 1)
				: subYears(d, 1)
			: direction === 'forward'
				? addDays(d, days)
				: subDays(d, days);
	return format(next, 'yyyy-MM-dd');
}

/**
 * When a coarse step would skip over a war window, land on the nearest boundary
 * in the direction of travel so short wars remain reachable on the global timeline.
 */
function clampStepToWarBoundary(
	from: string,
	naiveTo: string,
	direction: 'forward' | 'backward'
): string {
	if (warStepOverride !== null) return naiveTo;

	const fromDate = toDate(from);
	const targetDate = toDate(naiveTo);
	if (fromDate.getTime() === targetDate.getTime()) return naiveTo;

	if (direction === 'forward') {
		let nearestStart: string | null = null;
		for (const rule of getWarRules()) {
			const start = parseISO(rule.start);
			if (fromDate >= start) continue;
			if (start <= targetDate) {
				if (!nearestStart || rule.start < nearestStart) nearestStart = rule.start;
			}
		}
		return nearestStart ?? naiveTo;
	}

	let nearestEnd: string | null = null;
	for (const rule of getWarRules()) {
		const end = parseISO(rule.end);
		if (fromDate <= end) continue;
		// Entire war window would be skipped, or the step crosses the war end boundary.
		if (end >= targetDate || targetDate <= end) {
			if (!nearestEnd || rule.end > nearestEnd) nearestEnd = rule.end;
		}
	}
	return nearestEnd ?? naiveTo;
}

export function clampDate(date: string | Date): string {
	const d = toDate(date);
	const start = parseISO(TIME_RANGE_START);
	const end = parseISO(TIME_RANGE_END);

	if (d < start) return TIME_RANGE_START;
	if (d > end) return TIME_RANGE_END;
	return format(d, 'yyyy-MM-dd');
}

export function stepForward(date: string): string {
	const days = getStepDays(date);
	const naive = advanceByStepDays(date, days, 'forward');
	const next = clampStepToWarBoundary(date, naive, 'forward');
	return clampDate(next);
}

export function stepBackward(date: string): string {
	const days = getStepDays(date);
	const naive = advanceByStepDays(date, days, 'backward');
	const prev = clampStepToWarBoundary(date, naive, 'backward');
	return clampDate(prev);
}
