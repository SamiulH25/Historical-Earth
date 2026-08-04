import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { get, writable } from 'svelte/store';
import { createTimeEngine, BASE_STEP_INTERVAL_MS } from './timeEngine';
import { stepBackward, stepForward } from './granularity';
import { TIME_RANGE_END, TIME_RANGE_START } from '$lib/stores/timeStore';

describe('timeEngine', () => {
	let activeDate = writable(TIME_RANGE_START);
	let isPlaying = writable(false);
	let playbackSpeed = writable(1);
	let engine: ReturnType<typeof createTimeEngine>;

	let now = 0;

	beforeEach(() => {
		vi.useFakeTimers();
		now = 0;
		vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => {
			return setTimeout(() => {
				now += BASE_STEP_INTERVAL_MS;
				cb(now);
			}, 0) as unknown as number;
		});
		vi.stubGlobal('cancelAnimationFrame', (id: number) => {
			clearTimeout(id);
		});
		activeDate = writable(TIME_RANGE_START);
		isPlaying = writable(false);
		playbackSpeed = writable(1);
		engine = createTimeEngine({ activeDate, isPlaying, playbackSpeed });
	});

	afterEach(() => {
		engine.destroy();
		vi.unstubAllGlobals();
		vi.useRealTimers();
	});

	function flushFrames(count = 1): void {
		for (let i = 0; i < count; i++) {
			vi.runOnlyPendingTimers();
		}
	}

	it('steps forward on manual step', () => {
		engine.stepForward();
		expect(get(activeDate)).toBe(stepForward(TIME_RANGE_START));
		expect(get(isPlaying)).toBe(false);
	});

	it('steps backward on manual step', () => {
		activeDate.set('2001-01-01');
		engine.stepBackward();
		expect(get(activeDate)).toBe(stepBackward('2001-01-01'));
	});

	it('scrubs to arbitrary dates', () => {
		engine.scrubTo('2010-06-15');
		expect(get(activeDate)).toBe('2010-06-15');
	});

	it('scrubs via normalized position', () => {
		engine.scrubToPosition(0);
		expect(get(activeDate)).toBe(TIME_RANGE_START);
		engine.scrubToPosition(1);
		expect(get(activeDate)).toBe(TIME_RANGE_END);
	});

	it('pauses when scrubbing begins', () => {
		engine.play();
		expect(get(isPlaying)).toBe(true);
		engine.beginScrub();
		expect(get(isPlaying)).toBe(false);
	});

	it('advances date during playback after interval', () => {
		engine.play();
		expect(get(isPlaying)).toBe(true);

		flushFrames(2);

		expect(get(activeDate)).toBe(stepForward(TIME_RANGE_START));
	});

	it('respects playback speed multiplier', () => {
		activeDate.set('2014-01-01');
		engine.setSpeed(2);
		engine.play();
		flushFrames(2);
		expect(get(activeDate)).toBe('2016-01-01');

		engine.pause();
		activeDate.set('2014-01-01');
		engine.setSpeed(1);
		engine.play();
		flushFrames(2);
		expect(get(activeDate)).toBe('2015-01-01');
	});

	it('pauses at range end', () => {
		activeDate.set(stepBackward(TIME_RANGE_END));
		engine.play();
		flushFrames(3);
		expect(get(isPlaying)).toBe(false);
		expect(get(activeDate)).toBe(TIME_RANGE_END);
	});

	it('togglePlay starts and stops', () => {
		engine.togglePlay();
		expect(get(isPlaying)).toBe(true);
		engine.togglePlay();
		expect(get(isPlaying)).toBe(false);
	});

	it('focused range clamps scrub to the war window', () => {
		engine.setFocusedRange({ start: '1861-04-12', end: '1865-05-26' });
		engine.scrubTo('1900-01-01');
		expect(get(activeDate)).toBe('1865-05-26');
		engine.scrubTo('1800-01-01');
		expect(get(activeDate)).toBe('1861-04-12');
	});

	it('focused range bounds playback and stops at the war end', () => {
		engine.setFocusedRange({ start: '1861-04-12', end: '1865-05-26' });
		engine.scrubTo('1865-05-19');
		engine.play();
		flushFrames(3);
		expect(get(isPlaying)).toBe(false);
		expect(get(activeDate)).toBe('1865-05-26');
	});

	it('focused range wraps playback to the war start when at the end', () => {
		engine.setFocusedRange({ start: '1861-04-12', end: '1865-05-26' });
		engine.scrubTo('1865-05-26');
		engine.play();
		flushFrames(1);
		expect(get(isPlaying)).toBe(true);
		expect(get(activeDate)).toBe('1861-04-12');
	});

	it('clearing the focused range restores full-range bounds', () => {
		engine.setFocusedRange({ start: '1861-04-12', end: '1865-05-26' });
		engine.scrubTo('1861-04-12');
		engine.setFocusedRange(null);
		engine.scrubTo('1900-01-01');
		expect(get(activeDate)).toBe('1900-01-01');
	});

	it('destroy stops playback loop', () => {
		engine.play();
		engine.destroy();
		expect(get(isPlaying)).toBe(false);
	});
});
