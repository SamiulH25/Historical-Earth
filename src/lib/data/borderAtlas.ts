import type { FeatureCollection } from 'geojson';
import { LruCache } from '$lib/data/lruCache';
import {
	type AtlasEra,
	type BorderAtlasChunk,
	type CompactPolity,
	ATLAS_ERAS,
	decodeAtlasSnapshot,
	eraForSnapshotDate
} from './borderAtlasSchema';
import type { AtlasWorkerResponse } from './borderAtlas.worker';

export type AtlasLoadState = 'idle' | 'loading' | 'ready' | 'error';

export type AtlasLoadMetrics = {
	state: AtlasLoadState;
	loadedEras: AtlasEra[];
	totalTransferBytes: number;
	totalParseMs: number;
	readyAt: number | null;
	error: string | null;
	snapshotCount: number;
};

const DECODED_CACHE_MAX = 32;

let loadState: AtlasLoadState = 'idle';
let loadError: string | null = null;
let loadPromise: Promise<void> | null = null;
let worker: Worker | null = null;

const compactByDate = new Map<string, CompactPolity[]>();
const decodedCache = new LruCache<string, FeatureCollection>(DECODED_CACHE_MAX);
const loadedEras = new Set<AtlasEra>();

const metrics: AtlasLoadMetrics = {
	state: 'idle',
	loadedEras: [],
	totalTransferBytes: 0,
	totalParseMs: 0,
	readyAt: null,
	error: null,
	snapshotCount: 0
};

const readyListeners = new Set<(metrics: AtlasLoadMetrics) => void>();

function notifyReady(): void {
	metrics.state = loadState;
	metrics.loadedEras = [...loadedEras];
	metrics.error = loadError;
	for (const listener of readyListeners) {
		listener({ ...metrics });
	}
}

function mergeChunk(chunk: BorderAtlasChunk): void {
	for (const date of chunk.dates) {
		const polities = chunk.snapshots[date];
		if (polities) compactByDate.set(date, polities);
	}
	loadedEras.add(chunk.era as AtlasEra);
	metrics.snapshotCount = compactByDate.size;
}

function ingestWorkerMessage(message: AtlasWorkerResponse): void {
	if (message.type === 'chunk') {
		mergeChunk(message.chunk);
		metrics.totalParseMs += message.parseMs;
		metrics.totalTransferBytes += message.transferBytes;
		notifyReady();
		return;
	}

	if (message.type === 'ready') {
		loadState = 'ready';
		metrics.totalParseMs = message.totalParseMs;
		metrics.totalTransferBytes = message.totalTransferBytes;
		metrics.snapshotCount = message.snapshotCount;
		metrics.readyAt = performance.now();
		notifyReady();
		return;
	}

	loadState = 'error';
	loadError = message.message;
	notifyReady();
}

async function loadAtlasOnMainThread(): Promise<void> {
	loadState = 'loading';
	notifyReady();

	const loadStart = performance.now();

	for (const era of ATLAS_ERAS) {
		const response = await fetch(`/data/borders-atlas/${era}.json`);
		if (!response.ok) {
			throw new Error(`Failed to load atlas chunk ${era}: ${response.status}`);
		}
		const buffer = await response.arrayBuffer();
		metrics.totalTransferBytes += buffer.byteLength;

		const parseStart = performance.now();
		const chunk = JSON.parse(new TextDecoder().decode(buffer)) as BorderAtlasChunk;
		mergeChunk(chunk);
		metrics.totalParseMs += performance.now() - parseStart;

		notifyReady();
		await new Promise<void>((resolve) => {
			if (typeof requestIdleCallback === 'function') {
				requestIdleCallback(() => resolve(), { timeout: 50 });
			} else {
				setTimeout(resolve, 0);
			}
		});
	}

	loadState = 'ready';
	metrics.readyAt = performance.now();
	metrics.totalParseMs = performance.now() - loadStart;
	notifyReady();
}

async function loadAtlasWithWorker(): Promise<void> {
	loadState = 'loading';
	notifyReady();

	return new Promise<void>((resolve, reject) => {
		try {
			worker = new Worker(new URL('./borderAtlas.worker.ts', import.meta.url), {
				type: 'module'
			});
		} catch {
			void loadAtlasOnMainThread().then(resolve, reject);
			return;
		}

		worker.onmessage = (event: MessageEvent<AtlasWorkerResponse>) => {
			ingestWorkerMessage(event.data);
			if (event.data.type === 'ready') {
				worker?.terminate();
				worker = null;
				resolve();
			} else if (event.data.type === 'error') {
				worker?.terminate();
				worker = null;
				reject(new Error(event.data.message));
			}
		};

		worker.onerror = (error) => {
			worker?.terminate();
			worker = null;
			void loadAtlasOnMainThread().then(resolve, reject);
			console.warn('Atlas worker failed, falling back to main-thread load:', error);
		};

		worker.postMessage({ type: 'load' });
	});
}

/** Start background atlas preload (call once after data store init). */
export function startBorderAtlasPreload(): Promise<void> {
	if (import.meta.env.DEV) {
		(globalThis as typeof globalThis & {
			__HE_ATLAS__?: {
				getBorderAtlasLoadState: typeof getBorderAtlasLoadState;
				getBorderAtlasMetrics: typeof getBorderAtlasMetrics;
				isBorderAtlasReady: typeof isBorderAtlasReady;
			};
		}).__HE_ATLAS__ = {
			getBorderAtlasLoadState,
			getBorderAtlasMetrics,
			isBorderAtlasReady
		};
	}

	if (loadState === 'ready') return Promise.resolve();
	if (loadPromise) return loadPromise;

	loadPromise = (async () => {
		try {
			if (typeof Worker !== 'undefined') {
				await loadAtlasWithWorker();
			} else {
				await loadAtlasOnMainThread();
			}
		} catch (error) {
			loadState = 'error';
			loadError = error instanceof Error ? error.message : String(error);
			notifyReady();
			console.error('Border atlas preload failed:', error);
		}
	})();

	return loadPromise;
}

export function isBorderAtlasReady(): boolean {
	return loadState === 'ready';
}

export function getBorderAtlasLoadState(): AtlasLoadState {
	return loadState;
}

export function getBorderAtlasMetrics(): AtlasLoadMetrics {
	return { ...metrics, loadedEras: [...loadedEras], state: loadState, error: loadError };
}

export function onBorderAtlasReady(listener: (metrics: AtlasLoadMetrics) => void): () => void {
	readyListeners.add(listener);
	if (loadState === 'ready') listener({ ...metrics });
	return () => readyListeners.delete(listener);
}

export function hasAtlasSnapshot(snapshotDate: string): boolean {
	return compactByDate.has(snapshotDate);
}

/** Synchronous decode from preloaded compact data — target <10ms p95. */
export function getAtlasBorderData(snapshotDate: string): FeatureCollection | null {
	const compact = compactByDate.get(snapshotDate);
	if (!compact) return null;

	const cached = decodedCache.get(snapshotDate);
	if (cached) return cached;

	const decoded = decodeAtlasSnapshot(snapshotDate, compact);
	decodedCache.set(snapshotDate, decoded);
	return decoded;
}

/** For tests — inject compact snapshot data. */
export function __setAtlasSnapshotForTest(
	snapshotDate: string,
	polities: CompactPolity[]
): void {
	compactByDate.set(snapshotDate, polities);
	loadState = 'ready';
	metrics.snapshotCount = compactByDate.size;
	metrics.readyAt = performance.now();
}

/** For tests — reset atlas state. */
export function __resetAtlasForTest(): void {
	compactByDate.clear();
	decodedCache.clear();
	loadedEras.clear();
	loadState = 'idle';
	loadError = null;
	loadPromise = null;
	metrics.totalTransferBytes = 0;
	metrics.totalParseMs = 0;
	metrics.readyAt = null;
	metrics.snapshotCount = 0;
	worker?.terminate();
	worker = null;
}

/** Await atlas readiness — prioritizes load on pointerdown if not yet started. */
export async function ensureAtlasReady(timeoutMs = 5000): Promise<boolean> {
	if (isBorderAtlasReady()) return true;
	const preload = startBorderAtlasPreload();
	const deadline = performance.now() + timeoutMs;

	while (performance.now() < deadline) {
		if (isBorderAtlasReady()) return true;
		if (getBorderAtlasLoadState() === 'error') return false;
		await Promise.race([preload, new Promise((r) => setTimeout(r, 16))]);
	}

	return isBorderAtlasReady();
}

export function eraForDate(snapshotDate: string): AtlasEra {
	return eraForSnapshotDate(snapshotDate);
}
