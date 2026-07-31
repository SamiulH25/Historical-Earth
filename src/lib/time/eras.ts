import { differenceInCalendarDays, format, parseISO } from 'date-fns';
import { GRANULARITY_RULES } from './granularity';

export interface NavigableEra {
	id: string;
	start: string;
	end: string;
	label: string;
	stepDays: number;
	spanDays: number;
}

const ERA_COLORS = [
	'#5b9fd4',
	'#d4a55b',
	'#9b7fd4',
	'#d45b7a',
	'#5bd4a8',
	'#d47a5b',
	'#7ab8d4',
	'#c4d45b'
] as const;

export function getNavigableEras(): NavigableEra[] {
	return GRANULARITY_RULES.map((rule, index) => ({
		id: `${rule.start}-${rule.end}-${index}`,
		start: rule.start,
		end: rule.end,
		label: rule.label ?? `${rule.start} – ${rule.end}`,
		stepDays: rule.stepDays,
		spanDays: differenceInCalendarDays(parseISO(rule.end), parseISO(rule.start))
	})).sort((a, b) => a.start.localeCompare(b.start) || a.spanDays - b.spanDays);
}

export function formatEraRange(start: string, end: string): string {
	const startYear = parseISO(start).getFullYear();
	const endYear = parseISO(end).getFullYear();
	if (startYear === endYear) return String(startYear);
	return `${startYear}–${endYear}`;
}

export function formatEraRangeDetailed(start: string, end: string): string {
	const startDate = parseISO(start);
	const endDate = parseISO(end);
	const startYear = startDate.getFullYear();
	const endYear = endDate.getFullYear();

	if (startYear === endYear) {
		return format(startDate, 'MMM d') === format(endDate, 'MMM d')
			? format(startDate, 'MMM d, yyyy')
			: `${format(startDate, 'MMM d')} – ${format(endDate, 'MMM d, yyyy')}`;
	}

	return `${format(startDate, 'MMM yyyy')} – ${format(endDate, 'MMM yyyy')}`;
}

export function eraAccentColor(index: number): string {
	return ERA_COLORS[index % ERA_COLORS.length];
}

/** Pick tick interval in years for a visible timeline span. */
export function getTickIntervalYears(spanYears: number): number {
	if (spanYears <= 3) return 1;
	if (spanYears <= 15) return 2;
	if (spanYears <= 40) return 5;
	if (spanYears <= 120) return 10;
	if (spanYears <= 250) return 25;
	return 50;
}

export function getTimelineTicks(startIso: string, endIso: string): number[] {
	const startYear = parseISO(startIso).getFullYear();
	const endYear = parseISO(endIso).getFullYear();
	const spanYears = Math.max(1, endYear - startYear);
	const step = getTickIntervalYears(spanYears);

	const ticks: number[] = [];
	const alignedStart = Math.floor(startYear / step) * step;
	for (let year = alignedStart; year <= endYear; year += step) {
		if (year >= startYear) ticks.push(year);
	}
	if (ticks.length === 0 || ticks[ticks.length - 1] !== endYear) {
		ticks.push(endYear);
	}
	return ticks;
}
