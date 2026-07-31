<script lang="ts">
	import { displayDate, selectedEra } from '$lib/stores/timeStore';
	import { format, parseISO } from 'date-fns';
</script>

<div class="date-display" aria-live="polite">
	<p class="date-display__label">Viewing</p>
	<time class="date-display__value" datetime={$displayDate}>
		{format(parseISO($displayDate), 'MMMM d, yyyy')}
	</time>
	{#if $selectedEra}
		<p class="date-display__era">{$selectedEra.label}</p>
	{/if}
</div>

<style>
	.date-display {
		position: absolute;
		top: 1.25rem;
		right: 1.25rem;
		z-index: 20;
		padding: 0.75rem 1.125rem;
		border-radius: 0.75rem;
		background: linear-gradient(145deg, rgba(12, 18, 32, 0.88), rgba(8, 12, 22, 0.72));
		border: 1px solid rgba(120, 160, 220, 0.22);
		box-shadow:
			0 0 24px rgba(56, 120, 200, 0.12),
			0 8px 32px rgba(0, 0, 0, 0.45);
		backdrop-filter: blur(12px);
		pointer-events: none;
		user-select: none;
	}

	.date-display__label {
		margin: 0 0 0.15rem;
		font-size: 0.65rem;
		font-weight: 600;
		letter-spacing: 0.14em;
		text-transform: uppercase;
		color: rgba(148, 175, 210, 0.75);
	}

	.date-display__value {
		display: block;
		font-size: clamp(1rem, 2.5vw, 1.35rem);
		font-weight: 600;
		font-variant-numeric: tabular-nums;
		color: #f0f4fa;
		text-shadow: 0 0 20px rgba(100, 160, 255, 0.35);
	}

	.date-display__era {
		margin: 0.35rem 0 0;
		font-size: 0.72rem;
		font-weight: 600;
		line-height: 1.35;
		color: #f0c674;
	}
</style>
