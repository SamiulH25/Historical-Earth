<script lang="ts">
	import { onDestroy, onMount } from 'svelte';
	import {
		activeDate,
		clearEraSelection,
		displayDate,
		isPlaying,
		isTimelineZoomed,
		playbackSpeed,
		selectedEra,
		SPEED_PRESETS,
		visibleRangeEnd,
		visibleRangeStart,
		timelinePosition,
		type PlaybackSpeed
	} from '$lib/stores/timeStore';
	import { createTimeEngine, type TimeEngine } from '$lib/time/timeEngine';
	import { getStepDays } from '$lib/time/granularity';
	import { formatEraRange, getTimelineTicks } from '$lib/time/eras';
	import { format, parseISO } from 'date-fns';

	let engine: TimeEngine;
	let sliderValue = $state(0);
	let isDragging = $state(false);
	let scrubRaf: number | null = null;
	let pendingSliderPosition: number | null = null;

	const tickYears = $derived(getTimelineTicks($visibleRangeStart, $visibleRangeEnd));
	const startYear = $derived(parseISO($visibleRangeStart).getFullYear());
	const endYear = $derived(parseISO($visibleRangeEnd).getFullYear());

	$effect(() => {
		if (!isDragging) {
			sliderValue = $timelinePosition;
		}
	});

	onMount(() => {
		engine = createTimeEngine({ activeDate, isPlaying, playbackSpeed });
		sliderValue = $timelinePosition;
	});

	onDestroy(() => {
		if (scrubRaf !== null) cancelAnimationFrame(scrubRaf);
		engine?.destroy();
	});

	function handleSliderInput(event: Event): void {
		const value = Number((event.currentTarget as HTMLInputElement).value);
		sliderValue = value;
		pendingSliderPosition = value;
		if (scrubRaf !== null) return;
		scrubRaf = requestAnimationFrame(() => {
			scrubRaf = null;
			if (pendingSliderPosition !== null) {
				engine.scrubToPosition(pendingSliderPosition);
			}
			pendingSliderPosition = null;
		});
	}

	function handlePointerDown(): void {
		isDragging = true;
		engine.beginScrub();
	}

	function handlePointerUp(): void {
		isDragging = false;
		engine.endScrub();
	}

	function cycleSpeed(): void {
		const current = $playbackSpeed;
		const idx = SPEED_PRESETS.indexOf(current as PlaybackSpeed);
		const next = SPEED_PRESETS[(idx + 1) % SPEED_PRESETS.length];
		engine.setSpeed(next);
	}

	function tickPosition(year: number): number {
		const rangeStart = parseISO($visibleRangeStart).getTime();
		const rangeEnd = parseISO($visibleRangeEnd).getTime();
		const span = rangeEnd - rangeStart;
		if (span <= 0) return 0;
		return ((parseISO(`${year}-01-01`).getTime() - rangeStart) / span) * 100;
	}

	const stepHint = $derived(`${getStepDays($activeDate)}-day steps in this period`);
</script>

<footer class="timeline" aria-label="Historical timeline controls">
	<div class="timeline__inner">
		{#if $isTimelineZoomed && $selectedEra}
			<div class="timeline__zoom-bar">
				<div class="timeline__zoom-info">
					<span class="timeline__zoom-label">Zoomed to</span>
					<span class="timeline__zoom-era">{$selectedEra.label}</span>
					<span class="timeline__zoom-range">
						{formatEraRange($selectedEra.start, $selectedEra.end)}
					</span>
				</div>
				<button
					type="button"
					class="timeline__zoom-out"
					onclick={clearEraSelection}
					aria-label="Zoom out to full timeline"
				>
					All history
				</button>
			</div>
		{/if}

		<div class="timeline__track-wrap">
			<div class="timeline__ticks" aria-hidden="true">
				{#each tickYears as year (year)}
					<span class="timeline__tick" style:left="{tickPosition(year)}%">
						<span class="timeline__tick-mark"></span>
						<span class="timeline__tick-label">{year}</span>
					</span>
				{/each}
			</div>

			<input
				type="range"
				class="timeline__slider"
				min="0"
				max="1"
				step="0.0001"
				value={sliderValue}
				style="--pos: {sliderValue}"
				oninput={handleSliderInput}
				onpointerdown={handlePointerDown}
				onpointerup={handlePointerUp}
				onpointercancel={handlePointerUp}
				aria-label="Scrub through history"
				aria-valuetext={format(parseISO($displayDate), 'MMMM d, yyyy')}
			/>
		</div>

		<div class="timeline__controls">
			<div class="timeline__range-labels" aria-hidden="true">
				<span>{startYear}</span>
				<span class="timeline__step-hint">{stepHint}</span>
				<span>{endYear}</span>
			</div>

			<div class="timeline__buttons">
				<button
					type="button"
					class="timeline__btn"
					onclick={() => engine.stepBackward()}
					aria-label="Step backward"
				>
					<svg viewBox="0 0 24 24" aria-hidden="true">
						<path d="M6 6h2v12H6V6zm3.5 6L18 18V6L9.5 12z" />
					</svg>
				</button>

				<button
					type="button"
					class="timeline__btn timeline__btn--play"
					class:timeline__btn--active={$isPlaying}
					onclick={() => engine.togglePlay()}
					aria-label={$isPlaying ? 'Pause playback' : 'Play timeline'}
				>
					{#if $isPlaying}
						<svg viewBox="0 0 24 24" aria-hidden="true">
							<path d="M6 5h4v14H6V5zm8 0h4v14h-4V5z" />
						</svg>
					{:else}
						<svg viewBox="0 0 24 24" aria-hidden="true">
							<path d="M8 5v14l11-7L8 5z" />
						</svg>
					{/if}
				</button>

				<button
					type="button"
					class="timeline__btn"
					onclick={() => engine.stepForward()}
					aria-label="Step forward"
				>
					<svg viewBox="0 0 24 24" aria-hidden="true">
						<path d="M16 6h2v12h-2V6zM6 18l8.5-6L6 6v12z" />
					</svg>
				</button>

				<button
					type="button"
					class="timeline__speed"
					onclick={cycleSpeed}
					aria-label="Playback speed"
				>
					{$playbackSpeed}×
				</button>
			</div>
		</div>
	</div>
</footer>

<style>
	.timeline {
		position: absolute;
		bottom: 0;
		left: 0;
		right: 0;
		z-index: 20;
		padding: 1rem 1.25rem max(1rem, env(safe-area-inset-bottom));
		background: linear-gradient(
			to top,
			rgba(6, 10, 18, 0.96) 0%,
			rgba(6, 10, 18, 0.82) 55%,
			transparent 100%
		);
		pointer-events: auto;
	}

	.timeline__inner {
		max-width: 56rem;
		margin: 0 auto;
	}

	.timeline__zoom-bar {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 0.75rem;
		margin-bottom: 0.65rem;
		padding: 0.45rem 0.65rem;
		border: 1px solid rgba(106, 168, 240, 0.25);
		border-radius: 0.55rem;
		background: rgba(12, 22, 40, 0.75);
	}

	.timeline__zoom-info {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: 0.35rem 0.5rem;
		min-width: 0;
	}

	.timeline__zoom-label {
		font-size: 0.58rem;
		font-weight: 600;
		letter-spacing: 0.1em;
		text-transform: uppercase;
		color: rgba(130, 155, 190, 0.65);
	}

	.timeline__zoom-era {
		font-size: 0.78rem;
		font-weight: 600;
		color: #f0c674;
	}

	.timeline__zoom-range {
		font-size: 0.68rem;
		font-variant-numeric: tabular-nums;
		color: rgba(140, 165, 200, 0.7);
	}

	.timeline__zoom-out {
		flex-shrink: 0;
		padding: 0.3rem 0.65rem;
		border: 1px solid rgba(100, 140, 200, 0.3);
		border-radius: 999px;
		background: rgba(10, 18, 32, 0.85);
		color: #9ec4f0;
		font-size: 0.68rem;
		font-weight: 600;
		letter-spacing: 0.04em;
		cursor: pointer;
		transition:
			background 0.15s ease,
			border-color 0.15s ease;
	}

	.timeline__zoom-out:hover {
		background: rgba(18, 30, 52, 0.95);
		border-color: rgba(120, 170, 230, 0.5);
	}

	.timeline__track-wrap {
		position: relative;
		padding-top: 1.75rem;
	}

	.timeline__ticks {
		position: absolute;
		inset: 0 0 auto;
		height: 1.5rem;
		pointer-events: none;
	}

	.timeline__tick {
		position: absolute;
		bottom: 0;
		transform: translateX(-50%);
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 0.2rem;
	}

	.timeline__tick-mark {
		width: 1px;
		height: 0.5rem;
		background: rgba(120, 150, 190, 0.45);
	}

	.timeline__tick-label {
		font-size: 0.6rem;
		font-variant-numeric: tabular-nums;
		color: rgba(140, 165, 200, 0.65);
		letter-spacing: 0.04em;
	}

	.timeline__slider {
		-webkit-appearance: none;
		appearance: none;
		width: 100%;
		height: 0.35rem;
		border-radius: 999px;
		background: linear-gradient(
			90deg,
			rgba(40, 70, 120, 0.5),
			rgba(80, 140, 220, 0.65) calc(var(--pos, 0) * 100%),
			rgba(30, 45, 70, 0.55) calc(var(--pos, 0) * 100%)
		);
		outline: none;
		cursor: pointer;
		touch-action: none;
	}

	.timeline__slider::-webkit-slider-thumb {
		-webkit-appearance: none;
		appearance: none;
		width: 1.25rem;
		height: 1.25rem;
		border-radius: 50%;
		background: radial-gradient(circle at 35% 35%, #e8f2ff, #6aa8f0);
		border: 2px solid rgba(180, 215, 255, 0.9);
		box-shadow:
			0 0 16px rgba(90, 160, 255, 0.65),
			0 2px 8px rgba(0, 0, 0, 0.4);
		cursor: grab;
		transition: transform 0.15s ease;
	}

	.timeline__slider:active::-webkit-slider-thumb {
		cursor: grabbing;
		transform: scale(1.12);
	}

	.timeline__slider::-moz-range-thumb {
		width: 1.25rem;
		height: 1.25rem;
		border-radius: 50%;
		background: radial-gradient(circle at 35% 35%, #e8f2ff, #6aa8f0);
		border: 2px solid rgba(180, 215, 255, 0.9);
		box-shadow: 0 0 16px rgba(90, 160, 255, 0.65);
		cursor: grab;
	}

	.timeline__controls {
		display: flex;
		flex-direction: column;
		gap: 0.65rem;
		margin-top: 0.85rem;
	}

	.timeline__range-labels {
		display: flex;
		justify-content: space-between;
		align-items: center;
		font-size: 0.7rem;
		color: rgba(130, 155, 190, 0.7);
		font-variant-numeric: tabular-nums;
	}

	.timeline__step-hint {
		font-size: 0.62rem;
		letter-spacing: 0.06em;
		text-transform: uppercase;
		color: rgba(110, 145, 195, 0.55);
	}

	.timeline__buttons {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 0.65rem;
	}

	.timeline__btn {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 2.75rem;
		height: 2.75rem;
		padding: 0;
		border: 1px solid rgba(100, 140, 200, 0.25);
		border-radius: 50%;
		background: rgba(15, 22, 38, 0.85);
		color: #c8daf0;
		cursor: pointer;
		transition:
			background 0.15s ease,
			border-color 0.15s ease,
			transform 0.1s ease;
	}

	.timeline__btn svg {
		width: 1.15rem;
		height: 1.15rem;
		fill: currentColor;
	}

	.timeline__btn:hover {
		background: rgba(25, 38, 60, 0.95);
		border-color: rgba(120, 170, 230, 0.45);
	}

	.timeline__btn:active {
		transform: scale(0.94);
	}

	.timeline__btn--play {
		width: 3.25rem;
		height: 3.25rem;
		border-color: rgba(100, 170, 255, 0.4);
		background: rgba(20, 40, 70, 0.9);
		box-shadow: 0 0 20px rgba(60, 130, 220, 0.2);
	}

	.timeline__btn--play.timeline__btn--active {
		border-color: rgba(120, 200, 255, 0.65);
		box-shadow:
			0 0 28px rgba(80, 160, 255, 0.45),
			0 0 8px rgba(80, 160, 255, 0.3);
		animation: pulse-glow 2s ease-in-out infinite;
	}

	.timeline__speed {
		min-width: 3rem;
		height: 2.25rem;
		padding: 0 0.75rem;
		margin-left: 0.35rem;
		border: 1px solid rgba(100, 140, 200, 0.3);
		border-radius: 999px;
		background: rgba(12, 20, 36, 0.9);
		color: #9ec4f0;
		font-size: 0.8rem;
		font-weight: 600;
		font-variant-numeric: tabular-nums;
		cursor: pointer;
		transition:
			background 0.15s ease,
			border-color 0.15s ease;
	}

	.timeline__speed:hover {
		background: rgba(22, 35, 58, 0.95);
		border-color: rgba(120, 170, 230, 0.5);
	}

	@keyframes pulse-glow {
		0%,
		100% {
			box-shadow: 0 0 20px rgba(80, 160, 255, 0.35);
		}
		50% {
			box-shadow: 0 0 32px rgba(100, 180, 255, 0.55);
		}
	}

	@media (max-width: 480px) {
		.timeline {
			padding-inline: 0.75rem;
		}

		.timeline__btn {
			width: 2.5rem;
			height: 2.5rem;
		}

		.timeline__btn--play {
			width: 3rem;
			height: 3rem;
		}

		.timeline__step-hint,
		.timeline__zoom-range {
			display: none;
		}
	}
</style>
