import { get } from 'svelte/store';
import { addDays, addYears, format, isWithinInterval, parseISO, subDays, subYears } from 'date-fns';
import type { GranularityRule as DataGranularityRule } from '$lib/types/data';
import { TIME_RANGE_END, TIME_RANGE_START } from '$lib/stores/timeStore';
import { buildAllGranularityRules } from '$lib/data/granularityGlobal';
import { activeRegionId } from '$lib/stores/regionStore';
import { WORLD_REGION_ID } from '$lib/regions/registry';

/** Default step size outside curated windows (~1 year). */
export const DEFAULT_STEP_DAYS = 365;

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

export function replaceGranularityRules(rules: DataGranularityRule[]): void {
	GRANULARITY_RULES.length = 0;
	GRANULARITY_RULES.push(...mapDataRules(rules));
}

function toDate(date: string | Date): Date {
	return typeof date === 'string' ? parseISO(date) : date;
}

/**
 * Returns the finest step among rules for the active region (or world/global rules).
 */
export function getStepDays(date: string | Date, regionId?: string): number {
	const d = toDate(date);
	const activeRegion = regionId ?? get(activeRegionId);
	let step = DEFAULT_STEP_DAYS;

	for (const rule of GRANULARITY_RULES) {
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

	return step;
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
	const next =
		days >= DEFAULT_STEP_DAYS
			? addYears(parseISO(date), 1)
			: addDays(parseISO(date), days);
	return clampDate(next);
}

export function stepBackward(date: string): string {
	const days = getStepDays(date);
	const prev =
		days >= DEFAULT_STEP_DAYS
			? subYears(parseISO(date), 1)
			: subDays(parseISO(date), days);
	return clampDate(prev);
}
