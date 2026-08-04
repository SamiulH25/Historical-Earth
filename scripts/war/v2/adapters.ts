import type { Polygon, MultiPolygon } from 'geojson';
import type {
	LonLat,
	TheaterBBox,
	WarBorderPatchRef,
	WarPhase,
	WarSide
} from '../../../src/lib/war/model.js';

/** Resolved control polygon ready for the derive pipeline. */
export interface ControlAreaAuthoring {
	side: string;
	polityIds?: string[];
	geometry: Polygon | MultiPolygon;
}

export interface AdapterContext {
	date: string;
	theaterBbox: TheaterBBox;
	sides: WarSide[];
}

/** Classify a border polity code into a war side id, or null to skip. */
export type BorderClassifier = (polityCode: string, date: string) => string | null;

/** Explicit polygon control areas authored directly. */
export interface ExplicitControlSource {
	type: 'explicit';
	areas: ControlAreaAuthoring[];
}

/**
 * Build control areas from border snapshot polygons using a classifier function.
 * Used by WW2 and similar wars seeded from historical border data.
 */
export interface BorderClassificationSource {
	type: 'border-classification';
	/** When omitted, uses the keyframe date with nearest snapshot lookup. */
	snapshotDate?: string;
	classify: BorderClassifier;
	/** Optional custom builder when classifier alone is insufficient (e.g. front-line cuts). */
	buildAreas?: (date: string, ctx: AdapterContext) => ControlAreaAuthoring[];
}

/**
 * Future map-trace pipeline hook — traced polygons keyed by trace id.
 * The runtime builder resolves these via an injected MaptraceAdapter.
 */
export interface MaptraceControlSource {
	type: 'maptrace';
	traceId: string;
	/** Side id each traced polygon belongs to. */
	assignments: Array<{ polygonId: string; side: string }>;
}

export interface CustomControlSource {
	type: 'custom';
	resolve: (ctx: AdapterContext) => ControlAreaAuthoring[];
}

export type ControlAreaSource =
	| ExplicitControlSource
	| BorderClassificationSource
	| MaptraceControlSource
	| CustomControlSource;

/** Pluggable map-trace resolver for future image-tracing pipeline integration. */
export interface MaptraceAdapter {
	resolve(
		source: MaptraceControlSource,
		ctx: AdapterContext
	): Promise<ControlAreaAuthoring[]> | ControlAreaAuthoring[];
}

let maptraceAdapter: MaptraceAdapter | null = null;

export function registerMaptraceAdapter(adapter: MaptraceAdapter): void {
	maptraceAdapter = adapter;
}

export function clearMaptraceAdapter(): void {
	maptraceAdapter = null;
}

export interface WarFrontOverrideSpec {
	id: string;
	sides: [string, string];
	line: LonLat[];
}

export interface WarKeyframeSpec {
	date: string;
	label?: string;
	control: ControlAreaSource;
	frontOverrides?: WarFrontOverrideSpec[];
	borderPatch?: WarBorderPatchRef;
}

export interface WarSpec {
	warId: string;
	name: string;
	dateRange: { from: string; to: string };
	theater: { bbox: TheaterBBox; label?: string };
	sides: WarSide[];
	phases: WarPhase[];
	stepDays?: number;
	battleEntityIds?: string[];
	keyframes: WarKeyframeSpec[];
	sidePriority?: readonly string[];
}

export function resolveControlAreas(
	source: ControlAreaSource,
	ctx: AdapterContext
): ControlAreaAuthoring[] {
	switch (source.type) {
		case 'explicit':
			return source.areas;
		case 'border-classification':
			if (source.buildAreas) return source.buildAreas(ctx.date, ctx);
			throw new Error(
				'border-classification source requires buildAreas — provide a custom builder for this war'
			);
		case 'maptrace': {
			if (!maptraceAdapter) {
				throw new Error(
					`maptrace source ${source.traceId} requires a registered MaptraceAdapter`
				);
			}
			const resolved = maptraceAdapter.resolve(source, ctx);
			if (resolved instanceof Promise) {
				throw new Error('maptrace adapter returned a Promise — use buildWarTheaterArtifactV2Async');
			}
			return resolved;
		}
		case 'custom':
			return source.resolve(ctx);
	}
}

export async function resolveControlAreasAsync(
	source: ControlAreaSource,
	ctx: AdapterContext
): Promise<ControlAreaAuthoring[]> {
	if (source.type === 'maptrace') {
		if (!maptraceAdapter) {
			throw new Error(
				`maptrace source ${source.traceId} requires a registered MaptraceAdapter`
			);
		}
		return maptraceAdapter.resolve(source, ctx);
	}
	return resolveControlAreas(source, ctx);
}
