import { isScrubbing } from '$lib/stores/timeStore';

/** Coalesce timeline updates to once per frame — globe stays live while scrubbing. */
export function createLayerDateScheduler(
	onRefresh: (date: string) => void | Promise<void>
): {
	schedule(date: string): void;
	flush(): void;
	destroy(): void;
} {
	let lastApplied: string | null = null;
	let pending: string | null = null;
	let rafId: number | null = null;

	const flush = (): void => {
		if (!pending) return;
		const target = pending;
		pending = null;
		if (target === lastApplied) return;
		lastApplied = target;
		void onRefresh(target);
	};

	const schedule = (date: string): void => {
		pending = date;
		if (rafId !== null) return;
		rafId = requestAnimationFrame(() => {
			rafId = null;
			flush();
		});
	};

	const unsubscribeScrub = isScrubbing.subscribe((scrubbing) => {
		if (!scrubbing) flush();
	});

	return {
		schedule,
		flush,
		destroy() {
			unsubscribeScrub();
			if (rafId !== null) cancelAnimationFrame(rafId);
		}
	};
}
