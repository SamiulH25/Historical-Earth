import type { Writable } from 'svelte/store';
import { get } from 'svelte/store';
import { clampDate, stepBackward, stepForward } from './granularity';
import {
	clampDateToVisible,
	dateFromPosition,
	getVisibleRange,
	isScrubbing
} from '$lib/stores/timeStore';

/** Real-time milliseconds between granularity steps at 1× speed. */
export const BASE_STEP_INTERVAL_MS = 1000;

export interface TimeEngineStores {
	activeDate: Writable<string>;
	isPlaying: Writable<boolean>;
	playbackSpeed: Writable<number>;
}

export interface TimeEngine {
	play(): void;
	pause(): void;
	togglePlay(): void;
	stepForward(): void;
	stepBackward(): void;
	/** Smooth scrub — sets any in-range calendar day. */
	scrubTo(date: string): void;
	/** Scrub via normalized timeline position [0, 1]. */
	scrubToPosition(position: number): void;
	beginScrub(): void;
	endScrub(): void;
	setSpeed(speed: number): void;
	/** Restrict play/step/scrub bounds to a war window (null = full visible range). */
	setFocusedRange(range: { start: string; end: string } | null): void;
	destroy(): void;
}

export function createTimeEngine(stores: TimeEngineStores): TimeEngine {
	const { activeDate, isPlaying, playbackSpeed } = stores;

	let rafId: number | null = null;
	let lastFrameMs = 0;
	let accumulatedMs = 0;
	let scrubbing = false;
	let focusedRange: { start: string; end: string } | null = null;

	function effectiveRange(): { start: string; end: string } {
		return focusedRange ?? getVisibleRange();
	}

	function syncDate(date: string): void {
		const { start, end } = effectiveRange();
		const clamped = clampDateToVisible(clampDate(date));
		const withinFocus = clamped >= start && clamped <= end;
		const next = withinFocus ? clamped : clamped < start ? start : end;
		if (get(activeDate) === next) return;
		activeDate.set(next);
	}

	function advanceOneStep(): boolean {
		const current = get(activeDate);
		const next = stepForward(current);
		const { end } = effectiveRange();
		if (next === current || next > end) {
			pause();
			if (next > end && current < end) syncDate(end);
			return false;
		}
		syncDate(next);
		return true;
	}

	function play(): void {
		const { end, start } = effectiveRange();
		if (get(activeDate) >= end) {
			syncDate(start);
		}
		isPlaying.set(true);
		lastFrameMs = 0;
		accumulatedMs = 0;
		scheduleFrame();
	}

	function pause(): void {
		isPlaying.set(false);
		if (rafId !== null) {
			cancelAnimationFrame(rafId);
			rafId = null;
		}
		lastFrameMs = 0;
		accumulatedMs = 0;
	}

	function togglePlay(): void {
		if (get(isPlaying)) pause();
		else play();
	}

	function stepForwardOnce(): void {
		pause();
		advanceOneStep();
	}

	function stepBackwardOnce(): void {
		pause();
		syncDate(stepBackward(get(activeDate)));
	}

	function scrubTo(date: string): void {
		if (!scrubbing) pause();
		syncDate(date);
	}

	function scrubToPosition(position: number): void {
		scrubTo(dateFromPosition(position));
	}

	function beginScrub(): void {
		scrubbing = true;
		isScrubbing.set(true);
		pause();
	}

	function endScrub(): void {
		scrubbing = false;
		isScrubbing.set(false);
	}

	function setSpeed(speed: number): void {
		playbackSpeed.set(speed);
	}

	function setFocusedRange(range: { start: string; end: string } | null): void {
		focusedRange = range;
		if (range) {
			const current = get(activeDate);
			if (current < range.start || current > range.end) {
				syncDate(range.start);
			}
		}
	}

	function tick(now: number): void {
		if (!get(isPlaying)) return;

		if (lastFrameMs === 0) {
			lastFrameMs = now;
			scheduleFrame();
			return;
		}

		const delta = now - lastFrameMs;
		lastFrameMs = now;
		const speed = get(playbackSpeed);
		accumulatedMs += delta * speed;

		while (accumulatedMs >= BASE_STEP_INTERVAL_MS) {
			accumulatedMs -= BASE_STEP_INTERVAL_MS;
			if (!advanceOneStep()) return;
		}

		scheduleFrame();
	}

	function scheduleFrame(): void {
		if (rafId !== null) cancelAnimationFrame(rafId);
		rafId = requestAnimationFrame(tick);
	}

	function destroy(): void {
		pause();
	}

	return {
		play,
		pause,
		togglePlay,
		stepForward: stepForwardOnce,
		stepBackward: stepBackwardOnce,
		scrubTo,
		scrubToPosition,
		beginScrub,
		endScrub,
		setSpeed,
		setFocusedRange,
		destroy
	};
}
