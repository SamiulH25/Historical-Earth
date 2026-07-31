import { derived, get, writable } from 'svelte/store';
import { differenceInCalendarDays, parseISO } from 'date-fns';
import { clampDate } from '$lib/time/granularity';

export const TIME_RANGE_START = '1600-01-01';
export const TIME_RANGE_END = new Date().toISOString().slice(0, 10);

/** ISO date string committed to map layers, e.g. "2024-06-15" */
export const activeDate = writable<string>(TIME_RANGE_END);

export const isPlaying = writable(false);
export const playbackSpeed = writable(1);
/** True while the timeline slider is dragged. */
export const isScrubbing = writable(false);

export interface EraSelection {
	id: string;
	start: string;
	end: string;
	label: string;
	stepDays: number;
}

/** When set, the timeline zooms to this era's date range. */
export const selectedEra = writable<EraSelection | null>(null);

/** Date shown in the UI (same as active timeline date). */
export const displayDate = derived(activeDate, ($active) => $active);

export const SPEED_PRESETS = [0.5, 1, 2, 4] as const;
export type PlaybackSpeed = (typeof SPEED_PRESETS)[number];

export function getVisibleRange(): { start: string; end: string } {
	const era = get(selectedEra);
	return {
		start: era?.start ?? TIME_RANGE_START,
		end: era?.end ?? TIME_RANGE_END
	};
}

function visibleRangeMs(): { startMs: number; endMs: number; spanMs: number } {
	const { start, end } = getVisibleRange();
	const startMs = parseISO(start).getTime();
	const endMs = parseISO(end).getTime();
	return { startMs, endMs, spanMs: endMs - startMs };
}

/** Normalized position in [0, 1] along the visible date range. */
export const timelinePosition = derived([activeDate, selectedEra], ([$activeDate]) => {
	const { startMs, spanMs } = visibleRangeMs();
	const ms = parseISO($activeDate).getTime();
	if (spanMs <= 0) return 1;
	return (ms - startMs) / spanMs;
});

/** Milliseconds since epoch for the active date (UTC midnight). */
export const activeDateMs = derived(activeDate, ($activeDate) => parseISO($activeDate).getTime());

/** Days elapsed since range start (for layer convenience). */
export const daysSinceRangeStart = derived(activeDate, ($activeDate) =>
	differenceInCalendarDays(parseISO($activeDate), parseISO(TIME_RANGE_START))
);

export const visibleRangeStart = derived(selectedEra, ($era) => $era?.start ?? TIME_RANGE_START);
export const visibleRangeEnd = derived(selectedEra, ($era) => $era?.end ?? TIME_RANGE_END);
export const isTimelineZoomed = derived(selectedEra, ($era) => $era !== null);

export function dateFromPosition(position: number): string {
	const { startMs, spanMs } = visibleRangeMs();
	const clamped = Math.min(1, Math.max(0, position));
	const ms = startMs + clamped * spanMs;
	return new Date(ms).toISOString().slice(0, 10);
}

export function positionFromDate(isoDate: string): number {
	const { startMs, spanMs } = visibleRangeMs();
	const ms = parseISO(isoDate).getTime();
	if (spanMs <= 0) return 1;
	return (ms - startMs) / spanMs;
}

export function clampDateToVisible(date: string): string {
	const globallyClamped = clampDate(date);
	const era = get(selectedEra);
	if (!era) return globallyClamped;

	const d = parseISO(globallyClamped);
	const start = parseISO(era.start);
	const end = parseISO(era.end);

	if (d < start) return era.start;
	if (d > end) return era.end;
	return globallyClamped;
}

export function selectEra(era: EraSelection): void {
	const current = get(selectedEra);
	if (current?.id === era.id) {
		clearEraSelection();
		return;
	}

	selectedEra.set(era);
	const active = get(activeDate);
	const clamped = clampDateToVisible(active);
	activeDate.set(clamped === active ? active : era.start);
}

export function clearEraSelection(): void {
	selectedEra.set(null);
}
