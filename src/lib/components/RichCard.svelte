<script lang="ts">
	import { fly, fade } from 'svelte/transition';
	import { formatGovernmentType } from '$lib/polity/governmentTypes';
	import { selectionStore } from '$lib/stores/selectionStore';

	let selection = $state({ entityId: null as string | null, card: null as import('$lib/layers/types').RichCardContent | null });

	$effect(() => {
		return selectionStore.subscribe((value) => {
			selection = value;
		});
	});

	function dismiss() {
		selectionStore.dismiss();
	}

	function handleKeydown(event: KeyboardEvent) {
		if (event.key === 'Escape') dismiss();
	}
</script>

<svelte:window onkeydown={handleKeydown} />

{#if selection.card}
	<div class="card-backdrop" transition:fade={{ duration: 200 }} onclick={dismiss} role="presentation"></div>

	<aside
		class="rich-card"
		transition:fly={{ y: 40, duration: 320, opacity: 0 }}
		aria-labelledby="rich-card-title"
		aria-live="polite"
	>
		<button class="dismiss" onclick={dismiss} aria-label="Dismiss card">×</button>

		{#if selection.card.imageUrl}
			<div class="hero">
				<img src={selection.card.imageUrl} alt="{selection.card.title} flag" />
			</div>
		{:else}
			<div class="hero hero-placeholder" aria-hidden="true">
				<span class="glyph">⌖</span>
			</div>
		{/if}

		<div class="body">
			<p class="date">{selection.card.dateLabel}</p>
			{#if selection.card.governmentType}
				<p class="government-type">
					<span class="label">Government</span>
					{formatGovernmentType(selection.card.governmentType)}
				</p>
			{/if}
			{#if selection.card.leaderName}
				<p class="leader">
					<span class="label">Leader</span>
					{selection.card.leaderTitle ? `${selection.card.leaderTitle} ` : ''}{selection.card.leaderName}
				</p>
			{/if}
			<h2 id="rich-card-title">{selection.card.title}</h2>
			<p class="summary">{selection.card.summary}</p>

			{#if selection.card.wikidataUrl}
				<a
					class="wikidata-link"
					href={selection.card.wikidataUrl}
					target="_blank"
					rel="noopener noreferrer"
				>
					View on Wikidata
					<span aria-hidden="true">↗</span>
				</a>
			{/if}
		</div>
	</aside>
{/if}

<style>
	.card-backdrop {
		position: fixed;
		inset: 0;
		background: rgba(6, 10, 18, 0.45);
		backdrop-filter: blur(2px);
		z-index: 40;
	}

	.rich-card {
		position: fixed;
		z-index: 50;
		left: 50%;
		bottom: 1.5rem;
		transform: translateX(-50%);
		width: min(28rem, calc(100vw - 2rem));
		max-height: min(70vh, 32rem);
		overflow: hidden;
		display: flex;
		flex-direction: column;
		border-radius: 1rem;
		background: linear-gradient(160deg, #1a2235 0%, #121824 100%);
		border: 1px solid rgba(240, 198, 116, 0.2);
		box-shadow:
			0 24px 48px rgba(0, 0, 0, 0.5),
			0 0 0 1px rgba(255, 255, 255, 0.04) inset;
	}

	.dismiss {
		position: absolute;
		top: 0.75rem;
		right: 0.75rem;
		z-index: 2;
		width: 2rem;
		height: 2rem;
		border: none;
		border-radius: 999px;
		background: rgba(10, 14, 23, 0.65);
		color: #e8eaed;
		font-size: 1.25rem;
		line-height: 1;
		cursor: pointer;
		transition: background 0.15s ease;
	}

	.dismiss:hover {
		background: rgba(240, 198, 116, 0.25);
	}

	.hero {
		position: relative;
		height: 9rem;
		flex-shrink: 0;
		overflow: hidden;
	}

	.hero img {
		width: 100%;
		height: 100%;
		object-fit: contain;
		object-position: center;
		padding: 1.25rem;
		box-sizing: border-box;
		background: linear-gradient(180deg, #1e2838 0%, #141c2a 100%);
	}

	.hero-placeholder {
		display: grid;
		place-items: center;
		background: linear-gradient(135deg, #2a3550 0%, #1a2235 100%);
	}

	.glyph {
		font-size: 2.5rem;
		color: rgba(240, 198, 116, 0.5);
	}

	.body {
		padding: 1.25rem 1.5rem 1.5rem;
		overflow-y: auto;
	}

	.date {
		margin: 0 0 0.35rem;
		font-size: 0.75rem;
		font-weight: 600;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		color: #f0c674;
	}

	.government-type {
		margin: 0 0 0.5rem;
		font-size: 0.8rem;
		color: #9aa3b2;
	}

	.leader {
		margin: 0 0 0.5rem;
		font-size: 0.8rem;
		color: #9aa3b2;
	}

	.government-type .label,
	.leader .label {
		display: block;
		font-size: 0.65rem;
		font-weight: 600;
		letter-spacing: 0.06em;
		text-transform: uppercase;
		color: #7eb8da;
		margin-bottom: 0.15rem;
	}

	h2 {
		margin: 0 0 0.75rem;
		font-size: 1.35rem;
		font-weight: 700;
		line-height: 1.25;
		color: #f4f5f7;
	}

	.summary {
		margin: 0 0 1rem;
		font-size: 0.95rem;
		line-height: 1.6;
		color: #b8c0cc;
	}

	.wikidata-link {
		display: inline-flex;
		align-items: center;
		gap: 0.35rem;
		font-size: 0.875rem;
		font-weight: 600;
		color: #7eb8da;
		text-decoration: none;
		transition: color 0.15s ease;
	}

	.wikidata-link:hover {
		color: #a8d4ef;
	}

	@media (min-width: 768px) {
		.rich-card {
			left: auto;
			right: 1.5rem;
			bottom: 1.5rem;
			transform: none;
			width: 22rem;
		}
	}
</style>
