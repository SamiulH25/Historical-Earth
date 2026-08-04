<script lang="ts">
	import { warPrompt, selectWar, dismissWarPrompt } from '$lib/stores/warStore';

	const prompt = $derived($warPrompt);

	function viewWar(): void {
		if (prompt) selectWar(prompt.id);
	}

	function dismiss(event: MouseEvent): void {
		event.stopPropagation();
		if (prompt) dismissWarPrompt(prompt.id);
	}
</script>

{#if prompt}
	<div class="war-prompt" role="status" aria-live="polite">
		<button type="button" class="war-prompt__main" onclick={viewWar}>
			<span class="war-prompt__icon" aria-hidden="true">
				<svg viewBox="0 0 24 24" width="14" height="14">
					<path
						fill="currentColor"
						d="M6.5 3L4 8.5v2h2.5L9 20h2l1-6h2l1 6h2l2.5-9.5H22v-2L19.5 3h-2L16 8h-2L13.5 3h-2L9 8H7L5.5 3h-1z"
					/>
				</svg>
			</span>
			<span class="war-prompt__name">{prompt.name}</span>
			<span class="war-prompt__cta">View war</span>
		</button>
		<button
			type="button"
			class="war-prompt__dismiss"
			onclick={dismiss}
			aria-label="Dismiss war prompt"
		>
			×
		</button>
	</div>
{/if}

<style>
	.war-prompt {
		position: absolute;
		left: 50%;
		bottom: calc(var(--chrome-bottom, 10.5rem) + 0.35rem);
		transform: translateX(-50%);
		z-index: 25;
		display: flex;
		align-items: stretch;
		max-width: min(28rem, calc(100vw - 2rem));
		border-radius: 999px;
		overflow: hidden;
		background: linear-gradient(165deg, rgba(14, 18, 28, 0.92), rgba(8, 12, 20, 0.96));
		border: 1px solid rgba(197, 160, 89, 0.32);
		box-shadow:
			0 8px 28px rgba(0, 0, 0, 0.45),
			0 0 0 1px rgba(100, 140, 200, 0.08) inset;
		backdrop-filter: blur(12px);
		pointer-events: auto;
	}

	.war-prompt__main {
		display: flex;
		align-items: center;
		gap: 0.45rem;
		padding: 0.45rem 0.55rem 0.45rem 0.7rem;
		border: none;
		background: transparent;
		color: #f0e8dc;
		font: inherit;
		cursor: pointer;
		min-width: 0;
		transition: background 0.15s ease;
	}

	.war-prompt__main:hover {
		background: rgba(197, 160, 89, 0.08);
	}

	.war-prompt__icon {
		flex-shrink: 0;
		display: grid;
		place-items: center;
		color: rgba(197, 160, 89, 0.85);
	}

	.war-prompt__name {
		font-size: 0.72rem;
		font-weight: 600;
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
	}

	.war-prompt__cta {
		flex-shrink: 0;
		font-size: 0.64rem;
		font-weight: 700;
		letter-spacing: 0.05em;
		text-transform: uppercase;
		color: rgba(197, 160, 89, 0.95);
		padding: 0.2rem 0.55rem;
		border-radius: 999px;
		background: rgba(197, 160, 89, 0.12);
		border: 1px solid rgba(197, 160, 89, 0.28);
	}

	.war-prompt__dismiss {
		flex-shrink: 0;
		width: 2rem;
		border: none;
		border-left: 1px solid rgba(100, 140, 200, 0.16);
		background: rgba(10, 16, 28, 0.5);
		color: rgba(158, 184, 216, 0.85);
		font-size: 1rem;
		line-height: 1;
		cursor: pointer;
		transition:
			background 0.15s ease,
			color 0.15s ease;
	}

	.war-prompt__dismiss:hover {
		background: rgba(22, 32, 50, 0.85);
		color: #e8eaed;
	}

	@media (max-width: 480px) {
		.war-prompt {
			max-width: calc(100vw - 1.5rem);
		}

		.war-prompt__name {
			font-size: 0.66rem;
		}
	}
</style>
