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
	import { activeWar, exitWarMode } from '$lib/stores/warStore';
	import { queryEntitiesForDate } from '$lib/data/store';
	import { loadWarTheaterArtifact } from '$lib/war/theaterLoader';
	import type { WarTheaterArtifact } from '$lib/war/model';
	import {
		getWarTimelineTicks,
		resolveWarStepDays,
		sampleWarQueryDates,
		snapToWarStep,
		warDateFromPosition,
		warPositionFromDate
	} from '$lib/war/warUtils';
	import type { MapEntity } from '$lib/layers/types';
	import type { WarTimelineTick } from '$lib/war/warUtils';

	let engine = $state<TimeEngine | null>(null);
	let sliderValue = $state(0);
	let isDragging = $state(false);
	let scrubRaf: number | null = null;
	let pendingSliderPosition: number | null = null;

	const war = $derived($activeWar);
	let warArtifact = $state<WarTheaterArtifact | null>(null);

	$effect(() => {
		const currentWar = war;
		if (!currentWar) {
			warArtifact = null;
			return;
		}

		let cancelled = false;
		loadWarTheaterArtifact(currentWar.id)
			.then((loaded) => {
				if (!cancelled) warArtifact = loaded;
			})
			.catch(() => {
				if (!cancelled) warArtifact = null;
			});

		return () => {
			cancelled = true;
		};
	});

	const warStepDays = $derived(war ? resolveWarStepDays(war, warArtifact) : 7);

	const tickYears = $derived(getTimelineTicks($visibleRangeStart, $visibleRangeEnd));
	const startYear = $derived(parseISO($visibleRangeStart).getFullYear());
	const endYear = $derived(parseISO($visibleRangeEnd).getFullYear());

	const warStartLabel = $derived(
		war?.validFrom ? format(parseISO(war.validFrom), 'yyyy') : ''
	);
	const warEndLabel = $derived(war?.validTo ? format(parseISO(war.validTo), 'yyyy') : '');

	const warBattles = $derived.by((): MapEntity[] => {
		if (!war) return [];
		const seen = new Set<string>();
		const battles: MapEntity[] = [];
		for (const date of sampleWarQueryDates(war, warArtifact)) {
			for (const entity of queryEntitiesForDate(date)) {
				if (entity.type !== 'battle' || entity.card.warId !== war.id) continue;
				if (seen.has(entity.id)) continue;
				seen.add(entity.id);
				battles.push(entity);
			}
		}
		return battles;
	});

	const warTicks = $derived.by((): WarTimelineTick[] => {
		if (!war) return [];
		return getWarTimelineTicks(war, warBattles, warArtifact);
	});

	function effectiveSliderPosition(): number {
		if (war) {
			return warPositionFromDate(snapToWarStep($activeDate, war, warStepDays), war);
		}
		return $timelinePosition;
	}

	$effect(() => {
		if (!isDragging) {
			sliderValue = effectiveSliderPosition();
		}
	});

	$effect(() => {
		if (!engine) return;
		if (war) {
			engine.setFocusedRange({
				start: war.validFrom ?? '1600-01-01',
				end: war.validTo ?? war.validFrom ?? '1600-01-01'
			});
		} else {
			engine.setFocusedRange(null);
		}
	});

	onMount(() => {
		engine = createTimeEngine({ activeDate, isPlaying, playbackSpeed });
		sliderValue = effectiveSliderPosition();
	});

	onDestroy(() => {
		if (scrubRaf !== null) cancelAnimationFrame(scrubRaf);
		engine?.setFocusedRange(null);
		engine?.destroy();
		engine = null;
	});

	function applyPendingScrub(): void {
		if (pendingSliderPosition === null || !engine) return;
		const position = pendingSliderPosition;
		if (war) {
			const rawDate = warDateFromPosition(position, war);
			engine.scrubTo(snapToWarStep(rawDate, war, warStepDays));
		} else {
			engine.scrubToPosition(position);
		}
	}

	function pumpScrub(): void {
		if (scrubRaf !== null) return;
		scrubRaf = requestAnimationFrame(() => {
			scrubRaf = null;
			applyPendingScrub();
			if (isDragging) pumpScrub();
		});
	}

	function handleSliderInput(event: Event): void {
		const value = Number((event.currentTarget as HTMLInputElement).value);
		sliderValue = value;
		pendingSliderPosition = value;
		pumpScrub();
	}

	function handlePointerDown(event: PointerEvent): void {
		isDragging = true;
		// War mode keeps full border/label/flag applies on each step so leaders and
		// flags stay in sync; global timeline still uses the fast scrub path.
		if (!war) engine?.beginScrub();
		(event.currentTarget as HTMLInputElement).setPointerCapture(event.pointerId);
	}

	function handlePointerUp(event: PointerEvent): void {
		(event.currentTarget as HTMLInputElement).releasePointerCapture(event.pointerId);
		applyPendingScrub();
		isDragging = false;
		if (!war) engine?.endScrub();
		pendingSliderPosition = null;
	}

	function cycleSpeed(): void {
		const current = $playbackSpeed;
		const idx = SPEED_PRESETS.indexOf(current as PlaybackSpeed);
		const next = SPEED_PRESETS[(idx + 1) % SPEED_PRESETS.length];
		engine?.setSpeed(next);
	}

	function tickPosition(year: number): number {
		const rangeStart = parseISO($visibleRangeStart).getTime();
		const rangeEnd = parseISO($visibleRangeEnd).getTime();
		const span = rangeEnd - rangeStart;
		if (span <= 0) return 0;
		return ((parseISO(`${year}-01-01`).getTime() - rangeStart) / span) * 100;
	}

	function warTickPosition(date: string): number {
		if (!war) return 0;
		return warPositionFromDate(date, war) * 100;
	}

	const stepHint = $derived(
		war
			? `${warStepDays}-day steps · ${war.name}`
			: `${getStepDays($activeDate)}-day steps in this period`
	);

	const displayLabel = $derived(
		war
			? format(parseISO($displayDate), 'MMMM yyyy')
			: format(parseISO($displayDate), 'MMMM d, yyyy')
	);
</script>

<footer class="timeline" class:timeline--war={!!war} aria-label="Historical timeline controls">
	<div class="timeline__inner">
		{#if $isTimelineZoomed && $selectedEra && !war}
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

		{#if war}
			<div class="timeline__war-bar">
				<div class="timeline__war-label" aria-hidden="true">
					<span class="timeline__war-name">{war.name}</span>
					<span class="timeline__war-date">{displayLabel}</span>
				</div>
				<button
					type="button"
					class="timeline__exit-war"
					onclick={() => exitWarMode()}
					aria-label="Exit war mode"
				>
					Exit war
				</button>
			</div>
		{/if}

		<div class="timeline__track-wrap">
			<div class="timeline__ticks" aria-hidden="true">
				{#if war}
					{#each warTicks as tick (tick.date + tick.kind + tick.label)}
						<span
							class="timeline__tick"
							class:timeline__tick--phase={tick.kind === 'phase'}
							class:timeline__tick--battle={tick.kind === 'battle'}
							style:left="{warTickPosition(tick.date)}%"
							title={tick.label}
						>
							<span class="timeline__tick-mark"></span>
							{#if tick.kind === 'battle'}
								<span class="timeline__tick-diamond" aria-hidden="true"></span>
							{/if}
						</span>
					{/each}
				{:else}
					{#each tickYears as year (year)}
						<span class="timeline__tick" style:left="{tickPosition(year)}%">
							<span class="timeline__tick-mark"></span>
							<span class="timeline__tick-label">{year}</span>
						</span>
					{/each}
				{/if}
			</div>

			<input
				type="range"
				class="timeline__slider"
				min="0"
				max="1"
				step={war ? String(1 / Math.max(1, Math.ceil(
					((parseISO(war.validTo ?? war.validFrom ?? '1600-01-01').getTime() -
						parseISO(war.validFrom ?? '1600-01-01').getTime()) /
						86400000) /
						warStepDays
				))) : '0.0001'}
				value={sliderValue}
				style="--pos: {sliderValue}"
				oninput={handleSliderInput}
				onpointerdown={handlePointerDown}
				onpointerup={handlePointerUp}
				onpointercancel={handlePointerUp}
				aria-label={war ? `Scrub through ${war.name}` : 'Scrub through history'}
				aria-valuetext={displayLabel}
			/>
		</div>

		<div class="timeline__controls">
			<div class="timeline__range-labels" aria-hidden="true">
				{#if war}
					<span>{warStartLabel}</span>
					<span class="timeline__step-hint">{stepHint}</span>
					<span>{warEndLabel}</span>
				{:else}
					<span>{startYear}</span>
					<span class="timeline__step-hint">{stepHint}</span>
					<span>{endYear}</span>
				{/if}
			</div>

			<div class="timeline__buttons">
				<button
					type="button"
					class="timeline__btn"
					onclick={() => engine?.stepBackward()}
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
					onclick={() => engine?.togglePlay()}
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
					onclick={() => engine?.stepForward()}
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

	.timeline--war {
		background: linear-gradient(
			to top,
			rgba(14, 10, 12, 0.96) 0%,
			rgba(12, 10, 14, 0.82) 55%,
			transparent 100%
		);
	}

	.timeline__inner {
		max-width: 56rem;
		margin: 0 auto;
	}

	.timeline__war-bar {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 0.75rem;
		margin-bottom: 0.45rem;
		padding: 0 0.15rem;
	}

	.timeline__war-label {
		display: flex;
		align-items: baseline;
		justify-content: space-between;
		gap: 0.75rem;
		flex: 1;
		min-width: 0;
	}

	.timeline__exit-war {
		flex-shrink: 0;
		padding: 0.28rem 0.65rem;
		border: 1px solid rgba(197, 160, 89, 0.35);
		border-radius: 999px;
		background: rgba(40, 28, 22, 0.8);
		color: rgba(232, 210, 170, 0.95);
		font-size: 0.64rem;
		font-weight: 600;
		letter-spacing: 0.04em;
		cursor: pointer;
		transition:
			background 0.15s ease,
			border-color 0.15s ease;
	}

	.timeline__exit-war:hover {
		background: rgba(55, 38, 28, 0.95);
		border-color: rgba(220, 190, 140, 0.5);
	}

	.timeline__war-name {
		font-size: 0.68rem;
		font-weight: 700;
		letter-spacing: 0.04em;
		color: rgba(197, 160, 89, 0.9);
	}

	.timeline__war-date {
		font-size: 0.82rem;
		font-weight: 600;
		font-variant-numeric: tabular-nums;
		color: #f0e8dc;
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

	.timeline__tick--phase .timeline__tick-mark {
		height: 0.75rem;
		background: rgba(197, 160, 89, 0.55);
	}

	.timeline__tick--battle .timeline__tick-mark {
		height: 0.35rem;
		background: rgba(180, 150, 100, 0.4);
	}

	.timeline__tick-diamond {
		width: 5px;
		height: 5px;
		background: rgba(197, 160, 89, 0.85);
		transform: rotate(45deg);
		margin-top: -2px;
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

	.timeline--war .timeline__slider {
		background: linear-gradient(
			90deg,
			rgba(80, 40, 35, 0.5),
			rgba(197, 160, 89, 0.65) calc(var(--pos, 0) * 100%),
			rgba(40, 25, 30, 0.55) calc(var(--pos, 0) * 100%)
		);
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

	.timeline--war .timeline__slider::-webkit-slider-thumb {
		background: radial-gradient(circle at 35% 35%, #fff0e0, #c5a059);
		border-color: rgba(220, 190, 140, 0.9);
		box-shadow:
			0 0 16px rgba(197, 160, 89, 0.55),
			0 2px 8px rgba(0, 0, 0, 0.4);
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

	.timeline--war .timeline__slider::-moz-range-thumb {
		background: radial-gradient(circle at 35% 35%, #fff0e0, #c5a059);
		border-color: rgba(220, 190, 140, 0.9);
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

	.timeline--war .timeline__range-labels {
		color: rgba(180, 150, 120, 0.75);
	}

	.timeline__step-hint {
		font-size: 0.62rem;
		letter-spacing: 0.06em;
		text-transform: uppercase;
		color: rgba(110, 145, 195, 0.55);
	}

	.timeline--war .timeline__step-hint {
		color: rgba(197, 160, 89, 0.55);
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

	.timeline--war .timeline__btn--play {
		border-color: rgba(197, 160, 89, 0.45);
		background: rgba(50, 30, 25, 0.9);
		box-shadow: 0 0 20px rgba(197, 160, 89, 0.15);
	}

	.timeline__btn--play.timeline__btn--active {
		border-color: rgba(120, 200, 255, 0.65);
		box-shadow:
			0 0 28px rgba(80, 160, 255, 0.45),
			0 0 8px rgba(80, 160, 255, 0.3);
		animation: pulse-glow 2s ease-in-out infinite;
	}

	.timeline--war .timeline__btn--play.timeline__btn--active {
		border-color: rgba(220, 190, 140, 0.65);
		box-shadow:
			0 0 28px rgba(197, 160, 89, 0.4),
			0 0 8px rgba(197, 160, 89, 0.25);
		animation: pulse-glow-war 2s ease-in-out infinite;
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

	@keyframes pulse-glow-war {
		0%,
		100% {
			box-shadow: 0 0 20px rgba(197, 160, 89, 0.3);
		}
		50% {
			box-shadow: 0 0 32px rgba(197, 160, 89, 0.5);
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
