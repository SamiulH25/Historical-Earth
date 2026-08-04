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

	onMount(() => {
		void (async () => {
			try {
				await initDataStore();
			} catch (error) {
				console.error('Failed to load Historical Earth data:', error);
				return;
			}

			initWarStore();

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
		})();
	});

	onDestroy(() => {
		if (resizeRaf !== null) cancelAnimationFrame(resizeRaf);
		resizeObserver?.disconnect();
		resizeObserver = undefined;
		pickController?.destroy();
		pickController = undefined;
		if (map) {
			detachLayers(map);
		}
		destroyMap(map);
		map = undefined;
		mapStore.clearMap();
	});
</script>

<div class="globe-root" bind:this={container} aria-label="Interactive globe map"></div>

<style>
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
