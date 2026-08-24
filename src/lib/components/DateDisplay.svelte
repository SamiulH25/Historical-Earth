<script lang="ts">
	import { displayDate, selectedEra } from '$lib/stores/timeStore';
	import { format, parseISO } from 'date-fns';
</script>

<div class="date-display">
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
		top: 0;
		right: 0;
		z-index: 20;
		display: flex;
		flex-direction: column;
		align-items: flex-end;
		padding: 1.35rem 1.5rem 1.6rem 2.75rem;
		/* Fade scrim instead of a card edge: keeps the date legible over bright
		   imagery without boxing it in. */
		background: linear-gradient(
			to left,
			rgba(4, 6, 11, 0.72),
			rgba(4, 6, 11, 0.3) 55%,
			transparent
		);
		pointer-events: none;
		user-select: none;
	}

	.date-display__label {
		margin: 0 0 0.2rem;
		font-size: 0.62rem;
		font-weight: 600;
		letter-spacing: 0.22em;
		text-transform: uppercase;
		color: var(--text-dim);
	}

	.date-display__value {
		display: block;
		font-family: var(--font-display);
		font-size: clamp(1.5rem, 2.8vw, 2rem);
		font-weight: 400;
		line-height: 1.1;
		font-variant-numeric: oldstyle-nums;
		letter-spacing: 0.01em;
		color: var(--text-hi);
		text-shadow: 0 1px 14px rgba(0, 0, 0, 0.6);
	}

	.date-display__era {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		margin: 0.55rem 0 0;
		font-size: 0.72rem;
		font-weight: 600;
		line-height: 1.35;
		color: var(--brass-bright);
	}

	.date-display__era::before {
		content: '';
		width: 1.4rem;
		height: 1px;
		background: var(--brass-dim);
	}
</style>
