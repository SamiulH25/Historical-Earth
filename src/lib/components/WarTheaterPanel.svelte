<script lang="ts">
	import { activeDate } from '$lib/stores/timeStore';
	import { activeWar, exitWarMode } from '$lib/stores/warStore';
	import { queryEntitiesForDate } from '$lib/data/store';
	import { loadWarTheaterArtifact } from '$lib/war/theaterLoader';
	import type { WarTheaterArtifact } from '$lib/war/model';
	import {
		activeWarPhaseAtDate,
		resolveWarSides
	} from '$lib/war/warUtils';
	import { format, parseISO } from 'date-fns';

	const war = $derived($activeWar);
	let artifact = $state<WarTheaterArtifact | null>(null);

	$effect(() => {
		const currentWar = war;
		if (!currentWar) {
			artifact = null;
			return;
		}

		let cancelled = false;
		loadWarTheaterArtifact(currentWar.id)
			.then((loaded) => {
				if (!cancelled) artifact = loaded;
			})
			.catch(() => {
				if (!cancelled) artifact = null;
			});

		return () => {
			cancelled = true;
		};
	});

	const phase = $derived(war ? activeWarPhaseAtDate($activeDate, war, artifact) : null);
	const sides = $derived(war ? resolveWarSides(war, artifact) : []);

	const warRangeLabel = $derived(
		war && war.validFrom && war.validTo
			? `${format(parseISO(war.validFrom), 'MMM d, yyyy')} – ${format(parseISO(war.validTo), 'MMM d, yyyy')}`
			: ''
	);

	const battleCountOnDate = $derived.by(() => {
		if (!war) return 0;
		return queryEntitiesForDate($activeDate).filter(
			(e) => e.type === 'battle' && e.card.warId === war.id
		).length;
	});

	const linkedBattleCount = $derived(artifact?.battleEntityIds?.length ?? null);
	const frontCount = $derived(artifact?.resampleCounts?.front ?? null);

	function handleExit(): void {
		exitWarMode();
	}
</script>

{#if war}
	<div
		class="war-panel"
		role="region"
		aria-label={`${war.name} war overview`}
	>
		<header class="war-panel__header">
			<div class="war-panel__icon" aria-hidden="true">
				<svg viewBox="0 0 24 24" width="18" height="18">
					<path
						fill="currentColor"
						d="M6.5 3L4 8.5v2h2.5L9 20h2l1-6h2l1 6h2l2.5-9.5H22v-2L19.5 3h-2L16 8h-2L13.5 3h-2L9 8H7L5.5 3h-1zm1.2 3h.6l.8 2.5h-2.2l.8-2.5zm5.3 0h.6l.8 2.5h-2.2l.8-2.5zm5.3 0h.6l.8 2.5h-2.2l.8-2.5z"
					/>
				</svg>
			</div>
			<div class="war-panel__title-block">
				<h2 class="war-panel__title">{artifact?.name ?? war.name}</h2>
				<span class="war-panel__range">{warRangeLabel}</span>
			</div>
			<button class="war-panel__close" onclick={handleExit} aria-label="Exit war mode">
				×
			</button>
		</header>

		<div class="war-panel__body">
			{#if phase}
				<div class="war-panel__phase">
					<span class="war-panel__phase-label">Current phase</span>
					<span class="war-panel__phase-name">{phase.name}</span>
				</div>
			{/if}

			{#if sides.length > 0}
				<div class="war-panel__legend">
					<span class="war-panel__legend-heading">Belligerents</span>
					<div class="war-panel__chips">
						{#each sides as side (side.id)}
							<span class="war-panel__chip">
								<span
									class="war-panel__swatch"
									style:background={side.color}
								></span>
								{side.name}
							</span>
						{/each}
					</div>
				</div>
			{/if}

			<div class="war-panel__stats">
				{#if frontCount !== null}
					<div class="war-panel__stat">
						<span class="war-panel__stat-value">{frontCount}</span>
						<span class="war-panel__stat-label">
							{frontCount === 1 ? 'front segment' : 'front segments'}
						</span>
					</div>
				{/if}
				<div class="war-panel__stat">
					<span class="war-panel__stat-value">
						{linkedBattleCount ?? battleCountOnDate}
					</span>
					<span class="war-panel__stat-label">
						{#if linkedBattleCount !== null}
							{linkedBattleCount === 1 ? 'linked battle' : 'linked battles'}
						{:else}
							{battleCountOnDate === 1 ? 'battle' : 'battles'} on this date
						{/if}
					</span>
				</div>
			</div>

			<button type="button" class="war-panel__exit" onclick={handleExit}>Exit war</button>
		</div>
	</div>
{/if}

<style>
	.war-panel {
		position: absolute;
		top: 5.25rem;
		right: 1.25rem;
		z-index: 30;
		width: min(18rem, calc(100vw - 2.5rem));
		display: flex;
		flex-direction: column;
		border-radius: 0.75rem;
		overflow: hidden;
		background: linear-gradient(165deg, rgba(10, 16, 28, 0.94), rgba(6, 10, 18, 0.97));
		border: 1px solid rgba(100, 140, 200, 0.28);
		box-shadow:
			0 12px 40px rgba(0, 0, 0, 0.55),
			0 4px 12px rgba(0, 0, 0, 0.35);
		backdrop-filter: blur(14px);
	}

	.war-panel__header {
		display: flex;
		align-items: flex-start;
		gap: 0.55rem;
		padding: 0.7rem 0.75rem 0.55rem;
		border-bottom: 1px solid rgba(100, 140, 200, 0.16);
	}

	.war-panel__icon {
		flex-shrink: 0;
		width: 2rem;
		height: 2rem;
		display: grid;
		place-items: center;
		border-radius: 50%;
		background: rgba(20, 30, 50, 0.8);
		border: 1px solid rgba(197, 160, 89, 0.35);
		color: rgba(197, 160, 89, 0.9);
	}

	.war-panel__title-block {
		flex: 1;
		min-width: 0;
	}

	.war-panel__title {
		margin: 0;
		font-size: 0.82rem;
		font-weight: 650;
		line-height: 1.25;
		color: #f0f4fa;
	}

	.war-panel__range {
		display: block;
		margin-top: 0.12rem;
		font-size: 0.64rem;
		font-variant-numeric: tabular-nums;
		color: rgba(140, 165, 200, 0.7);
	}

	.war-panel__close {
		flex-shrink: 0;
		width: 1.6rem;
		height: 1.6rem;
		border: 1px solid rgba(100, 140, 200, 0.25);
		border-radius: 0.4rem;
		background: rgba(12, 20, 36, 0.8);
		color: #9eb8d8;
		font-size: 1.05rem;
		line-height: 1;
		cursor: pointer;
		display: grid;
		place-items: center;
		transition:
			background 0.15s ease,
			color 0.15s ease;
	}

	.war-panel__close:hover {
		background: rgba(30, 45, 70, 0.9);
		color: #e8eaed;
	}

	.war-panel__body {
		padding: 0.65rem 0.75rem 0.75rem;
		display: flex;
		flex-direction: column;
		gap: 0.65rem;
	}

	.war-panel__phase {
		display: flex;
		flex-direction: column;
		gap: 0.15rem;
	}

	.war-panel__phase-label {
		font-size: 0.58rem;
		font-weight: 600;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		color: rgba(130, 155, 190, 0.6);
	}

	.war-panel__phase-name {
		font-size: 0.72rem;
		font-weight: 600;
		color: #f0c674;
	}

	.war-panel__legend-heading {
		display: block;
		margin-bottom: 0.35rem;
		font-size: 0.58rem;
		font-weight: 600;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		color: rgba(130, 155, 190, 0.6);
	}

	.war-panel__chips {
		display: flex;
		flex-wrap: wrap;
		gap: 0.35rem;
	}

	.war-panel__chip {
		display: inline-flex;
		align-items: center;
		gap: 0.35rem;
		padding: 0.2rem 0.5rem 0.2rem 0.35rem;
		border-radius: 999px;
		background: rgba(12, 20, 36, 0.7);
		border: 1px solid rgba(100, 140, 200, 0.2);
		font-size: 0.64rem;
		color: rgba(200, 215, 235, 0.9);
	}

	.war-panel__swatch {
		width: 0.55rem;
		height: 0.55rem;
		border-radius: 999px;
		flex-shrink: 0;
	}

	.war-panel__stats {
		display: flex;
		flex-direction: column;
		gap: 0.35rem;
		padding-top: 0.25rem;
		border-top: 1px solid rgba(100, 140, 200, 0.12);
	}

	.war-panel__stat {
		display: flex;
		align-items: baseline;
		gap: 0.4rem;
	}

	.war-panel__stat-value {
		font-size: 1.1rem;
		font-weight: 700;
		font-variant-numeric: tabular-nums;
		color: rgba(197, 160, 89, 0.95);
	}

	.war-panel__stat-label {
		font-size: 0.64rem;
		color: rgba(140, 165, 200, 0.7);
	}

	.war-panel__exit {
		margin-top: 0.15rem;
		width: 100%;
		padding: 0.45rem 0.65rem;
		border: 1px solid rgba(197, 160, 89, 0.35);
		border-radius: 0.45rem;
		background: rgba(40, 28, 22, 0.75);
		color: rgba(232, 210, 170, 0.95);
		font-size: 0.68rem;
		font-weight: 600;
		letter-spacing: 0.04em;
		cursor: pointer;
		transition:
			background 0.15s ease,
			border-color 0.15s ease;
	}

	.war-panel__exit:hover {
		background: rgba(55, 38, 28, 0.9);
		border-color: rgba(220, 190, 140, 0.5);
	}
</style>
