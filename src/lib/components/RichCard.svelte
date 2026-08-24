<script lang="ts">
	import { scale } from 'svelte/transition';
	import type { Map } from 'maplibre-gl';
	import { formatGovernmentType } from '$lib/polity/governmentTypes';
	import { computeCardPlacement, leaderPath } from '$lib/maplibre/cardPlacement';
	import { getPickableCard, pickableRegistryVersion } from '$lib/layers/entityRegistry';
	import { mapStore } from '$lib/stores/mapStore';
	import { selectionStore } from '$lib/stores/selectionStore';
	import { activeDate, isScrubbing } from '$lib/stores/timeStore';
	import type { GeoAnchor } from '$lib/stores/selectionStore';
	import { getLeaderYearFromDate } from '$lib/polity/leaders';
	import { flagHeroUrlForPolity } from '$lib/polity/flags';

	const CARD_WIDTH = 300;
	const CARD_FALLBACK_HEIGHT = 280;

	let selection = $state({
		entityId: null as string | null,
		card: null as import('$lib/layers/types').RichCardContent | null,
		anchor: null as GeoAnchor | null,
		map: null as Map | null
	});

	let globeMap: Map | null = $state(null);
	let cardEl: HTMLElement | undefined = $state();
	let placement = $state<ReturnType<typeof computeCardPlacement> | null>(null);
	let leaderD = $state('');

	const map = $derived(selection.map ?? globeMap);

	const card = $derived.by(() => {
		$activeDate;
		$pickableRegistryVersion;
		if (!selection.entityId) return null;
		// Live registry data first; the pick-time snapshot keeps the card readable
		// when a scrub unregisters the entity while the user is reading it.
		return getPickableCard(selection.entityId) ?? selection.card;
	});

	const cardUpdating = $derived($isScrubbing && selection.entityId !== null);

	const flagImageUrl = $derived.by(() => {
		if (!card) return undefined;
		const year = getLeaderYearFromDate($activeDate);
		return flagHeroUrlForPolity({ name: card.title, year }) ?? card.imageUrl;
	});

	$effect(() => {
		return selectionStore.subscribe((value) => {
			selection = value;
		});
	});

	$effect(() => {
		return mapStore.subscribe((value) => {
			globeMap = value;
		});
	});

	function dismiss() {
		selectionStore.dismiss();
	}

	function handleKeydown(event: KeyboardEvent) {
		if (event.key === 'Escape') dismiss();
	}

	function anchorToScreen(anchor: GeoAnchor): { x: number; y: number } | null {
		if (!map) return null;
		const projected = map.project([anchor.lon, anchor.lat]);
		const rect = map.getContainer().getBoundingClientRect();
		return {
			x: rect.left + projected.x,
			y: rect.top + projected.y
		};
	}

	function updatePlacement() {
		if (!card || !selection.anchor) {
			placement = null;
			leaderD = '';
			return;
		}

		const anchorScreen = anchorToScreen(selection.anchor);
		if (!anchorScreen) {
			placement = null;
			leaderD = '';
			return;
		}

		const cardHeight = cardEl?.offsetHeight ?? CARD_FALLBACK_HEIGHT;
		const nextPlacement = computeCardPlacement(
			anchorScreen,
			CARD_WIDTH,
			cardHeight,
			{ width: window.innerWidth, height: window.innerHeight }
		);
		placement = nextPlacement;
		leaderD = leaderPath(nextPlacement.lineStart, nextPlacement.lineEnd);
	}

	$effect(() => {
		card;
		selection.anchor;
		map;
		cardEl;
		updatePlacement();
	});

	$effect(() => {
		if (!cardEl) return;
		const observer = new ResizeObserver(() => updatePlacement());
		observer.observe(cardEl);
		return () => observer.disconnect();
	});

	$effect(() => {
		const activeMap = map;
		if (!activeMap) return;

		let raf: number | null = null;
		const scheduleUpdate = () => {
			if (raf !== null) cancelAnimationFrame(raf);
			raf = requestAnimationFrame(() => {
				raf = null;
				updatePlacement();
			});
		};

		const onMove = () => scheduleUpdate();
		activeMap.on('move', onMove);
		activeMap.on('resize', onMove);

		const onWindowResize = () => scheduleUpdate();
		window.addEventListener('resize', onWindowResize);

		return () => {
			if (raf !== null) cancelAnimationFrame(raf);
			activeMap.off('move', onMove);
			activeMap.off('resize', onMove);
			window.removeEventListener('resize', onWindowResize);
		};
	});

	const metaParts = $derived.by(() => {
		if (!card) return [];
		const parts: string[] = [];
		if (card.dateLabel) parts.push(card.dateLabel);
		if (card.governmentType) parts.push(formatGovernmentType(card.governmentType));
		return parts;
	});
</script>

<svelte:window onkeydown={handleKeydown} />

{#if card && placement}
	<div class="rich-card-layer" aria-hidden="false">
		<svg class="leader-overlay" aria-hidden="true">
			<path class="leader-glow" d={leaderD} />
			<path class="leader-line" d={leaderD} />
			<circle class="leader-dot" cx={placement.lineEnd.x} cy={placement.lineEnd.y} r="3.5" />
		</svg>

		<aside
			bind:this={cardEl}
			class="rich-card"
			style:left="{placement.cardLeft}px"
			style:top="{placement.cardTop}px"
			style:width="{CARD_WIDTH}px"
			class:below={placement.placeBelow}
			transition:scale={{ start: 0.96, duration: 220, opacity: 0 }}
			aria-labelledby="rich-card-title"
			aria-live="polite"
		>
			<div class="accent-bar" aria-hidden="true"></div>

			<header class="card-header">
				<div class="flag-medallion">
					{#if flagImageUrl}
						<img src={flagImageUrl} alt="" />
					{:else}
						<span class="flag-placeholder" aria-hidden="true">⌖</span>
					{/if}
				</div>

				<div class="title-block">
					<h2 id="rich-card-title">{card.title}</h2>
					{#if metaParts.length > 0}
						<p class="meta-row">
							{#each metaParts as part, i (part)}
								{#if i > 0}<span class="meta-sep" aria-hidden="true">·</span>{/if}
								<span>{part}</span>
							{/each}
						</p>
					{/if}
				</div>

				<button class="dismiss" onclick={dismiss} aria-label="Dismiss card">
					<span aria-hidden="true">×</span>
				</button>
			</header>

			<div class="card-body">
				{#if cardUpdating}
					<p class="card-updating" role="status">Updating borders…</p>
				{/if}
				{#if card.leaderName}
					<div class="leader-panel">
						<span class="leader-label">Leader</span>
						<span class="leader-name">
							{card.leaderTitle ? `${card.leaderTitle} ` : ''}{card.leaderName}
						</span>
					</div>
				{/if}

				<p class="summary">{card.summary}</p>

				{#if card.wikidataUrl}
					<a
						class="wikidata-link"
						href={card.wikidataUrl}
						target="_blank"
						rel="noopener noreferrer"
					>
						Wikidata
						<span class="link-arrow" aria-hidden="true">↗</span>
					</a>
				{/if}
			</div>
		</aside>
	</div>
{/if}

<style>
	.rich-card-layer {
		position: fixed;
		inset: 0;
		z-index: 50;
		pointer-events: none;
	}

	.leader-overlay {
		position: fixed;
		inset: 0;
		width: 100%;
		height: 100%;
		overflow: visible;
		pointer-events: none;
	}

	.leader-glow {
		fill: none;
		stroke: rgba(224, 189, 125, 0.16);
		stroke-width: 4;
		stroke-linecap: round;
	}

	.leader-line {
		fill: none;
		stroke: rgba(224, 189, 125, 0.6);
		stroke-width: 1.5;
		stroke-dasharray: 3 5;
		stroke-linecap: round;
	}

	.leader-dot {
		fill: var(--brass-bright);
		stroke: rgba(10, 14, 23, 0.9);
		stroke-width: 1.5;
	}

	.rich-card {
		position: fixed;
		pointer-events: auto;
		max-height: min(58vh, 26rem);
		overflow: hidden;
		display: flex;
		flex-direction: column;
		border-radius: 0.75rem;
		background: var(--ink-850);
		border: 1px solid var(--line);
		box-shadow:
			0 1px 0 rgba(255, 255, 255, 0.04) inset,
			0 12px 40px rgba(0, 0, 0, 0.5),
			0 4px 12px rgba(0, 0, 0, 0.35);
		transform-origin: center bottom;
	}

	.rich-card.below {
		transform-origin: center top;
	}

	.accent-bar {
		height: 2px;
		flex-shrink: 0;
		background: linear-gradient(
			90deg,
			var(--brass-dim) 0%,
			var(--brass) 35%,
			var(--brass) 65%,
			var(--brass-dim) 100%
		);
	}

	.card-header {
		display: grid;
		grid-template-columns: auto 1fr auto;
		align-items: start;
		gap: 0.75rem;
		padding: 0.9rem 0.85rem 0.75rem;
		border-bottom: 1px solid rgba(255, 255, 255, 0.06);
	}

	.flag-medallion {
		width: 3.25rem;
		height: 3.25rem;
		flex-shrink: 0;
		border-radius: 0.5rem;
		overflow: hidden;
		background: var(--ink-800);
		border: 1px solid var(--line-strong);
		box-shadow: 0 2px 6px rgba(0, 0, 0, 0.35);
		display: grid;
		place-items: center;
	}

	.flag-medallion img {
		width: 100%;
		height: 100%;
		object-fit: cover;
		display: block;
	}

	.flag-placeholder {
		font-size: 1.35rem;
		color: var(--brass-dim);
		line-height: 1;
	}

	.title-block {
		min-width: 0;
		padding-top: 0.05rem;
	}

	h2 {
		margin: 0;
		font-size: 1.25rem;
		font-weight: 650;
		line-height: 1.2;
		letter-spacing: -0.025em;
		color: #f2f4f7;
		text-wrap: balance;
	}

	.meta-row {
		margin: 0.3rem 0 0;
		font-size: 0.72rem;
		font-weight: 500;
		line-height: 1.35;
		color: var(--text-mid);
		letter-spacing: 0.02em;
	}

	.meta-sep {
		margin: 0 0.35rem;
		color: rgba(139, 149, 168, 0.55);
	}

	.dismiss {
		flex-shrink: 0;
		width: 1.65rem;
		height: 1.65rem;
		margin-top: -0.1rem;
		border: none;
		border-radius: 0.375rem;
		background: transparent;
		color: var(--text-dim);
		font-size: 1.2rem;
		line-height: 1;
		cursor: pointer;
		display: grid;
		place-items: center;
		transition:
			background 0.15s ease,
			color 0.15s ease;
	}

	.dismiss:hover {
		background: rgba(255, 255, 255, 0.06);
		color: var(--text-hi);
	}

	.dismiss:focus-visible {
		outline: 2px solid rgba(201, 163, 92, 0.7);
		outline-offset: 2px;
	}

	.card-body {
		padding: 0.85rem 0.85rem 1rem;
		overflow-y: auto;
	}

	.leader-panel {
		margin-bottom: 0.85rem;
		padding: 0.65rem 0.75rem;
		border-radius: 0.5rem;
		background: var(--ink-800);
		border: 1px solid var(--line);
		display: flex;
		flex-direction: column;
		gap: 0.2rem;
	}

	.leader-label {
		font-size: 0.62rem;
		font-weight: 600;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		color: var(--steel);
	}

	.leader-name {
		font-size: 0.9rem;
		font-weight: 550;
		line-height: 1.35;
		color: var(--text-hi);
	}

	.card-updating {
		margin: 0 0 0.65rem;
		padding: 0.35rem 0.55rem;
		border-radius: 6px;
		font-size: 0.78rem;
		font-weight: 600;
		color: var(--brass-bright);
		background: rgba(201, 163, 92, 0.1);
	}

	.summary {
		margin: 0 0 0.85rem;
		font-size: 0.875rem;
		line-height: 1.55;
		color: var(--text-mid);
	}

	.wikidata-link {
		display: inline-flex;
		align-items: center;
		gap: 0.3rem;
		font-size: 0.78rem;
		font-weight: 600;
		color: var(--steel);
		text-decoration: none;
		transition: color 0.15s ease;
	}

	.wikidata-link:hover {
		color: #bcd6f0;
	}

	.wikidata-link:focus-visible {
		outline: 2px solid rgba(143, 179, 217, 0.7);
		outline-offset: 2px;
		border-radius: 2px;
	}

	.link-arrow {
		font-size: 0.85em;
		opacity: 0.85;
	}
</style>
