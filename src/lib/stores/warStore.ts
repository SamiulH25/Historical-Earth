import { derived, get, writable, type Unsubscriber } from 'svelte/store';
import type { MapEntity } from '$lib/layers/types';
import { onDataStoreReady, queryAllWars } from '$lib/data/store';
import { activeDate } from '$lib/stores/timeStore';
import { setWarStepOverride } from '$lib/time/granularity';
import {
	ensureArtifactRegistryLoaded,
	loadWarTheaterArtifact,
	peekRegisteredArtifactWarIds
} from '$lib/war/theaterLoader';
import {
	hasWarDisplayData,
	isWithinWar,
	mostSpecificWarAtDate,
	resolveWarStepDays,
	warPromptAtDate
} from '$lib/war/warUtils';

/** Explicitly selected war id — war mode (focused theater) is active only when this is set. */
export const activeWarId = writable<string | null>(null);

/**
 * War id whose entry prompt the user dismissed. Suppressed while the active date
 * remains inside that war's window; re-arms once the date leaves and re-enters.
 */
export const dismissedPromptWarId = writable<string | null>(null);

/** Bump to re-run derived stores after the data layer or artifact registry finishes loading. */
const dataReadyTick = writable(0);

/** Enter war mode (globe marker click or prompt). */
export function selectWar(id: string | null): void {
	if (id) {
		const war = queryAllWars().find((w) => w.id === id);
		if (war?.validFrom) {
			const date = get(activeDate);
			// Jump to the war's start when the current date is outside the theater
			// window so occupation/partition borders are meaningful immediately.
			if (!isWithinWar(date, war)) {
				activeDate.set(war.validFrom);
			}
		}
	}
	activeWarId.set(id);
}

/** Leave war mode — restores the global timeline range; map layers stay in quiet mode. */
export function exitWarMode(): void {
	activeWarId.set(null);
}

/** @deprecated Use exitWarMode */
export function dismissWarPanel(_warId: string | null): void {
	exitWarMode();
}

/** Dismiss the entry prompt for this war until the date leaves and re-enters its window. */
export function dismissWarPrompt(warId: string): void {
	dismissedPromptWarId.set(warId);
}

function warAtDate(date: string): MapEntity | null {
	return mostSpecificWarAtDate(date, queryAllWars());
}

/**
 * Explicitly selected war entity during war mode (not inferred from the timeline date).
 */
export const activeWar = derived([activeWarId, dataReadyTick], ([$activeWarId]) => {
	if (!$activeWarId) return null;
	return queryAllWars().find((war) => war.id === $activeWarId) ?? null;
});

/** Most specific war whose date window contains the active date (for diagnostics). */
export const availableWar = derived([activeDate, dataReadyTick], ([$activeDate]) =>
	warAtDate($activeDate)
);

/** War entry prompt to show, or null when hidden, in war mode, or no renderable data. */
export const warPrompt = derived(
	[activeDate, activeWarId, dismissedPromptWarId, dataReadyTick],
	([$activeDate, $activeWarId, $dismissedPromptWarId]) => {
		if ($activeWarId) return null;
		return warPromptAtDate(
			$activeDate,
			queryAllWars(),
			$dismissedPromptWarId,
			peekRegisteredArtifactWarIds()
		);
	}
);

/**
 * Resolve (but do not apply) the step override for a war. Applying is left to the
 * caller so a stale in-flight resolution can be dropped when war mode changed
 * while the artifact was loading.
 */
async function resolveWarStepOverride(war: MapEntity | null): Promise<() => void> {
	if (!war) return () => setWarStepOverride(null);

	const artifactIds = peekRegisteredArtifactWarIds();
	if (artifactIds.has(war.id)) {
		try {
			const artifact = await loadWarTheaterArtifact(war.id);
			return () => setWarStepOverride(resolveWarStepDays(war, artifact));
		} catch {
			// Fall back to card metadata when artifact load fails.
		}
	}

	const fallback = war.card.war?.stepDays ?? null;
	return () => setWarStepOverride(fallback);
}

/** Keep the time-engine's fine-step override in sync with war mode. */
export function initWarStore(): Unsubscriber {
	let lastWarId: string | null = null;
	let stepSyncGeneration = 0;

	const syncOverride = (): void => {
		const war = get(activeWar);
		const id = war?.id ?? null;
		if (id === lastWarId) return;
		lastWarId = id;
		const generation = ++stepSyncGeneration;
		void resolveWarStepOverride(war).then((apply) => {
			// Drop stale resolutions: war mode changed while the artifact loaded.
			if (generation !== stepSyncGeneration) return;
			apply();
		});
	};

	const syncPromptDismissal = (date: string): void => {
		const dismissedId = get(dismissedPromptWarId);
		if (!dismissedId) return;
		const dismissedWar = queryAllWars().find((war) => war.id === dismissedId);
		if (!dismissedWar) {
			dismissedPromptWarId.set(null);
			return;
		}
		if (!isWithinWar(date, dismissedWar)) {
			dismissedPromptWarId.set(null);
		}
	};

	const unsubscribeActive = activeWar.subscribe(syncOverride);

	const unsubscribeReady = onDataStoreReady(() => {
		dataReadyTick.update((n) => n + 1);
	});

	void ensureArtifactRegistryLoaded().then(() => {
		dataReadyTick.update((n) => n + 1);
		syncOverride();
	});

	const unsubscribeDate = activeDate.subscribe((date) => {
		syncOverride();
		syncPromptDismissal(date);
	});

	return function cleanup(): void {
		unsubscribeActive();
		unsubscribeReady();
		unsubscribeDate();
	};
}

export function resetWarStore(): void {
	activeWarId.set(null);
	dismissedPromptWarId.set(null);
	dataReadyTick.set(0);
	setWarStepOverride(null);
}

export { hasWarDisplayData };
