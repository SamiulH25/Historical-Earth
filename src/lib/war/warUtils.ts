import { addDays, differenceInCalendarDays, format, parseISO } from 'date-fns';
import type { MapEntity } from '$lib/layers/types';
import type { WarTheaterArtifact } from './model';
import type { WarMetadata, WarPhase } from './types';

export interface WarSideDisplay {
	id: string;
	name: string;
	color: string;
}

/** True when the war can render theater data (v2 artifact or card metadata). */
export function hasWarDisplayData(
	war: MapEntity,
	artifactWarIds: ReadonlySet<string> = new Set()
): boolean {
	if (artifactWarIds.has(war.id)) return true;
	return war.card.war != null;
}

export function resolveWarStepDays(
	war: MapEntity,
	artifact?: WarTheaterArtifact | null
): number {
	return artifact?.stepDays ?? war.card.war?.stepDays ?? 7;
}

export function resolveWarSides(
	war: MapEntity,
	artifact?: WarTheaterArtifact | null
): WarSideDisplay[] {
	if (artifact?.sides?.length) {
		return artifact.sides.map((side) => ({
			id: side.id,
			name: side.name,
			color: side.color
		}));
	}
	return (war.card.war?.belligerents ?? []).map((belligerent) => ({
		id: belligerent.side,
		name: belligerent.name,
		color: belligerent.color
	}));
}

export function activeWarPhaseAtDate(
	date: string,
	war: MapEntity,
	artifact?: WarTheaterArtifact | null
): WarPhase | null {
	const phases = artifact?.phases ?? war.card.war?.phases;
	if (!phases?.length) return null;
	for (const phase of phases) {
		if (date >= phase.start && date <= phase.end) return phase;
	}
	return null;
}

/**
 * Curated battles (Civil War, WWI, WWII, European wars) use `battle-<prefix>-…`.
 * WarAtlas imports use `battle-waratlas-` and render as minor markers.
 */
export function isMajorBattle(entity: MapEntity): boolean {
	if (entity.type !== 'battle') return false;
	if (entity.id.startsWith('battle-waratlas-')) return false;
	return entity.id.startsWith('battle-');
}

export function isMinorBattle(entity: MapEntity): boolean {
	if (entity.type !== 'battle') return false;
	return entity.id.startsWith('battle-waratlas-');
}

/** Snap a date to the war's step grid (e.g. 7-day weekly steps). */
export function snapToWarStep(date: string, war: MapEntity, stepDays?: number): string {
	const step = stepDays ?? war.card.war?.stepDays ?? 7;
	const from = war.validFrom ? parseISO(war.validFrom) : parseISO('1600-01-01');
	const to = war.validTo ? parseISO(war.validTo) : from;
	const d = parseISO(date);
	const daysSinceStart = differenceInCalendarDays(d, from);
	const snappedDays = Math.round(daysSinceStart / step) * step;
	let snapped = addDays(from, snappedDays);
	if (snapped < from) snapped = from;
	if (snapped > to) snapped = to;
	return format(snapped, 'yyyy-MM-dd');
}

export interface WarTimelineTick {
	date: string;
	label: string;
	kind: 'phase' | 'battle';
}

/** Phase boundaries and major-battle dates sampled across the war window. */
export function getWarTimelineTicks(
	war: MapEntity,
	battles: MapEntity[],
	artifact?: WarTheaterArtifact | null
): WarTimelineTick[] {
	const ticks: WarTimelineTick[] = [];
	for (const phase of artifact?.phases ?? war.card.war?.phases ?? []) {
		ticks.push({ date: phase.start, label: phase.name, kind: 'phase' });
	}
	for (const battle of battles) {
		if (!isMajorBattle(battle)) continue;
		const date = battle.validFrom ?? battle.validTo;
		if (!date) continue;
		ticks.push({ date, label: battle.name, kind: 'battle' });
	}
	return ticks;
}

/** Sample dates across a war window to discover battles for timeline ticks. */
export function sampleWarQueryDates(
	war: MapEntity,
	artifact?: WarTheaterArtifact | null
): string[] {
	const dates = new Set<string>();
	if (war.validFrom) dates.add(war.validFrom);
	if (war.validTo) dates.add(war.validTo);
	for (const phase of artifact?.phases ?? war.card.war?.phases ?? []) {
		dates.add(phase.start);
		dates.add(phase.end);
		const fromMs = parseISO(phase.start).getTime();
		const toMs = parseISO(phase.end).getTime();
		if (toMs > fromMs) {
			const mid = new Date(fromMs + (toMs - fromMs) / 2).toISOString().slice(0, 10);
			dates.add(mid);
		}
	}
	return [...dates];
}

/** Normalized position in [0, 1] of a date within a war's window. */
export function warPositionFromDate(date: string, war: MapEntity): number {
	const from = war.validFrom ? parseISO(war.validFrom).getTime() : 0;
	const to = war.validTo ? parseISO(war.validTo).getTime() : 0;
	const ms = parseISO(date).getTime();
	if (to <= from) return 0;
	return Math.min(1, Math.max(0, (ms - from) / (to - from)));
}

/** Date at a normalized position [0, 1] within a war's window. */
export function warDateFromPosition(position: number, war: MapEntity): string {
	const from = war.validFrom ?? '1600-01-01';
	const to = war.validTo ?? from;
	const fromMs = parseISO(from).getTime();
	const toMs = parseISO(to).getTime();
	const clamped = Math.min(1, Math.max(0, position));
	const ms = fromMs + clamped * (toMs - fromMs);
	return new Date(ms).toISOString().slice(0, 10);
}

export function isWithinWar(date: string, war: MapEntity): boolean {
	if (!war.validFrom || !war.validTo) return false;
	return date >= war.validFrom && date <= war.validTo;
}

/** Calendar-day span of a war window; open-ended wars sort as least specific. */
export function warDurationDays(war: MapEntity): number {
	if (!war.validFrom || !war.validTo) return Number.MAX_SAFE_INTEGER;
	return differenceInCalendarDays(parseISO(war.validTo), parseISO(war.validFrom));
}

/** Sort wars by specificity: shortest window first, then latest validFrom. */
export function compareWarSpecificity(a: MapEntity, b: MapEntity): number {
	const durationDelta = warDurationDays(a) - warDurationDays(b);
	if (durationDelta !== 0) return durationDelta;
	return (b.validFrom ?? '').localeCompare(a.validFrom ?? '');
}

/** Among wars active on `date`, return the most specific (narrowest) window. */
export function mostSpecificWarAtDate(date: string, wars: MapEntity[]): MapEntity | null {
	const matching = wars.filter((war) => isWithinWar(date, war));
	if (matching.length === 0) return null;
	return matching.sort(compareWarSpecificity)[0];
}

/**
 * War entry prompt for `date`, skipping a dismissed id and falling back to broader
 * overlapping wars when the most specific match was dismissed.
 */
export function warPromptAtDate(
	date: string,
	wars: MapEntity[],
	dismissedWarId: string | null = null,
	artifactWarIds: ReadonlySet<string> = new Set()
): MapEntity | null {
	const matching = wars
		.filter((war) => isWithinWar(date, war))
		.filter((war) => hasWarDisplayData(war, artifactWarIds))
		.sort(compareWarSpecificity);
	for (const war of matching) {
		if (dismissedWarId === war.id) continue;
		return war;
	}
	return null;
}

export function activeWarPhase(date: string, war: MapEntity): WarPhase | null {
	return activeWarPhaseAtDate(date, war);
}

export function warBBox(war: MapEntity): [number, number, number, number] | null {
	const meta = war.card.war;
	if (!meta?.theater) return null;
	return meta.theater.bbox;
}

export function warMetadata(war: MapEntity): WarMetadata | null {
	return war.card.war ?? null;
}
