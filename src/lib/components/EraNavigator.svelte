<script lang="ts">
	import { fly, fade } from 'svelte/transition';
	import {
		selectedEra,
		selectEra,
		clearEraSelection,
		TIME_RANGE_END,
		TIME_RANGE_START,
		type EraSelection
	} from '$lib/stores/timeStore';
	import {
		eraAccentColor,
		formatEraRange,
		formatEraRangeDetailed,
		getNavigableEras,
		type NavigableEra
	} from '$lib/time/eras';
	import { parseISO } from 'date-fns';

	let isOpen = $state(false);
	let searchQuery = $state('');

	const eras = getNavigableEras();
	const rangeStartMs = parseISO(TIME_RANGE_START).getTime();
	const rangeEndMs = parseISO(TIME_RANGE_END).getTime();
	const rangeSpanMs = rangeEndMs - rangeStartMs;

	const filteredEras = $derived(
		searchQuery.trim() === ''
			? eras
			: eras.filter((era) => {
					const q = searchQuery.toLowerCase();
					return (
						era.label.toLowerCase().includes(q) ||
						formatEraRange(era.start, era.end).includes(q)
					);
				})
	);

	function toggleOpen(): void {
		isOpen = !isOpen;
	}

	function handleSelect(era: NavigableEra): void {
		const selection: EraSelection = {
			id: era.id,
			start: era.start,
			end: era.end,
			label: era.label,
			stepDays: era.stepDays
		};
		selectEra(selection);
	}

	function handleAllHistory(): void {
		clearEraSelection();
	}

	function eraPreviewStyle(era: NavigableEra): string {
		if (rangeSpanMs <= 0) return 'left: 0%; width: 100%';
		const start = parseISO(era.start).getTime();
		const end = parseISO(era.end).getTime();
		const left = ((start - rangeStartMs) / rangeSpanMs) * 100;
		const width = Math.max(2, ((end - start) / rangeSpanMs) * 100);
		return `left: ${left}%; width: ${width}%`;
	}

	function handleKeydown(event: KeyboardEvent): void {
		if (event.key === 'Escape' && isOpen) {
			isOpen = false;
		}
	}
</script>

<svelte:window onkeydown={handleKeydown} />

<button
	type="button"
	class="era-toggle"
	class:era-toggle--open={isOpen}
	onclick={toggleOpen}
	aria-expanded={isOpen}
	aria-controls="era-navigator"
	aria-label={isOpen ? 'Close era navigator' : 'Open era navigator'}
>
	<svg viewBox="0 0 24 24" aria-hidden="true">
		<path
			d="M3 5h18v2H3V5zm0 6h12v2H3v-2zm0 6h18v2H3v-2zM19 9l2 2-2 2v-4z"
		/>
	</svg>
	<span class="era-toggle__label">Eras</span>
</button>

{#if isOpen}
	<div
		class="era-backdrop"
		transition:fade={{ duration: 180 }}
		onclick={() => (isOpen = false)}
		role="presentation"
	></div>

	<nav
		id="era-navigator"
		class="era-nav"
		transition:fly={{ x: -24, duration: 240, opacity: 0 }}
		aria-label="Era navigator"
	>
		<header class="era-nav__header">
			<h2 class="era-nav__title">Era Navigator</h2>
			<button
				type="button"
				class="era-nav__close"
				onclick={() => (isOpen = false)}
				aria-label="Close era navigator"
			>
				×
			</button>
		</header>

		<div class="era-nav__search-wrap">
			<input
				type="search"
				class="era-nav__search"
				placeholder="Search eras and events…"
				bind:value={searchQuery}
				aria-label="Search eras"
			/>
		</div>

		<button
			type="button"
			class="era-card era-card--all"
			class:era-card--selected={$selectedEra === null}
			onclick={handleAllHistory}
		>
			<span class="era-card__accent" style:background="var(--brass)"></span>
			<div class="era-card__body">
				<span class="era-card__name">All history</span>
				<span class="era-card__range">{formatEraRange(TIME_RANGE_START, TIME_RANGE_END)}</span>
				<span class="era-card__preview" aria-hidden="true">
					<span class="era-card__preview-fill era-card__preview-fill--full"></span>
				</span>
			</div>
		</button>

		<ul class="era-nav__list">
			{#each filteredEras as era, index (era.id)}
				<li>
					<button
						type="button"
						class="era-card"
						class:era-card--selected={$selectedEra?.id === era.id}
						onclick={() => handleSelect(era)}
					>
						<span
							class="era-card__accent"
							style:background={eraAccentColor(index)}
						></span>
						<div class="era-card__body">
							<span class="era-card__name">{era.label}</span>
							<span class="era-card__range">
								{formatEraRangeDetailed(era.start, era.end)}
							</span>
							<span class="era-card__preview" aria-hidden="true">
								<span class="era-card__preview-track">
									<span
										class="era-card__preview-fill"
										style={eraPreviewStyle(era)}
										style:background={eraAccentColor(index)}
									></span>
								</span>
							</span>
						</div>
					</button>
				</li>
			{/each}
		</ul>

		{#if filteredEras.length === 0}
			<p class="era-nav__empty">No eras match your search.</p>
		{/if}
	</nav>
{/if}

<style>
	.era-toggle {
		position: absolute;
		top: 1.35rem;
		left: 1.5rem;
		z-index: 25;
		display: flex;
		align-items: center;
		gap: 0.5rem;
		padding: 0.55rem 0.85rem;
		border: 1px solid var(--line-strong);
		border-radius: var(--radius-s);
		background: rgba(10, 14, 22, 0.9);
		cursor: pointer;
		transition:
			color 0.15s ease,
			border-color 0.15s ease,
			background 0.15s ease;
	}

	.era-toggle svg {
		width: 1.05rem;
		height: 1.05rem;
		fill: currentColor;
	}

	.era-toggle__label {
		font-size: 0.66rem;
		font-weight: 600;
		letter-spacing: 0.12em;
		text-transform: uppercase;
	}

	.era-toggle:hover,
	.era-toggle--open {
		color: var(--text-hi);
		border-color: rgba(255, 255, 255, 0.28);
		background: rgba(22, 28, 42, 0.85);
	}

	.era-toggle:focus-visible {
		outline: 2px solid var(--brass-dim);
		outline-offset: 2px;
	}

	.era-backdrop {
		position: absolute;
		inset: 0;
		z-index: 26;
		background: rgba(3, 5, 9, 0.45);
	}

	.era-nav {
		position: absolute;
		top: 0;
		left: 0;
		bottom: 0;
		z-index: 27;
		display: flex;
		flex-direction: column;
		width: min(20rem, calc(100vw - 2rem));
		padding: 1.1rem 0.9rem max(1.1rem, env(safe-area-inset-bottom));
		/* Near-opaque instead of backdrop-blur: blurring the animating globe
		   every frame costs more than the effect is worth on this dark theme. */
		background: rgba(8, 11, 18, 0.97);
		border-right: 1px solid var(--line);
		box-shadow: 8px 0 40px rgba(0, 0, 0, 0.4);
	}

	.era-nav__header {
		display: flex;
		align-items: center;
		justify-content: space-between;
		margin-bottom: 0.9rem;
		padding-inline: 0.15rem;
	}

	.era-nav__title {
		margin: 0;
		font-family: var(--font-display);
		font-size: 1rem;
		font-weight: 400;
		letter-spacing: 0.02em;
		color: var(--text-hi);
	}

	.era-nav__close {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 1.7rem;
		height: 1.7rem;
		padding: 0;
		border: 1px solid transparent;
		border-radius: var(--radius-s);
		background: transparent;
		color: var(--text-dim);
		font-size: 1.05rem;
		line-height: 1;
		cursor: pointer;
		transition:
			color 0.15s ease,
			background 0.15s ease;
	}

	.era-nav__close:hover {
		color: var(--text-hi);
		background: rgba(255, 255, 255, 0.06);
	}

	.era-nav__search-wrap {
		margin-bottom: 0.8rem;
		padding-inline: 0.15rem;
	}

	.era-nav__search {
		width: 100%;
		padding: 0.55rem 0.75rem;
		border: 1px solid var(--line);
		border-radius: var(--radius-s);
		background: rgba(255, 255, 255, 0.03);
		color: var(--text-hi);
		font-size: 0.82rem;
		outline: none;
		transition:
			border-color 0.15s ease,
			background 0.15s ease;
	}

	.era-nav__search::placeholder {
		color: var(--text-dim);
	}

	.era-nav__search:focus {
		border-color: var(--brass-dim);
		background: rgba(255, 255, 255, 0.05);
	}

	.era-nav__list {
		flex: 1;
		margin: 0;
		padding: 0;
		list-style: none;
		overflow-y: auto;
		scrollbar-width: thin;
		scrollbar-color: rgba(255, 255, 255, 0.16) transparent;
	}

	.era-card {
		display: flex;
		width: 100%;
		margin-bottom: 0.4rem;
		padding: 0;
		border: 1px solid var(--line);
		border-radius: var(--radius-s);
		background: rgba(255, 255, 255, 0.02);
		color: inherit;
		text-align: left;
		cursor: pointer;
		overflow: hidden;
		transition:
			border-color 0.15s ease,
			background 0.15s ease;
	}

	.era-card--all {
		margin-bottom: 0.7rem;
	}

	.era-card:hover {
		border-color: var(--line-strong);
		background: rgba(255, 255, 255, 0.045);
	}

	.era-card:focus-visible {
		outline: 2px solid var(--brass-dim);
		outline-offset: 2px;
	}

	.era-card--selected {
		border-color: var(--brass-dim);
		background: rgba(201, 163, 92, 0.07);
	}

	.era-card__accent {
		flex-shrink: 0;
		width: 3px;
		opacity: 0.65;
		transition: opacity 0.15s ease;
	}

	.era-card:hover .era-card__accent,
	.era-card--selected .era-card__accent {
		opacity: 1;
	}

	.era-card__body {
		flex: 1;
		min-width: 0;
		padding: 0.55rem 0.7rem 0.6rem;
	}

	.era-card__name {
		display: block;
		font-size: 0.8rem;
		font-weight: 600;
		line-height: 1.35;
		color: var(--text-hi);
	}

	.era-card__range {
		display: block;
		margin-top: 0.1rem;
		font-size: 0.68rem;
		font-variant-numeric: tabular-nums;
		color: var(--text-dim);
	}

	.era-card__preview {
		display: block;
		margin-top: 0.45rem;
	}

	.era-card__preview-track {
		position: relative;
		display: block;
		height: 2px;
		border-radius: 999px;
		background: rgba(255, 255, 255, 0.08);
	}

	.era-card__preview-fill {
		position: absolute;
		top: 0;
		height: 100%;
		border-radius: 999px;
		opacity: 0.9;
	}

	.era-card__preview-fill--full {
		position: static;
		display: block;
		width: 100%;
		background: linear-gradient(90deg, var(--brass-dim), var(--brass));
	}

	.era-nav__empty {
		margin: 1rem 0.25rem 0;
		font-size: 0.8rem;
		color: var(--text-dim);
		text-align: center;
	}

	@media (max-width: 480px) {
		.era-toggle__label {
			display: none;
		}

		.era-toggle {
			padding: 0.55rem;
		}
	}
</style>
