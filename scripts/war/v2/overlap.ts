import type { Polygon, MultiPolygon } from 'geojson';
import {
	area,
	bbox,
	difference,
	intersect,
	lineIntersect,
	lineOverlap,
	lineString,
	polygonToLine,
	union,
	type Feature,
	type MultiLineString,
	type LineString
} from '@turf/turf';
import type { LonLat } from '../../../src/lib/war/model.js';
import { positionsToLonLat } from './geometry.js';

export interface RawControlArea {
	id: string;
	side: string;
	geometry: Polygon | MultiPolygon;
	polityIds?: string[];
}

export interface DerivedFront {
	id: string;
	sides: [string, string];
	line: LonLat[];
}

/** Side priority ascending — later entries win overlapping area (neutral < allies < axis). */
export const DEFAULT_SIDE_PRIORITY = ['neutral', 'allies', 'axis'] as const;

export function resolveControlOverlaps(
	areas: RawControlArea[],
	priority: readonly string[] = DEFAULT_SIDE_PRIORITY
): RawControlArea[] {
	const rank = new Map(priority.map((side, index) => [side, index]));
	const sorted = [...areas].sort(
		(a, b) => (rank.get(b.side) ?? -1) - (rank.get(a.side) ?? -1)
	);

	const resolved: RawControlArea[] = [];
	for (const current of sorted) {
		let geom = current.geometry;
		for (const existing of resolved) {
			const overlap = safeIntersect(geom, existing.geometry);
			if (!overlap || isEmptyGeometry(overlap)) continue;
			const clipped = safeDifference(geom, existing.geometry);
			if (!clipped) continue;
			if (isEmptyGeometry(clipped)) {
				geom = { type: 'Polygon', coordinates: [] };
				break;
			}
			geom = clipped;
		}
		if (!geom || isEmptyGeometry(geom)) continue;
		resolved.push({ ...current, geometry: geom });
	}
	return resolved.sort(
		(a, b) => (rank.get(a.side) ?? -1) - (rank.get(b.side) ?? -1)
	);
}

export function isEmptyGeometry(geometry: Polygon | MultiPolygon): boolean {
	if (geometry.type === 'Polygon') {
		return geometry.coordinates.length === 0 || geometry.coordinates[0]!.length < 4;
	}
	return geometry.coordinates.length === 0;
}

function asFeature(geometry: Polygon | MultiPolygon): Feature<Polygon | MultiPolygon> {
	return { type: 'Feature', properties: {}, geometry };
}

function safeIntersect(
	a: Polygon | MultiPolygon,
	b: Polygon | MultiPolygon
): Polygon | MultiPolygon | null {
	try {
		const result = intersect(featureCollectionPair(a, b));
		if (!result?.geometry) return null;
		if (result.geometry.type !== 'Polygon' && result.geometry.type !== 'MultiPolygon') return null;
		return result.geometry;
	} catch {
		return null;
	}
}

function safeDifference(
	a: Polygon | MultiPolygon,
	b: Polygon | MultiPolygon
): Polygon | MultiPolygon | null {
	try {
		const result = difference({
			type: 'FeatureCollection',
			features: [
				{ type: 'Feature', properties: {}, geometry: a },
				{ type: 'Feature', properties: {}, geometry: b }
			]
		});
		if (!result?.geometry) return null;
		if (result.geometry.type === 'Polygon' || result.geometry.type === 'MultiPolygon') {
			return result.geometry;
		}
	} catch {
		return null;
	}
	return null;
}

/** Belligerent-only partition — neutral is derived at runtime, not emitted. */
export function partitionControlAreas(
	areas: RawControlArea[],
	_landMask: Polygon | MultiPolygon
): RawControlArea[] {
	const axis = areas.find((area) => area.side === 'axis');
	const allies = areas.find((area) => area.side === 'allies');
	const partitioned: RawControlArea[] = [];
	if (axis) partitioned.push({ ...axis, id: 'axis-0' });
	if (allies) partitioned.push({ ...allies, id: 'allies-0' });
	return partitioned.length > 0 ? partitioned : areas.filter((a) => a.side !== 'neutral');
}

function featureCollectionPair(a: Polygon | MultiPolygon, b: Polygon | MultiPolygon) {
	return {
		type: 'FeatureCollection' as const,
		features: [asFeature(a), asFeature(b)]
	};
}

export function mergeGeometries(geometries: (Polygon | MultiPolygon)[]): Polygon | MultiPolygon | null {
	const valid = geometries.filter((g) => !isEmptyGeometry(g));
	if (valid.length === 0) return null;
	if (valid.length === 1) return valid[0]!;
	let merged: Feature<Polygon | MultiPolygon> = asFeature(valid[0]!);
	for (let i = 1; i < valid.length; i++) {
		try {
			const next = union({ type: 'FeatureCollection', features: [merged, asFeature(valid[i]!)] });
			if (next?.geometry && (next.geometry.type === 'Polygon' || next.geometry.type === 'MultiPolygon')) {
				merged = next as Feature<Polygon | MultiPolygon>;
			}
		} catch {
			/* keep partial merge */
		}
	}
	return merged.geometry;
}

function sideOpposes(sideA: string, sideB: string, opposes: Map<string, Set<string>>): boolean {
	return opposes.get(sideA)?.has(sideB) ?? false;
}

function boundaryLines(geometry: Polygon | MultiPolygon): Feature<LineString>[] {
	try {
		const line = polygonToLine(asFeature(geometry));
		if (!line) return [];
		const features =
			line.type === 'FeatureCollection'
				? line.features
				: [line as Feature<LineString | MultiLineString>];
		const lines: Feature<LineString>[] = [];
		for (const feature of features) {
			if (!feature.geometry) continue;
			if (feature.geometry.type === 'LineString') {
				lines.push(feature as Feature<LineString>);
			} else if (feature.geometry.type === 'MultiLineString') {
				for (const coords of feature.geometry.coordinates) {
					lines.push({
						type: 'Feature',
						properties: {},
						geometry: { type: 'LineString', coordinates: coords }
					});
				}
			}
		}
		return lines;
	} catch {
		return [];
	}
}

function linesFromFeature(feature: Feature<LineString>): LonLat[][] {
	return [positionsToLonLat(feature.geometry.coordinates)];
}

const MIN_FRONT_KM = 40;

function decomposeToPolygons(areas: RawControlArea[]): RawControlArea[] {
	const result: RawControlArea[] = [];
	for (const area of areas) {
		if (area.geometry.type === 'Polygon') {
			if (!isEmptyGeometry(area.geometry)) result.push(area);
			continue;
		}
		for (let i = 0; i < area.geometry.coordinates.length; i++) {
			const polygon: Polygon = { type: 'Polygon', coordinates: area.geometry.coordinates[i]! };
			if (isEmptyGeometry(polygon)) continue;
			result.push({ ...area, id: `${area.id}-p${i}`, geometry: polygon });
		}
	}
	return result;
}

export function mergeAreasBySide(areas: RawControlArea[]): RawControlArea[] {
	const bySide = new Map<string, (Polygon | MultiPolygon)[]>();
	for (const area of areas) {
		const list = bySide.get(area.side) ?? [];
		list.push(area.geometry);
		bySide.set(area.side, list);
	}
	const merged: RawControlArea[] = [];
	for (const [side, geoms] of bySide) {
		const geometry = mergeGeometries(geoms);
		if (!geometry || isEmptyGeometry(geometry)) continue;
		merged.push({ id: `${side}-0`, side, geometry });
	}
	return merged;
}

/** Decompose MultiPolygons, resolve overlaps per polygon, merge back per side. */
export function resolveBelligerentOverlaps(
	areas: RawControlArea[],
	priority: readonly string[] = DEFAULT_SIDE_PRIORITY
): RawControlArea[] {
	const decomposed = decomposeToPolygons(areas.filter((a) => a.side !== 'neutral'));
	const resolved = resolveControlOverlaps(decomposed, priority);
	return mergeAreasBySide(resolved);
}

export function deriveFronts(
	areas: RawControlArea[],
	opposes: Map<string, Set<string>>,
	theaterMask: Polygon | MultiPolygon,
	minLengthKm = MIN_FRONT_KM,
	theaterBbox?: [number, number, number, number]
): DerivedFront[] {
	const bboxFallback = bbox(asFeature(theaterMask)) as [number, number, number, number];
	const edgeBox = theaterBbox ?? bboxFallback;
	const fronts: DerivedFront[] = [];
	const seen = new Set<string>();
	const polygons = decomposeToPolygons(areas.filter((a) => a.side !== 'neutral'));

	for (let i = 0; i < polygons.length; i++) {
		for (let j = i + 1; j < polygons.length; j++) {
			const a = polygons[i]!;
			const b = polygons[j]!;
			if (!sideOpposes(a.side, b.side, opposes) && !sideOpposes(b.side, a.side, opposes)) {
				continue;
			}
			const pairKey = [a.side, b.side].sort().join('|');
			const boundaryA = boundaryLines(a.geometry);
			const boundaryB = boundaryLines(b.geometry);
			const segments: LonLat[][] = [];

			for (const lineA of boundaryA) {
				for (const lineB of boundaryB) {
					try {
						const overlap = lineOverlap(lineA, lineB);
						for (const feature of overlap.features) {
							if (feature.geometry?.type !== 'LineString') continue;
							const coords = positionsToLonLat(feature.geometry.coordinates);
							if (segmentLengthKm(coords) >= minLengthKm) {
								segments.push(coords);
							}
						}
						const hits = lineIntersect(lineA, lineB);
						if (!hits.features.length) continue;
						for (const partA of linesFromFeature(lineA)) {
							for (const partB of linesFromFeature(lineB)) {
								const shared = extractSharedSegments(partA, partB, minLengthKm);
								segments.push(...shared);
							}
						}
					} catch {
						/* skip */
					}
				}
			}

			const longest = segments.sort((a, b) => segmentLengthKm(b) - segmentLengthKm(a))[0];
			if (longest && longest.length >= 2 && !isCoastlineSegment(longest, edgeBox)) {
				const id = `${pairKey}-${fronts.length}`;
				if (!seen.has(id)) {
					seen.add(id);
					fronts.push({
						id,
						sides: [a.side, b.side].sort() as [string, string],
						line: longest
					});
				}
			}
		}
	}

	return dedupeFronts(fronts, minLengthKm)
		.sort((a, b) => segmentLengthKm(b.line) - segmentLengthKm(a.line))
		.slice(0, 24);
}

function frontRegionKey(line: LonLat[]): string {
	const mid = line[Math.floor(line.length / 2)] ?? line[0]!;
	const [lon, lat] = mid!;
	if (lat < 38 && lon > -5 && lon < 40) return 'na';
	if (lon > 20) return 'east';
	if (lon < 5 && lat > 42) return 'west';
	if (lon > 8 && lon < 20 && lat < 46) return 'italy';
	return 'other';
}

/** Keep the longest derived segment per theater region with stable ids for morph matching. */
export function consolidateFrontsByRegion(fronts: DerivedFront[]): DerivedFront[] {
	const sorted = [...fronts].sort((a, b) => segmentLengthKm(b.line) - segmentLengthKm(a.line));
	const byRegion = new Map<string, DerivedFront>();
	for (const front of sorted) {
		const region = frontRegionKey(front.line);
		if (byRegion.has(region)) continue;
		const sides = [...front.sides].sort().join('|');
		byRegion.set(region, { ...front, id: `${sides}-${region}` });
	}
	return [...byRegion.values()];
}

function haversineKm(a: LonLat, b: LonLat): number {
	const toRad = (deg: number) => (deg * Math.PI) / 180;
	const [lon1, lat1] = a;
	const [lon2, lat2] = b;
	const dLat = toRad(lat2 - lat1);
	const dLon = toRad(lon2 - lon1);
	const s1 = Math.sin(dLat / 2);
	const s2 = Math.sin(dLon / 2);
	const h = s1 * s1 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * s2 * s2;
	return 6371 * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

function segmentLengthKm(line: LonLat[]): number {
	let total = 0;
	for (let i = 0; i < line.length - 1; i++) {
		total += haversineKm(line[i]!, line[i + 1]!);
	}
	return total;
}

function extractSharedSegments(a: LonLat[], b: LonLat[], minLengthKm: number): LonLat[][] {
	const result: LonLat[][] = [];
	const lineA = lineString(a);
	const lineB = lineString(b);
	try {
		const overlap = lineIntersect(lineA, lineB);
		for (const feature of overlap.features) {
			if (feature.geometry?.type !== 'LineString') continue;
			const coords = positionsToLonLat(feature.geometry.coordinates);
			if (segmentLengthKm(coords) >= minLengthKm) {
				result.push(coords);
			}
		}
	} catch {
		/* fallback: midpoint proximity */
		const midA = a[Math.floor(a.length / 2)]!;
		const midB = b[Math.floor(b.length / 2)]!;
		if (haversineKm(midA, midB) < 0.5 && segmentLengthKm(a) >= minLengthKm) {
			result.push(a);
		}
	}
	return result;
}

function isCoastlineSegment(segment: LonLat[], theaterBbox: [number, number, number, number]): boolean {
	const [w, s, e, n] = theaterBbox;
	const margin = 0.25;
	const onOuterEdge = segment.every(
		([lon, lat]) =>
			Math.abs(lon - w) < margin ||
			Math.abs(lon - e) < margin ||
			Math.abs(lat - s) < margin ||
			Math.abs(lat - n) < margin
	);
	return onOuterEdge && segmentLengthKm(segment) < 120;
}

function dedupeFronts(fronts: DerivedFront[], minLengthKm: number): DerivedFront[] {
	const kept: DerivedFront[] = [];
	for (const front of fronts) {
		if (segmentLengthKm(front.line) < minLengthKm) continue;
		const duplicate = kept.some(
			(existing) =>
				existing.sides[0] === front.sides[0] &&
				existing.sides[1] === front.sides[1] &&
				haversineKm(existing.line[0]!, front.line[0]!) < 20
		);
		if (!duplicate) kept.push(front);
	}
	return kept;
}

export function overlapArea(a: Polygon | MultiPolygon, b: Polygon | MultiPolygon): number {
	const overlap = safeIntersect(a, b);
	if (!overlap) return 0;
	try {
		return area(asFeature(overlap));
	} catch {
		return 0;
	}
}

export function centroidDistance(a: Polygon | MultiPolygon, b: Polygon | MultiPolygon): number {
	const boxA = bbox(asFeature(a));
	const boxB = bbox(asFeature(b));
	const ca: LonLat = [(boxA[0] + boxA[2]) / 2, (boxA[1] + boxA[3]) / 2];
	const cb: LonLat = [(boxB[0] + boxB[2]) / 2, (boxB[1] + boxB[3]) / 2];
	return haversineKm(ca, cb);
}

export interface CorrespondenceMatch {
	fromId: string;
	toId: string;
}

export interface MatchableItem {
	id: string;
	side?: string;
	geometry: Polygon | MultiPolygon;
}

function greedyMatchGroup<T extends MatchableItem>(
	fromGroup: T[],
	toGroup: T[]
): CorrespondenceMatch[] {
	const usedTo = new Set<string>();
	const matches: CorrespondenceMatch[] = [];

	const candidates: { from: T; to: T; overlapRatio: number; dist: number }[] = [];
	for (const from of fromGroup) {
		const fromArea = area(asFeature(from.geometry));
		for (const to of toGroup) {
			const overlap = overlapArea(from.geometry, to.geometry);
			const ratio = fromArea > 0 ? overlap / fromArea : 0;
			candidates.push({
				from,
				to,
				overlapRatio: ratio,
				dist: centroidDistance(from.geometry, to.geometry)
			});
		}
	}
	candidates.sort((a, b) => {
		if (b.overlapRatio !== a.overlapRatio) return b.overlapRatio - a.overlapRatio;
		return a.dist - b.dist;
	});

	for (const { from, to, overlapRatio } of candidates) {
		if (usedTo.has(to.id)) continue;
		if (matches.some((m) => m.fromId === from.id)) continue;
		if (overlapRatio > 0.01 || toGroup.length === 1) {
			usedTo.add(to.id);
			matches.push({ fromId: from.id, toId: to.id });
		}
	}

	for (const from of fromGroup) {
		if (matches.some((m) => m.fromId === from.id)) continue;
		let best: { to: T; dist: number } | null = null;
		for (const to of toGroup) {
			if (usedTo.has(to.id)) continue;
			const dist = centroidDistance(from.geometry, to.geometry);
			if (!best || dist < best.dist) best = { to, dist };
		}
		if (best) {
			usedTo.add(best.to.id);
			matches.push({ fromId: from.id, toId: best.to.id });
		}
	}

	return matches;
}

export function matchCorrespondence<T extends MatchableItem>(
	fromItems: T[],
	toItems: T[],
	options?: { sameSideOnly?: boolean }
): CorrespondenceMatch[] {
	const sameSideOnly = options?.sameSideOnly ?? Boolean(fromItems[0]?.side);

	if (!sameSideOnly) {
		return greedyMatchGroup(fromItems, toItems);
	}

	const sides = [...new Set(fromItems.map((i) => i.side).filter(Boolean))] as string[];
	const matches: CorrespondenceMatch[] = [];

	for (const side of sides) {
		const fromGroup = fromItems.filter((i) => i.side === side);
		const toGroup = toItems.filter((i) => i.side === side);
		if (toGroup.length === 0) continue;
		matches.push(...greedyMatchGroup(fromGroup, toGroup));
	}

	return matches;
}

export function matchFrontCorrespondence(
	fromFronts: { id: string; sides: [string, string]; samples: LonLat[] }[],
	toFronts: { id: string; sides: [string, string]; samples: LonLat[] }[]
): CorrespondenceMatch[] {
	const pairKey = (sides: [string, string]) => [...sides].sort().join('|');
	const fromByPair = new Map<string, typeof fromFronts>();
	const toByPair = new Map<string, typeof toFronts>();

	for (const front of fromFronts) {
		const key = pairKey(front.sides);
		fromByPair.set(key, [...(fromByPair.get(key) ?? []), front]);
	}
	for (const front of toFronts) {
		const key = pairKey(front.sides);
		toByPair.set(key, [...(toByPair.get(key) ?? []), front]);
	}

	const matches: CorrespondenceMatch[] = [];
	const usedTo = new Set<string>();

	for (const [key, fromGroup] of fromByPair) {
		const toGroup = toByPair.get(key);
		if (!toGroup?.length) continue;

		for (const from of fromGroup) {
			const exact = toGroup.find((to) => to.id === from.id && !usedTo.has(to.id));
			if (exact) {
				usedTo.add(exact.id);
				matches.push({ fromId: from.id, toId: exact.id });
			}
		}

		const remainingFrom = fromGroup.filter(
			(from) => !matches.some((m) => m.fromId === from.id)
		);
		const remainingTo = toGroup.filter((to) => !usedTo.has(to.id));
		if (remainingFrom.length === 0 || remainingTo.length === 0) continue;

		const sortedFrom = [...remainingFrom].sort((a, b) => {
			const ca = a.samples[Math.floor(a.samples.length / 2)]!;
			const cb = b.samples[Math.floor(b.samples.length / 2)]!;
			return ca[0] - cb[0] || ca[1] - cb[1];
		});
		const sortedTo = [...remainingTo].sort((a, b) => {
			const ca = a.samples[Math.floor(a.samples.length / 2)]!;
			const cb = b.samples[Math.floor(b.samples.length / 2)]!;
			return ca[0] - cb[0] || ca[1] - cb[1];
		});
		const fromItems = sortedFrom.map((f) => ({
			id: f.id,
			geometry: lineToThinPolygon(f.samples)
		}));
		const toItems = sortedTo.map((f) => ({
			id: f.id,
			geometry: lineToThinPolygon(f.samples)
		}));
		for (const match of greedyMatchGroup(fromItems, toItems)) {
			if (usedTo.has(match.toId)) continue;
			usedTo.add(match.toId);
			matches.push(match);
		}
	}
	return matches;
}

function lineToThinPolygon(line: LonLat[]): Polygon {
	const bufferDeg = 0.05;
	if (line.length < 2) return { type: 'Polygon', coordinates: [] };
	const ring: LonLat[] = [];
	for (const [lon, lat] of line) ring.push([lon, lat + bufferDeg]);
	for (let i = line.length - 1; i >= 0; i--) {
		const [lon, lat] = line[i]!;
		ring.push([lon, lat - bufferDeg]);
	}
	ring.push(ring[0]!);
	return { type: 'Polygon', coordinates: [ring] };
}
