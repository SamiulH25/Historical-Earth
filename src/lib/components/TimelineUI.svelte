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
		// pointercancel or a browser-initiated release can drop the capture first;
		// releasing unconditionally throws NotFoundError and wedges the drag state.
		const target = event.currentTarget as HTMLInputElement;
		if (target.hasPointerCapture(event.pointerId)) {
			target.releasePointerCapture(event.pointerId);
		}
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
		padding: 1.1rem 1.25rem max(1.1rem, env(safe-area-inset-bottom));
		background: linear-gradient(
			to top,
			rgba(4, 6, 11, 0.94) 0%,
			rgba(4, 6, 11, 0.76) 55%,
			transparent 100%
		);
		pointer-events: auto;
	}

	.timeline--war {
		background: linear-gradient(
			to top,
			rgba(12, 9, 7, 0.94) 0%,
			rgba(11, 8, 8, 0.76) 55%,
			transparent 100%
		);
	}

	.timeline__inner {
		max-width: 56rem;
		margin: 0 auto;
	}

	/* War context bar */

	.timeline__war-bar {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 0.75rem;
		margin-bottom: 0.5rem;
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

	.timeline__war-name {
		font-size: 0.64rem;
		font-weight: 700;
		letter-spacing: 0.1em;
		text-transform: uppercase;
		color: var(--brass);
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
	}

	.timeline__war-date {
		font-size: 0.82rem;
		font-weight: 600;
		font-variant-numeric: tabular-nums;
		color: var(--text-hi);
	}

	.timeline__exit-war {
		flex-shrink: 0;
		padding: 0.3rem 0.7rem;
		border: 1px solid var(--brass-dim);
		border-radius: 999px;
		background: rgba(201, 163, 92, 0.08);
		color: var(--brass-bright);
		font-size: 0.64rem;
		font-weight: 600;
		letter-spacing: 0.05em;
		cursor: pointer;
		transition:
			background 0.15s ease,
			border-color 0.15s ease;
	}

	.timeline__exit-war:hover {
		background: rgba(201, 163, 92, 0.16);
		border-color: var(--brass);
	}

	/* Era zoom bar */

	.timeline__zoom-bar {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 0.75rem;
		margin-bottom: 0.7rem;
		padding: 0.5rem 0.75rem;
		border: 1px solid var(--line);
		border-radius: var(--radius-s);
		background: rgba(255, 255, 255, 0.03);
	}

	.timeline__zoom-info {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: 0.35rem 0.55rem;
		min-width: 0;
	}

	.timeline__zoom-label {
		font-size: 0.58rem;
		font-weight: 600;
		letter-spacing: 0.14em;
		text-transform: uppercase;
		color: var(--text-dim);
	}

	.timeline__zoom-era {
		font-size: 0.78rem;
		font-weight: 600;
		color: var(--brass-bright);
	}

	.timeline__zoom-range {
		font-size: 0.68rem;
		font-variant-numeric: tabular-nums;
		color: var(--text-dim);
	}

	.timeline__zoom-out {
		flex-shrink: 0;
		padding: 0.3rem 0.7rem;
		border: 1px solid var(--line-strong);
		border-radius: 999px;
		background: transparent;
		color: var(--text-mid);
		font-size: 0.66rem;
		font-weight: 600;
		letter-spacing: 0.05em;
		cursor: pointer;
		transition:
			color 0.15s ease,
			border-color 0.15s ease,
			background 0.15s ease;
	}

	.timeline__zoom-out:hover {
		color: var(--text-hi);
		border-color: rgba(255, 255, 255, 0.28);
		background: rgba(255, 255, 255, 0.04);
	}

	/* Track and ticks */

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
		background: rgba(255, 255, 255, 0.22);
	}

	.timeline__tick--phase .timeline__tick-mark {
		height: 0.75rem;
		background: var(--brass-dim);
	}

	.timeline__tick--battle .timeline__tick-mark {
		height: 0.35rem;
		background: rgba(201, 163, 92, 0.4);
	}

	.timeline__tick-diamond {
		width: 5px;
		height: 5px;
		background: var(--brass);
		transform: rotate(45deg);
		margin-top: -2px;
	}

	.timeline__tick-label {
		font-size: 0.58rem;
		font-variant-numeric: tabular-nums;
		color: var(--text-dim);
		letter-spacing: 0.06em;
	}

	/* Scrubber */

	.timeline__slider {
		-webkit-appearance: none;
		appearance: none;
		width: 100%;
		height: 0.3rem;
		border-radius: 999px;
		background: linear-gradient(
			90deg,
			rgba(201, 163, 92, 0.2),
			var(--brass) calc(var(--pos, 0) * 100%),
			rgba(255, 255, 255, 0.08) calc(var(--pos, 0) * 100%)
		);
		outline: none;
		cursor: pointer;
		touch-action: none;
	}

	.timeline__slider:focus-visible {
		outline: 2px solid var(--brass-dim);
		outline-offset: 4px;
	}

	.timeline__slider::-webkit-slider-thumb {
		-webkit-appearance: none;
		appearance: none;
		width: 1rem;
		height: 1rem;
		border-radius: 50%;
		background: var(--ink-900);
		border: 2px solid var(--brass-bright);
		box-shadow: 0 1px 6px rgba(0, 0, 0, 0.55);
		cursor: grab;
		transition: transform 0.12s ease;
	}

	.timeline__slider::-webkit-slider-thumb:hover,
	.timeline__slider:active::-webkit-slider-thumb {
		cursor: grabbing;
		transform: scale(1.15);
	}

	.timeline__slider::-moz-range-thumb {
		width: 1rem;
		height: 1rem;
		border-radius: 50%;
		background: var(--ink-900);
		border: 2px solid var(--brass-bright);
		box-shadow: 0 1px 6px rgba(0, 0, 0, 0.55);
		cursor: grab;
	}

	.timeline__slider::-moz-range-thumb:hover,
	.timeline__slider:active::-moz-range-thumb {
		cursor: grabbing;
		transform: scale(1.15);
	}

	/* Controls row */

	.timeline__controls {
		display: flex;
		flex-direction: column;
		gap: 0.7rem;
		margin-top: 0.9rem;
	}

	.timeline__range-labels {
		display: flex;
		justify-content: space-between;
		align-items: center;
		font-size: 0.68rem;
		color: var(--text-dim);
		font-variant-numeric: tabular-nums;
	}

	.timeline__step-hint {
		font-size: 0.58rem;
		letter-spacing: 0.1em;
		text-transform: uppercase;
		color: var(--text-dim);
		opacity: 0.8;
	}

	.timeline__buttons {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 0.55rem;
	}

	.timeline__btn {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 2.6rem;
		height: 2.6rem;
		padding: 0;
		border: 1px solid var(--line-strong);
		border-radius: 50%;
		background: rgba(12, 16, 26, 0.92);
		color: var(--text-mid);
		cursor: pointer;
		transition:
			color 0.15s ease,
			background 0.15s ease,
			border-color 0.15s ease,
			transform 0.1s ease;
	}

	.timeline__btn svg {
		width: 1.1rem;
		height: 1.1rem;
		fill: currentColor;
	}

	.timeline__btn:hover {
		color: var(--text-hi);
		background: rgba(22, 28, 42, 0.85);
		border-color: rgba(255, 255, 255, 0.28);
	}

	.timeline__btn:active {
		transform: scale(0.94);
	}

	.timeline__btn:focus-visible,
	.timeline__zoom-out:focus-visible,
	.timeline__exit-war:focus-visible,
	.timeline__speed:focus-visible {
		outline: 2px solid var(--brass-dim);
		outline-offset: 2px;
	}

	.timeline__btn--play {
		width: 3.1rem;
		height: 3.1rem;
		border-color: rgba(255, 255, 255, 0.24);
		color: var(--text-hi);
	}

	.timeline__btn--play.timeline__btn--active {
		background: var(--brass);
		border-color: var(--brass);
		color: #191307;
	}

	.timeline__btn--play.timeline__btn--active:hover {
		background: var(--brass-bright);
		border-color: var(--brass-bright);
	}

	.timeline__speed {
		min-width: 3rem;
		height: 2.25rem;
		padding: 0 0.75rem;
		margin-left: 0.35rem;
		border: 1px solid var(--line-strong);
		border-radius: 999px;
		background: rgba(10, 14, 22, 0.72);
		color: var(--text-mid);
		font-size: 0.78rem;
		font-weight: 600;
		font-variant-numeric: tabular-nums;
		cursor: pointer;
		transition:
			color 0.15s ease,
			border-color 0.15s ease,
			background 0.15s ease;
	}

	.timeline__speed:hover {
		color: var(--text-hi);
		border-color: rgba(255, 255, 255, 0.28);
		background: rgba(22, 28, 42, 0.85);
	}

	@media (max-width: 480px) {
		.timeline {
			padding-inline: 0.75rem;
		}

		.timeline__btn {
			width: 2.4rem;
			height: 2.4rem;
		}

		.timeline__btn--play {
			width: 2.9rem;
			height: 2.9rem;
		}

		.timeline__step-hint,
		.timeline__zoom-range {
			display: none;
		}
	}
</style>
