import { get } from 'svelte/store';
import { isScrubbing } from '$lib/stores/timeStore';
import { perfMark, perfSetSnapshot } from './perfHooks';

export type LayerRefreshContext = {
	signal: AbortSignal;
	scrubbing: boolean;
};

export type LayerDateSchedulerOptions = {
	/** Stable key for duplicate suppression (e.g. resolved border snapshot date). */
	resolveKey?: (date: string) => string | null;
};

/**
 * Coalesce timeline updates to once per frame with latest-wins preemption.
 * Obsolete in-flight work is aborted — the newest date never waits behind stale fetches.
 */
export type LayerRefreshResult = void | boolean | Promise<void | boolean>;

export function createLayerDateScheduler(
	onRefresh: (date: string, ctx: LayerRefreshContext) => LayerRefreshResult,
	options?: LayerDateSchedulerOptions
): {
	schedule(date: string): void;
	flush(): void;
	destroy(): void;
} {
	let lastApplied: string | null = null;
	let lastAppliedKey: string | null = null;
	let pending: string | null = null;
	let rafId: number | null = null;
	let abortController: AbortController | null = null;
	let inFlightDate: string | null = null;

	const resolveKey = options?.resolveKey;

	const pump = (): void => {
		if (rafId !== null) return;
		rafId = requestAnimationFrame(() => {
			rafId = null;
			flush();
			if (get(isScrubbing) && pending !== null) {
				const pendingKey = resolveKey?.(pending) ?? pending;
				if (pendingKey !== lastAppliedKey) {
					pump();
				}
			}
		});
	};

	const flush = (): void => {
		if (!pending) return;

		const target = pending;
		const targetKey = resolveKey?.(target) ?? target;

		// Skip if already showing this resolved state (key may differ from raw date)
		if (targetKey === lastAppliedKey) {
			pending = null;
			lastApplied = target;
			return;
		}

		pending = null;

		// Preempt stale in-flight work — do not wait for it
		if (abortController) {
			abortController.abort();
			abortController = null;
		}

		const controller = new AbortController();
		abortController = controller;
		inFlightDate = target;

		perfMark('scheduler-start', { date: target });
		perfSetSnapshot({
			schedulerPending: null,
			schedulerInFlight: true,
			requestedDate: target
		});

		Promise.resolve(
			onRefresh(target, {
				signal: controller.signal,
				scrubbing: get(isScrubbing)
			})
		)
			.then((result) => {
				if (controller.signal.aborted) return;
				if (result !== false) {
					lastApplied = target;
					lastAppliedKey = targetKey;
					perfMark('scheduler-end', { date: target });
				} else {
					// Deferred (e.g. scrub fetch throttle) — retry on next pump
					pending = target;
				}
			})
			.catch((error) => {
				if (controller.signal.aborted) return;
				if (error instanceof DOMException && error.name === 'AbortError') return;
				console.error('Layer date refresh failed:', error);
			})
			.finally(() => {
				if (inFlightDate === target) {
					inFlightDate = null;
					abortController = null;
					perfSetSnapshot({ schedulerInFlight: false });
				}
				if (pending !== null) {
					pump();
				}
			});
	};

	const schedule = (date: string): void => {
		pending = date;
		perfMark('scheduler-queue', { date });
		perfSetSnapshot({ schedulerPending: date, requestedDate: date });
		pump();
	};

	const unsubscribeScrub = isScrubbing.subscribe((scrubbing) => {
		if (!scrubbing) {
			pump();
		}
	});

	return {
		schedule,
		flush,
		destroy() {
			unsubscribeScrub();
			if (rafId !== null) cancelAnimationFrame(rafId);
			if (abortController) abortController.abort();
		}
	};
}
