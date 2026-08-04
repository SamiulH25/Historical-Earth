import type { Polygon, MultiPolygon } from 'geojson';
import { nearestPointOnLine, polygonToLine as turfPolygonToLine, booleanPointInPolygon, point } from '@turf/turf';
import { WAR_THEATER_ARTIFACT_VERSION } from '../../../src/lib/war/model.js';
import type {
	LonLat,
	TheaterBBox,
	WarBorderPatchRef,
	WarControlArea,
	WarFront,
	WarKeyframe,
	WarSide,
	WarTheaterArtifact
} from '../../../src/lib/war/model.js';
import { warTheaterArtifactSchema } from '../../../src/lib/schemas/warTheater.js';
import type { ControlAreaAuthoring, WarFrontOverrideSpec } from './adapters.js';
import {
	FRONT_RESAMPLE_COUNT,
	RING_RESAMPLE_COUNT,
	alignVertexCorrespondence,
	extractRings,
	resampleFrontLine,
	resampleRing
} from './geometry.js';
import {
	DEFAULT_SIDE_PRIORITY,
	type RawControlArea,
	deriveFronts,
	matchCorrespondence,
	matchFrontCorrespondence,
	consolidateFrontsByRegion,
	resolveBelligerentOverlaps,
	partitionControlAreas,
	isEmptyGeometry
} from './overlap.js';
import { buildTheaterLandMask, clipToMask } from './land-mask.js';
import { bboxNorthwest, clipToTheater } from './theater.js';

export interface WarControlKeyframeAuthoring {
	date: string;
	label?: string;
	areas: ControlAreaAuthoring[];
	frontOverrides?: WarFrontOverrideSpec[];
	borderPatch?: WarBorderPatchRef;
}

export interface BuildWarTheaterV2Input {
	warId: string;
	name: string;
	dateRange: { from: string; to: string };
	theater: { bbox: TheaterBBox; label?: string };
	sides: WarSide[];
	phases: WarTheaterArtifact['phases'];
	stepDays?: number;
	battleEntityIds?: string[];
	keyframes: WarControlKeyframeAuthoring[];
	sidePriority?: readonly string[];
}

function ensureRingClosed(ring: LonLat[]): LonLat[] {
	if (ring.length < 2) return ring;
	const closed = ring.map((coord) => [...coord] as LonLat);
	closed[closed.length - 1] = [...closed[0]!];
	return closed;
}

function snapToBoundary(coord: LonLat, geometry: Polygon | MultiPolygon): LonLat {
	try {
		const boundary = turfPolygonToLine({ type: 'Feature', properties: {}, geometry });
		const features = boundary.type === 'FeatureCollection' ? boundary.features : [boundary];
		let best: LonLat = coord;
		let bestDist = Number.POSITIVE_INFINITY;
		for (const feature of features) {
			if (feature.geometry?.type !== 'LineString') continue;
			const nearest = nearestPointOnLine(feature, coord);
			const candidate = nearest.geometry.coordinates as LonLat;
			const dx = candidate[0] - coord[0];
			const dy = candidate[1] - coord[1];
			const dist = dx * dx + dy * dy;
			if (dist < bestDist) {
				bestDist = dist;
				best = candidate;
			}
		}
		return best;
	} catch {
		return coord;
	}
}

function snapFrontToBoundaries(
	line: LonLat[],
	sideA: Polygon | MultiPolygon,
	sideB: Polygon | MultiPolygon
): LonLat[] {
	if (line.length < 2) return line;
	const snapped = [...line];
	snapped[0] = snapToBoundary(snapToBoundary(snapped[0]!, sideA), sideB);
	snapped[snapped.length - 1] = snapToBoundary(
		snapToBoundary(snapped[snapped.length - 1]!, sideA),
		sideB
	);
	return snapped;
}

function nearestLandPoint(coord: LonLat, landMask: Polygon | MultiPolygon): LonLat {
	try {
		const boundary = turfPolygonToLine({ type: 'Feature', properties: {}, geometry: landMask });
		const features = boundary.type === 'FeatureCollection' ? boundary.features : [boundary];
		let best: LonLat = coord;
		let bestDist = Number.POSITIVE_INFINITY;
		for (const feature of features) {
			if (feature.geometry?.type !== 'LineString') continue;
			const nearest = nearestPointOnLine(feature, coord);
			const candidate = nearest.geometry.coordinates as LonLat;
			const dx = candidate[0] - coord[0];
			const dy = candidate[1] - coord[1];
			const dist = dx * dx + dy * dy;
			if (dist < bestDist) {
				bestDist = dist;
				best = candidate;
			}
		}
		return best;
	} catch {
		return coord;
	}
}

function snapRingToLand(ring: LonLat[], landMask: Polygon | MultiPolygon): LonLat[] {
	return ring.map((coord) => {
		try {
			if (booleanPointInPolygon(point(coord), landMask)) return coord;
		} catch {
			/* fall through */
		}
		return nearestLandPoint(coord, landMask);
	});
}

function toControlAreas(
	raw: RawControlArea[],
	ringCount: number,
	landMask: Polygon | MultiPolygon
): WarControlArea[] {
	return raw.flatMap((area) => {
		let geometry = clipToMask(area.geometry, landMask) ?? area.geometry;
		if (isEmptyGeometry(geometry)) return [];
		const clippedAgain = clipToMask(geometry, landMask);
		if (clippedAgain && !isEmptyGeometry(clippedAgain)) geometry = clippedAgain;

		const rings = extractRings(geometry)
			.map((ring) =>
				ensureRingClosed(snapRingToLand(resampleRing(ring.outer, ringCount), landMask))
			)
			.filter((ring) => ring.length >= 4);
		if (rings.length === 0) return [];
		return [{
			id: area.id,
			side: area.side,
			rings,
			holes: undefined
		}];
	});
}

function toFrontAreas(
	fronts: ReturnType<typeof deriveFronts>,
	bbox: TheaterBBox,
	frontCount: number,
	unclippedBySide: Map<string, Polygon | MultiPolygon>
): WarFront[] {
	const nw = bboxNorthwest(bbox);
	return fronts.map((front) => {
		const resampled = resampleFrontLine(front.line, frontCount, nw);
		const geomA = unclippedBySide.get(front.sides[0]);
		const geomB = unclippedBySide.get(front.sides[1]);
		const samples =
			geomA && geomB ? snapFrontToBoundaries(resampled, geomA, geomB) : resampled;
		return {
			id: front.id,
			sides: front.sides,
			samples
		};
	});
}

function toFrontOverrides(
	overrides: WarFrontOverrideSpec[] | undefined,
	bbox: TheaterBBox,
	frontCount: number
): WarFront[] | undefined {
	if (!overrides?.length) return undefined;
	const nw = bboxNorthwest(bbox);
	return overrides.map((override) => ({
		id: override.id,
		sides: override.sides,
		samples: resampleFrontLine(override.line, frontCount, nw)
	}));
}

function processKeyframe(
	authoring: WarControlKeyframeAuthoring,
	theaterBbox: TheaterBBox,
	sides: WarSide[],
	sidePriority: readonly string[]
): {
	raw: RawControlArea[];
	keyframe: Omit<WarKeyframe, 'morph'>;
	matchGeometries: RawControlArea[];
} {
	const landMaskRaw = buildTheaterLandMask(theaterBbox, authoring.date);
	const landMask = clipToTheater(landMaskRaw, theaterBbox) ?? landMaskRaw;
	const opposes = new Map(sides.map((side) => [side.id, new Set(side.opposes)]));

	const draft: RawControlArea[] = authoring.areas.map((area, index) => ({
		id: `${area.side}-${index}`,
		side: area.side,
		geometry: area.geometry,
		polityIds: area.polityIds
	}));

	const resolved = resolveBelligerentOverlaps(draft, sidePriority);

	const clipped = resolved
		.map((area) => {
			let geometry = clipToMask(area.geometry, landMask);
			if (!geometry || isEmptyGeometry(geometry)) {
				geometry = clipToTheater(area.geometry, theaterBbox);
			}
			if (!geometry || isEmptyGeometry(geometry)) return null;
			geometry = clipToMask(geometry, landMask) ?? geometry;
			return { ...area, geometry };
		})
		.filter((area): area is RawControlArea => area !== null);

	const outputControl = partitionControlAreas(
		resolveBelligerentOverlaps(clipped, sidePriority),
		landMask
	);
	const activeSides = new Set(outputControl.map((area) => area.side));
	const belligerentsForFronts = resolved;
	const polygonFronts = consolidateFrontsByRegion(
		deriveFronts(belligerentsForFronts, opposes, landMask, undefined, theaterBbox)
	).filter((front) => activeSides.has(front.sides[0]) && activeSides.has(front.sides[1]));

	const frontOverrides = toFrontOverrides(authoring.frontOverrides, theaterBbox, FRONT_RESAMPLE_COUNT);
	const fronts = frontOverrides ?? toFrontAreas(
		polygonFronts,
		theaterBbox,
		FRONT_RESAMPLE_COUNT,
		new Map(belligerentsForFronts.map((area) => [area.side, area.geometry] as const))
	);

	return {
		raw: outputControl,
		matchGeometries: outputControl,
		keyframe: {
			date: authoring.date,
			label: authoring.label,
			control: toControlAreas(outputControl, RING_RESAMPLE_COUNT, landMask),
			fronts,
			frontOverrides,
			borderPatch: authoring.borderPatch
		}
	};
}

export function buildWarTheaterArtifact(input: BuildWarTheaterV2Input): WarTheaterArtifact {
	const sidePriority = input.sidePriority ?? DEFAULT_SIDE_PRIORITY;
	const processed = input.keyframes.map((keyframe) =>
		processKeyframe(keyframe, input.theater.bbox, input.sides, sidePriority)
	);

	const keyframes: WarKeyframe[] = processed.map((entry) => entry.keyframe);

	for (let i = 0; i < processed.length - 1; i++) {
		const current = processed[i]!;
		const next = processed[i + 1]!;
		const controlMatches = matchCorrespondence(current.matchGeometries, next.matchGeometries, {
			sameSideOnly: true
		});
		const frontMatches = matchFrontCorrespondence(current.keyframe.fronts, next.keyframe.fronts);

		const morph = {
			control: Object.fromEntries(controlMatches.map((m) => [m.fromId, m.toId])),
			fronts: Object.fromEntries(frontMatches.map((m) => [m.fromId, m.toId]))
		};
		keyframes[i] = {
			...keyframes[i]!,
			morph
		};

		for (const match of controlMatches) {
			const fromAreas = keyframes[i]!.control.filter(
				(c) => c.id === match.fromId || c.id.startsWith(`${match.fromId}-`)
			);
			const toAreas = keyframes[i + 1]!.control.filter(
				(c) => c.id === match.toId || c.id.startsWith(`${match.toId}-`)
			);
			if (fromAreas.length !== 1 || toAreas.length !== 1) continue;
			const fromRing = fromAreas[0]!.rings[0]!;
			const toRing = toAreas[0]!.rings[0]!;
			toAreas[0]!.rings[0] = ensureRingClosed(alignVertexCorrespondence(fromRing, toRing));
		}
		for (const match of frontMatches) {
			const fromFront = keyframes[i]!.fronts.find((f) => f.id === match.fromId);
			const toFront = keyframes[i + 1]!.fronts.find((f) => f.id === match.toId);
			if (!fromFront || !toFront) continue;
			toFront.samples = alignVertexCorrespondence(fromFront.samples, toFront.samples);
		}
	}

	const artifact: WarTheaterArtifact = {
		version: WAR_THEATER_ARTIFACT_VERSION,
		warId: input.warId,
		name: input.name,
		dateRange: input.dateRange,
		theater: input.theater,
		sides: input.sides,
		phases: input.phases,
		stepDays: input.stepDays,
		battleEntityIds: input.battleEntityIds,
		resampleCounts: { front: FRONT_RESAMPLE_COUNT, ring: RING_RESAMPLE_COUNT },
		keyframes
	};

	return warTheaterArtifactSchema.parse(artifact);
}

/** @deprecated Use buildWarTheaterArtifact */
export const buildWarTheaterArtifactV2 = buildWarTheaterArtifact;

export function ringsFromGeometry(geometry: Polygon | MultiPolygon): LonLat[][] {
	return extractRings(geometry).map((r) => r.outer);
}
