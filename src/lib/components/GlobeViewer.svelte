<script lang="ts">
	import { onMount, onDestroy } from 'svelte';
	import 'maplibre-gl/dist/maplibre-gl.css';
	import {
		createMap,
		destroyMap,
		frameWorld,
		type GlobeMap
	} from '$lib/maplibre/map';
	import { attachLayers, detachLayers } from '$lib/layers/index';
	import { attachPickController, type PickController } from '$lib/maplibre/pickController';
	import { initDataStore } from '$lib/data/store';
	import { requestMapRender } from '$lib/maplibre/map';
	import { mapStore } from '$lib/stores/mapStore';
	import { initWarStore } from '$lib/stores/warStore';

	let container: HTMLDivElement;
	let map: GlobeMap | undefined;
	let pickController: PickController | undefined;
	let resizeObserver: ResizeObserver | undefined;
	let hasFramedWithSize = false;
	let resizeRaf: number | null = null;
	let bootError: string | null = $state(null);
	let stopWarStore: (() => void) | undefined;

	function containerHasSize(): boolean {
		return container.clientWidth > 0 && container.clientHeight > 0;
	}

	function syncMapSize(reframe = false): void {
		if (!map || !containerHasSize()) return;
		map.resize();
		if (reframe && !hasFramedWithSize) {
			frameWorld(map);
			hasFramedWithSize = true;
		}
		requestMapRender(map);
	}

	function scheduleResize(reframe = false): void {
		if (resizeRaf !== null) cancelAnimationFrame(resizeRaf);
		resizeRaf = requestAnimationFrame(() => {
			resizeRaf = null;
			syncMapSize(reframe);
		});
	}

	async function boot(): Promise<void> {
		bootError = null;
		try {
			await initDataStore();
		} catch (error) {
			console.error('Failed to load Historical Earth data:', error);
			bootError = error instanceof Error ? error.message : String(error);
			return;
		}

		stopWarStore = initWarStore();

		map = createMap(container);
		mapStore.setMap(map);

		const startLayers = () => {
			if (!map) return;
			attachLayers(map);
			pickController = attachPickController(map);
			requestAnimationFrame(() => {
				requestAnimationFrame(() => scheduleResize(true));
			});
		};

		if (map.loaded()) {
			startLayers();
		} else {
			map.once('load', startLayers);
		}

		resizeObserver = new ResizeObserver(() => scheduleResize(!hasFramedWithSize));
		resizeObserver.observe(container);
	}

	onMount(() => {
		void boot();
	});

	onDestroy(() => {
		if (resizeRaf !== null) cancelAnimationFrame(resizeRaf);
		resizeObserver?.disconnect();
		resizeObserver = undefined;
		pickController?.destroy();
		pickController = undefined;
		stopWarStore?.();
		stopWarStore = undefined;
		if (map) {
			detachLayers(map);
		}
		destroyMap(map);
		map = undefined;
		mapStore.clearMap();
	});
</script>
<div class="globe-root" bind:this={container} aria-label="Interactive globe map"></div>
{#if bootError}
	<div class="boot-error" role="alert">
		<p class="boot-error__title">Failed to load Historical Earth data</p>
		<p class="boot-error__detail">{bootError}</p>
		<button type="button" class="boot-error__retry" onclick={() => void boot()}>Retry</button>
	</div>
{/if}

<style>
	.boot-error {
		position: absolute;
		top: 50%;
		left: 50%;
		transform: translate(-50%, -50%);
		z-index: 30;
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 0.4rem;
		max-width: min(26rem, 80vw);
		padding: 1.25rem 1.5rem;
		text-align: center;
		background: rgba(4, 6, 11, 0.85);
		border: 1px solid var(--brass-dim, rgba(200, 160, 90, 0.4));
		border-radius: 0.5rem;
	}

	.boot-error__title {
		margin: 0;
		font-size: 0.95rem;
		font-weight: 600;
		color: var(--text-hi, #f0e6d2);
	}

	.boot-error__detail {
		margin: 0;
		font-size: 0.78rem;
		color: var(--text-dim, #9a917e);
		word-break: break-word;
	}

	.boot-error__retry {
		margin-top: 0.5rem;
		padding: 0.4rem 1.1rem;
		font-size: 0.82rem;
		color: var(--text-hi, #f0e6d2);
		background: rgba(200, 160, 90, 0.14);
		border: 1px solid var(--brass-bright, rgba(230, 190, 120, 0.7));
		border-radius: 0.35rem;
		cursor: pointer;
	}

	.boot-error__retry:hover {
		background: rgba(200, 160, 90, 0.28);
	}

	.globe-root {
		position: absolute;
		top: 0;
		left: 0;
		right: 0;
		bottom: var(--chrome-bottom, 10.5rem);
		width: 100%;
		min-height: 12rem;
	}

	.globe-root :global(.maplibregl-map),
	.globe-root :global(.maplibregl-canvas) {
		width: 100%;
		height: 100%;
	}
</style>

