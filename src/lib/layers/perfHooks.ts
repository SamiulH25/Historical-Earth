/** DEV-only timeline performance instrumentation. */

export type PerfPhase =
	| 'scheduler-queue'
	| 'scheduler-start'
	| 'scheduler-end'
	| 'resolve-snapshot-date'
	| 'fetch-start'
	| 'fetch-end'
	| 'preview-fetch-start'
	| 'preview-fetch-end'
	| 'preview-enrich'
	| 'preview-setData'
	| 'preview-setData-throttled'
	| 'scrub-setFilter'
	| 'enrich'
	| 'labels'
	| 'pickables'
	| 'setData'
	| 'setData-throttled'
	| 'release-flush';

export type PerfSnapshot = {
	requestedDate: string | null;
	resolvedSnapshotDate: string | null;
	displayedSnapshotDate: string | null;
	displayQuality: 'scrub-filter' | 'preview' | 'full' | null;
	schedulerPending: string | null;
	schedulerInFlight: boolean;
	borderFeatureCount: number | null;
	borderFranceCount: number | null;
	borderLabelCount: number | null;
	activeWarIds: string[] | null;
	warInterpolationT: number | null;
	warKeyframeA: string | null;
	warKeyframeB: string | null;
	warControlCount: number | null;
	warFrontCount: number | null;
};

export type PerfEvent = {
	phase: PerfPhase;
	timestamp: number;
	durationMs?: number;
	date?: string;
	snapshotDate?: string;
	meta?: Record<string, unknown>;
};

type PerfApi = {
	mark(phase: PerfPhase, opts?: { durationMs?: number; date?: string; snapshotDate?: string; meta?: Record<string, unknown> }): void;
	getEvents(): PerfEvent[];
	clear(): void;
	getSnapshot(): PerfSnapshot;
	setSnapshot(patch: Partial<PerfSnapshot>): void;
};

const MAX_EVENTS = 2000;

function createPerfApi(): PerfApi {
	const events: PerfEvent[] = [];
	let snapshot: PerfSnapshot = {
		requestedDate: null,
		resolvedSnapshotDate: null,
		displayedSnapshotDate: null,
		displayQuality: null,
		schedulerPending: null,
		schedulerInFlight: false,
		borderFeatureCount: null,
		borderFranceCount: null,
		borderLabelCount: null,
		activeWarIds: null,
		warInterpolationT: null,
		warKeyframeA: null,
		warKeyframeB: null,
		warControlCount: null,
		warFrontCount: null
	};

	return {
		mark(phase, opts = {}) {
			const event: PerfEvent = {
				phase,
				timestamp: performance.now(),
				...opts
			};
			events.push(event);
			if (events.length > MAX_EVENTS) events.shift();
		},
		getEvents() {
			return [...events];
		},
		clear() {
			events.length = 0;
		},
		getSnapshot() {
			return { ...snapshot };
		},
		setSnapshot(patch) {
			snapshot = { ...snapshot, ...patch };
		}
	};
}

let perfApi: PerfApi | null = null;

export function getPerfHooks(): PerfApi | null {
	if (!import.meta.env.DEV) return null;
	if (!perfApi) {
		perfApi = createPerfApi();
		(globalThis as typeof globalThis & { __HE_PERF__?: PerfApi }).__HE_PERF__ = perfApi;
	}
	return perfApi;
}

export function perfMark(
	phase: PerfPhase,
	opts?: { durationMs?: number; date?: string; snapshotDate?: string; meta?: Record<string, unknown> }
): void {
	const hooks = getPerfHooks();
	if (hooks) hooks.mark(phase, opts);
}

export function perfSetSnapshot(patch: Partial<PerfSnapshot>): void {
	const hooks = getPerfHooks();
	if (hooks) hooks.setSnapshot(patch);
}
