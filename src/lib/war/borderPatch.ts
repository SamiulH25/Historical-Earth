import type { WarBorderPatchRef } from './model';

export interface ActiveWarBorderPatch extends WarBorderPatchRef {
	warId: string;
}

let activePatch: ActiveWarBorderPatch | null = null;

export function setActiveWarBorderPatch(patch: ActiveWarBorderPatch | null): void {
	activePatch = patch;
}

export function getActiveWarBorderPatch(): ActiveWarBorderPatch | null {
	return activePatch;
}

/**
 * Opacity multiplier for global border layers when a war border patch is active.
 * `supersede` hides borders for matching snapshot dates; `align` leaves them visible.
 */
export function borderSnapshotOpacityMultiplier(snapshotDate: string): number {
	if (!activePatch) return 1;
	if (!activePatch.snapshotDates.includes(snapshotDate)) return 1;
	return activePatch.mode === 'supersede' ? 0 : 1;
}
