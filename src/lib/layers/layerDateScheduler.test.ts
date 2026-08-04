import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest';
import { get, writable } from 'svelte/store';

vi.mock('$lib/stores/timeStore', () => ({
	isScrubbing: writable(false)
}));

vi.mock('./perfHooks', () => ({
	perfMark: vi.fn(),
	perfSetSnapshot: vi.fn()
}));

import { isScrubbing } from '$lib/stores/timeStore';
import { createLayerDateScheduler } from './layerDateScheduler';

describe('createLayerDateScheduler', () => {
	let rafCallbacks: FrameRequestCallback[];

	beforeEach(() => {
		rafCallbacks = [];
		vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => {
			rafCallbacks.push(cb);
			return rafCallbacks.length;
		});
		vi.stubGlobal('cancelAnimationFrame', () => {});
		isScrubbing.set(false);
	});

	afterEach(() => {
		vi.unstubAllGlobals();
	});

	function runFrames(count = 1): void {
		for (let i = 0; i < count; i++) {
			const queue = [...rafCallbacks];
			rafCallbacks = [];
			for (const cb of queue) {
				cb(performance.now());
			}
		}
	}

	async function flushMicrotasks(): Promise<void> {
		await Promise.resolve();
		await Promise.resolve();
	}

	it('coalesces multiple schedules to one refresh per frame', async () => {
		const applied: string[] = [];
		const scheduler = createLayerDateScheduler(async (date) => {
			applied.push(date);
		});

		scheduler.schedule('1860-01-01');
		scheduler.schedule('1861-01-01');
		scheduler.schedule('1862-01-01');

		runFrames(1);
		await flushMicrotasks();

		expect(applied).toEqual(['1862-01-01']);

		scheduler.destroy();
	});

	it('preempts stale in-flight work instead of serializing behind it', async () => {
		const applied: string[] = [];
		const aborted: string[] = [];
		let resolveFirst: (() => void) | undefined;
		const firstGate = new Promise<void>((resolve) => {
			resolveFirst = resolve;
		});

		const scheduler = createLayerDateScheduler(async (date, ctx) => {
			applied.push(date);
			ctx.signal.addEventListener('abort', () => aborted.push(date), { once: true });
			if (date === '1860-01-01') {
				await firstGate;
			}
		});

		isScrubbing.set(true);
		scheduler.schedule('1860-01-01');
		runFrames(1);
		await flushMicrotasks();
		expect(applied).toEqual(['1860-01-01']);

		scheduler.schedule('1865-01-01');
		runFrames(1);
		await flushMicrotasks();
		// New work starts immediately — does not wait for first gate
		expect(applied).toEqual(['1860-01-01', '1865-01-01']);
		expect(aborted).toContain('1860-01-01');

		resolveFirst?.();
		await flushMicrotasks();

		scheduler.destroy();
	});

	it('flushes pending date when scrubbing ends', async () => {
		const applied: string[] = [];
		const scheduler = createLayerDateScheduler(async (date) => {
			applied.push(date);
		});

		isScrubbing.set(true);
		scheduler.schedule('1914-01-01');
		runFrames(1);
		await flushMicrotasks();
		expect(applied).toEqual(['1914-01-01']);

		isScrubbing.set(false);
		scheduler.schedule('1919-01-01');
		runFrames(1);
		await flushMicrotasks();

		expect(applied).toEqual(['1914-01-01', '1919-01-01']);
		expect(get(isScrubbing)).toBe(false);

		scheduler.destroy();
	});

	it('recovers from rejected refreshes without getting stuck', async () => {
		const applied: string[] = [];
		const scheduler = createLayerDateScheduler(async (date) => {
			applied.push(date);
			if (date === '1860-01-01') {
				throw new Error('load failed');
			}
		});

		scheduler.schedule('1860-01-01');
		runFrames(1);
		await flushMicrotasks();

		scheduler.schedule('1865-01-01');
		runFrames(1);
		await flushMicrotasks();

		expect(applied).toEqual(['1860-01-01', '1865-01-01']);

		scheduler.destroy();
	});

	it('suppresses duplicate work when resolveKey matches', async () => {
		const applied: string[] = [];
		const scheduler = createLayerDateScheduler(
			async (date) => {
				applied.push(date);
			},
			{ resolveKey: (date) => date.slice(0, 4) }
		);

		scheduler.schedule('1860-06-01');
		runFrames(1);
		await flushMicrotasks();
		expect(applied).toEqual(['1860-06-01']);

		scheduler.schedule('1860-12-01');
		runFrames(1);
		await flushMicrotasks();
		// Same year key — skipped
		expect(applied).toEqual(['1860-06-01']);

		scheduler.schedule('1861-01-01');
		runFrames(1);
		await flushMicrotasks();
		expect(applied).toEqual(['1860-06-01', '1861-01-01']);

		scheduler.destroy();
	});

	it('retries when refresh returns false (deferred)', async () => {
		let calls = 0;
		const scheduler = createLayerDateScheduler(async () => {
			calls++;
			if (calls === 1) return false;
		});

		scheduler.schedule('1860-01-01');
		runFrames(1);
		await flushMicrotasks();
		expect(calls).toBe(1);

		runFrames(1);
		await flushMicrotasks();
		expect(calls).toBe(2);

		scheduler.destroy();
	});
});
