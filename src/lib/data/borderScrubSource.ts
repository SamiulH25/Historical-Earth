import type { FeatureCollection } from 'geojson';
import type { Map as MapLibreMap, GeoJSONSource, FilterSpecification } from 'maplibre-gl';
import { queryBorderSnapshotDateForDate } from '$lib/data/store';
import { requestMapRender } from '$lib/maplibre/map';
import {
	LAYER_BORDERS_FILL,
	LAYER_BORDERS_LINE
} from '$lib/maplibre/layerIds';
import {
	LAYER_BORDERS_FILL_PREV,
	LAYER_BORDERS_LINE_CASING,
	LAYER_BORDERS_LINE_CASING_PREV,
	LAYER_BORDERS_LINE_PREV
} from '$lib/layers/borderTransitions';
import { ATLAS_ERAS, type AtlasEra, type ScrubIndexFile } from './borderAtlasSchema';
import { borderFillPaint, borderLineCasingPaint, borderLinePaint } from '$lib/layers/borderTransitions';
import { perfMark } from '$lib/layers/perfHooks';

export type ScrubSourceLoadState = 'idle' | 'loading' | 'ready' | 'error';

export type ScrubSourceMetrics = {
	state: ScrubSourceLoadState;
	totalTransferBytes: number;
	loadStartMs: number | null;
	readyAtMs: number | null;
	parseMs: number;
	featureCount: number;
	snapshotCount: number;
	error: string | null;
};

const SCRUB_FILTER: FilterSpecification = ['==', ['get', 'si'], -1];

let loadState: ScrubSourceLoadState = 'idle';
let loadError: string | null = null;
let loadPromise: Promise<void> | null = null;
let scrubIndex: ScrubIndexFile | null = null;
let attachedMap: MapLibreMap | null = null;
/** Parsed era collections kept across map teardowns so remounts skip the network. */
const eraDataCache = new Map<AtlasEra, FeatureCollection>();
let scrubModeActive = false;
let currentScrubIndex: number | null = null;

const metrics: ScrubSourceMetrics = {
	state: 'idle',
	totalTransferBytes: 0,
	loadStartMs: null,
	readyAtMs: null,
	parseMs: 0,
	featureCount: 0,
	snapshotCount: 0,
	error: null
};

const readyListeners = new Set<(m: ScrubSourceMetrics) => void>();

function notify(): void {
	metrics.state = loadState;
	metrics.error = loadError;
	for (const listener of readyListeners) {
		listener({ ...metrics });
	}
}

function sourceId(era: AtlasEra): string {
	return `borders-scrub-${era}`;
}

function layerId(era: AtlasEra, kind: 'fill' | 'line' | 'casing'): string {
	return `borders-scrub-${kind}-${era}`;
}

function eraForIndex(index: number): AtlasEra | null {
	if (!scrubIndex) return null;
	for (const era of ATLAS_ERAS) {
		const [min, max] = scrubIndex.eraRanges[era];
		if (index >= min && index <= max) return era;
	}
	return null;
}

function ensureScrubLayers(map: MapLibreMap, era: AtlasEra): void {
	const sid = sourceId(era);
	if (!map.getSource(sid)) return;

	const fillId = layerId(era, 'fill');
	const casingId = layerId(era, 'casing');
	const lineId = layerId(era, 'line');

	if (!map.getLayer(casingId)) {
		map.addLayer({
			id: casingId,
			type: 'line',
			source: sid,
			filter: SCRUB_FILTER,
			layout: { visibility: 'none', 'line-join': 'round', 'line-cap': 'round' },
			paint: borderLineCasingPaint
		});
	}

	if (!map.getLayer(fillId)) {
		map.addLayer({
			id: fillId,
			type: 'fill',
			source: sid,
			filter: SCRUB_FILTER,
			layout: { visibility: 'none', 'fill-sort-key': ['get', 'sortKey'] },
			paint: {
				...borderFillPaint,
				'fill-opacity': 0.5
			}
		});
	}

	if (!map.getLayer(lineId)) {
		map.addLayer(
			{
				id: lineId,
				type: 'line',
				source: sid,
				filter: SCRUB_FILTER,
				layout: { visibility: 'none', 'line-join': 'round', 'line-cap': 'round' },
				paint: borderLinePaint
			},
			fillId
		);
	}
}

function setEraLayerVisibility(map: MapLibreMap, era: AtlasEra, visible: boolean): void {
	const vis = visible ? 'visible' : 'none';
	for (const kind of ['fill', 'line', 'casing'] as const) {
		const id = layerId(era, kind);
		if (map.getLayer(id)) map.setLayoutProperty(id, 'visibility', vis);
	}
}

function setAllScrubLayersVisibility(map: MapLibreMap, visible: boolean): void {
	for (const era of ATLAS_ERAS) setEraLayerVisibility(map, era, visible);
}

function setFullLayersVisibility(map: MapLibreMap, visible: boolean): void {
	const vis = visible ? 'visible' : 'none';
	for (const id of [
		LAYER_BORDERS_FILL,
		LAYER_BORDERS_LINE,
		LAYER_BORDERS_LINE_CASING,
		LAYER_BORDERS_FILL_PREV,
		LAYER_BORDERS_LINE_PREV,
		LAYER_BORDERS_LINE_CASING_PREV
	]) {
		if (map.getLayer(id)) map.setLayoutProperty(id, 'visibility', vis);
	}
}

function addEraSource(map: MapLibreMap, era: AtlasEra, data: FeatureCollection): number {
	const sid = sourceId(era);
	if (!map.getSource(sid)) {
		map.addSource(sid, { type: 'geojson', data, generateId: false });
	} else {
		(map.getSource(sid) as GeoJSONSource).setData(data);
	}

	ensureScrubLayers(map, era);
	setEraLayerVisibility(map, era, false);

	return data.features?.length ?? 0;
}

async function loadEraSource(map: MapLibreMap, era: AtlasEra): Promise<number> {
	const url = `/data/borders-scrub/${era}.geojson`;
	const response = await fetch(url);
	if (!response.ok) throw new Error(`Failed to load scrub source ${era}: ${response.status}`);
	const buffer = await response.arrayBuffer();
	metrics.totalTransferBytes += buffer.byteLength;

	const parseStart = performance.now();
	const data = JSON.parse(new TextDecoder().decode(buffer)) as FeatureCollection;
	metrics.parseMs += performance.now() - parseStart;

	eraDataCache.set(era, data);
	return addEraSource(map, era, data);
}

async function loadScrubSources(map: MapLibreMap): Promise<void> {
	const indexResponse = await fetch('/data/borders-scrub/index.json');
	if (!indexResponse.ok) throw new Error(`Failed to load scrub index: ${indexResponse.status}`);
	metrics.totalTransferBytes += (await indexResponse.clone().arrayBuffer()).byteLength;
	scrubIndex = (await indexResponse.json()) as ScrubIndexFile;
	metrics.snapshotCount = scrubIndex.dates.length;

	let featureCount = 0;
	for (const era of ATLAS_ERAS) {
		featureCount += await loadEraSource(map, era);
		await idleSlice();
	}

	metrics.featureCount = featureCount;

	if (import.meta.env.DEV) {
		(globalThis as typeof globalThis & { __HE_SCRUB__?: unknown }).__HE_SCRUB__ = {
			getScrubSourceMetrics: getBorderScrubSourceMetrics,
			isBorderScrubSourceReady,
			getSnapshotIndexForDate,
			applyScrubSnapshotIndex
		};
	}
}

/**
 * Attach and background-load combined scrub sources (once per map).
 *
 * A fresh map instance (e.g. after client-side navigation teardown) is rebuilt
 * from the in-memory era cache when available — without it, `ready` state would
 * lie about a map that has no scrub sources and scrubbing would blank the globe.
 */
export function startBorderScrubSourceLoad(map: MapLibreMap): Promise<void> {
	if (attachedMap === map) {
		if (loadState === 'ready') return Promise.resolve();
		if (loadState === 'loading' && loadPromise) return loadPromise;
	}

	attachedMap = map;

	const beginLoad = (load: () => Promise<void>): Promise<void> => {
		loadState = 'loading';
		metrics.loadStartMs = performance.now();
		notify();
		loadPromise = load().then(() => {
			loadState = 'ready';
			metrics.readyAtMs = performance.now();
			notify();
		}).catch((error) => {
			loadState = 'error';
			loadError = error instanceof Error ? error.message : String(error);
			notify();
			console.error('Border scrub source load failed:', error);
		});
		return loadPromise;
	};

	if (scrubIndex && eraDataCache.size >= ATLAS_ERAS.length) {
		return beginLoad(async () => {
			let featureCount = 0;
			for (const era of ATLAS_ERAS) {
				const data = eraDataCache.get(era);
				if (!data) throw new Error(`Missing cached scrub source ${era}`);
				featureCount += addEraSource(map, era, data);
				await idleSlice();
			}
			metrics.featureCount = featureCount;
		});
	}

	return beginLoad(() => loadScrubSources(map));
}

function idleSlice(): Promise<void> {
	return new Promise<void>((resolve) => {
		if (typeof requestIdleCallback === 'function') {
			requestIdleCallback(() => resolve(), { timeout: 16 });
		} else {
			setTimeout(resolve, 0);
		}
	});
}

export function getSnapshotIndexForDate(activeDate: string): number | null {
	if (!scrubIndex) return null;
	const snapshotDate = queryBorderSnapshotDateForDate(activeDate);
	if (!snapshotDate) return null;
	const idx = scrubIndex.dateToIndex[snapshotDate];
	return typeof idx === 'number' ? idx : null;
}

export function isBorderScrubSourceReady(): boolean {
	return loadState === 'ready' && scrubIndex !== null;
}

export function getBorderScrubSourceLoadState(): ScrubSourceLoadState {
	return loadState;
}

export function getBorderScrubSourceMetrics(): ScrubSourceMetrics {
	return { ...metrics, state: loadState, error: loadError };
}

export function onBorderScrubSourceReady(listener: (m: ScrubSourceMetrics) => void): () => void {
	readyListeners.add(listener);
	if (loadState === 'ready') listener({ ...metrics });
	return () => readyListeners.delete(listener);
}

export function getSnapshotDateForIndex(index: number): string | null {
	return scrubIndex?.dates[index] ?? null;
}

/** Apply scrub filter — synchronous, no setData. Returns filter duration in ms. */
export function applyScrubSnapshotIndex(map: MapLibreMap, snapshotIndex: number): number {
	if (!scrubIndex) return 0;

	const era = eraForIndex(snapshotIndex);
	if (!era) return 0;

	const filter: FilterSpecification = ['==', ['get', 'si'], snapshotIndex];
	const start = performance.now();

	for (const e of ATLAS_ERAS) {
		const show = e === era;
		setEraLayerVisibility(map, e, show && scrubModeActive);
		if (!show) continue;
		for (const kind of ['fill', 'line', 'casing'] as const) {
			const id = layerId(e, kind);
			if (map.getLayer(id)) map.setFilter(id, filter);
		}
	}

	currentScrubIndex = snapshotIndex;
	const durationMs = performance.now() - start;
	perfMark('scrub-setFilter', { durationMs, meta: { snapshotIndex } });
	requestMapRender(map);
	return durationMs;
}

export function enterScrubDisplayMode(map: MapLibreMap): void {
	scrubModeActive = true;
	setFullLayersVisibility(map, false);
	if (currentScrubIndex !== null) {
		const era = eraForIndex(currentScrubIndex);
		if (era) setEraLayerVisibility(map, era, true);
	}
}

export function exitScrubDisplayMode(map: MapLibreMap): void {
	scrubModeActive = false;
	setAllScrubLayersVisibility(map, false);
	setFullLayersVisibility(map, true);
	currentScrubIndex = null;
}

export function destroyBorderScrubSource(map: MapLibreMap): void {
	for (const era of ATLAS_ERAS) {
		for (const kind of ['line', 'fill', 'casing'] as const) {
			const id = layerId(era, kind);
			if (map.getLayer(id)) map.removeLayer(id);
		}
		const sid = sourceId(era);
		if (map.getSource(sid)) map.removeSource(sid);
	}
	scrubModeActive = false;
	currentScrubIndex = null;
	if (attachedMap === map) {
		attachedMap = null;
		loadPromise = null;
	}
}

/** Test helpers */
export function __setScrubIndexForTest(index: ScrubIndexFile): void {
	scrubIndex = index;
	loadState = 'ready';
	metrics.snapshotCount = index.dates.length;
	metrics.readyAtMs = performance.now();
}

export function __resetScrubSourceForTest(): void {
	scrubIndex = null;
	loadState = 'idle';
	loadError = null;
	loadPromise = null;
	attachedMap = null;
	eraDataCache.clear();
	scrubModeActive = false;
	currentScrubIndex = null;
	metrics.totalTransferBytes = 0;
	metrics.loadStartMs = null;
	metrics.readyAtMs = null;
	metrics.parseMs = 0;
	metrics.featureCount = 0;
	metrics.snapshotCount = 0;
}
