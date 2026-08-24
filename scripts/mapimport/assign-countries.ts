import { area, bbox, featureCollection, intersect } from '@turf/turf';
import type { Feature, MultiPolygon, Polygon } from 'geojson';
import { isEmptyGeometry, mergeGeometries } from '../war/v2/overlap.js';
import { maxGeometryEdgeKm, repairPolygon, sanitizeGeometry } from './geometry-repair.js';
import { classifyWw2PolitySide, sidesCompatible } from './polity-sides.js';

const MIN_FRAGMENT_KM2 = 500;
const MIN_COVERAGE_RATIO = 0.05;
const MIN_MAP_AREA_KM2 = 3000;
const MAX_MAP_EDGE_KM = 150;
/** Component assigned whole to one polity when its best overlap covers this share. */
const DOMINANT_COVERAGE = 0.6;

function isPoly(geometry: unknown): geometry is Polygon | MultiPolygon {
	if (!geometry || typeof geometry !== 'object') return false;
	const type = (geometry as { type?: string }).type;
	return type === 'Polygon' || type === 'MultiPolygon';
}

function toPolygons(geometry: Polygon | MultiPolygon): Polygon[] {
	if (geometry.type === 'Polygon') return [geometry];
	return geometry.coordinates.map((coordinates) => ({ type: 'Polygon', coordinates }));
}

/** Cheap bbox rejection before turf intersect (intersect dominates runtime). */
function bboxOverlaps(
	a: Polygon | MultiPolygon,
	b: Polygon | MultiPolygon
): boolean {
	const ba = bbox(a);
	const bb = bbox(b);
	return ba[0]! <= bb[2]! && ba[2]! >= bb[0]! && ba[1]! <= bb[3]! && ba[3]! >= bb[1]!;
}

function safeIntersect(
	a: Polygon | MultiPolygon,
	b: Polygon | MultiPolygon
): Polygon | MultiPolygon | null {
	const parts: (Polygon | MultiPolygon)[] = [];
	for (const pa of toPolygons(a)) {
		for (const pb of toPolygons(b)) {
			try {
				const result = intersect(
					featureCollection([
						{ type: 'Feature', properties: {}, geometry: pa },
						{ type: 'Feature', properties: {}, geometry: pb }
					])
				);
				if (result?.geometry && isPoly(result.geometry) && !isEmptyGeometry(result.geometry)) {
					parts.push(result.geometry);
				}
			} catch {
				/* skip bad pair */
			}
		}
	}
	return mergeGeometries(parts);
}

function geometryAreaKm2(geometry: Polygon | MultiPolygon): number {
	return area({ type: 'Feature', properties: {}, geometry }) / 1e6;
}

function repairFragment(geometry: Polygon | MultiPolygon): Polygon | MultiPolygon | null {
	const repaired = repairPolygon(geometry, {
		maxEdgeThresholdKm: MAX_MAP_EDGE_KM,
		simplifyToleranceDeg: 0.015
	});
	if (!repaired) return null;
	if (maxGeometryEdgeKm(repaired) > MAX_MAP_EDGE_KM) return null;
	return repaired;
}

function repairPreferred(geometry: Polygon | MultiPolygon): Polygon | MultiPolygon | null {
	return repairPolygon(geometry, {
		maxEdgeThresholdKm: 500,
		simplifyToleranceDeg: 0.015
	});
}

export interface AssignCountriesOptions {
	minFragmentKm2?: number;
	minCoverageRatio?: number;
	mapSource?: string;
	/** ISO date for WW2 polity side classification (default 1942-06-01). */
	date?: string;
	preferMapGeometry?: boolean;
}

/**
 * Assign extracted map polygons to scenario countries.
 * Direct palette countryCode regions are used as-is; theater colors are clipped to every overlapping polity.
 */
export function assignMapBordersToCountries(
	extracted: Feature[],
	scenarioPolities: Feature[],
	opts: AssignCountriesOptions = {}
): Feature[] {
	const minFragment = opts.minFragmentKm2 ?? MIN_FRAGMENT_KM2;
	const minCoverage = opts.minCoverageRatio ?? MIN_COVERAGE_RATIO;
	const mapSource = opts.mapSource ?? 'mapimport:assigned';
	const date = opts.date ?? '1942-06-01';

	const fragmentsByCode = new Map<string, (Polygon | MultiPolygon)[]>();
	const polityByCode = new Map<string, Feature>();
	const directCodes = new Set<string>();

	for (const polity of scenarioPolities) {
		const code = String(polity.properties?.countryCode ?? '').toUpperCase();
		if (code && isPoly(polity.geometry)) {
			polityByCode.set(code, polity);
		}
	}

	// Pre-split each polity into bbox-tagged polygon parts: turf intersect cost
	// scales with vertex counts of every part pair, so skipping far-away parts
	// (e.g. Asian polygons of RU when clipping a French component) dominates.
	const preparedByCode = new Map<string, { parts: { polygon: Polygon; bbox: number[] }[] }>();
	for (const [code, polity] of polityByCode) {
		if (!isPoly(polity.geometry)) continue;
		preparedByCode.set(code, {
			parts: toPolygons(polity.geometry).map((polygon) => ({
				polygon,
				bbox: bbox(polygon) as number[]
			}))
		});
	}

	function intersectWithPrepared(
		poly: Polygon,
		code: string
	): Polygon | MultiPolygon | null {
		const prepared = preparedByCode.get(code);
		if (!prepared) return null;
		const polyBbox = bbox(poly);
		const relevant = prepared.parts.filter(
			(part) =>
				polyBbox[0]! <= part.bbox[2]! &&
				polyBbox[2]! >= part.bbox[0]! &&
				polyBbox[1]! <= part.bbox[3]! &&
				polyBbox[3]! >= part.bbox[1]!
		);
		if (relevant.length === 0) return null;
		return safeIntersect(poly, {
			type: 'MultiPolygon',
			coordinates: relevant.map((part) => part.polygon.coordinates)
		});
	}

	const mapExtent = mergeGeometries(
		extracted.filter((f) => isPoly(f.geometry)).map((f) => f.geometry as Polygon | MultiPolygon)
	);

	for (const ext of extracted) {
		if (!isPoly(ext.geometry)) continue;
		const directCode = String(ext.properties?.countryCode ?? '').toUpperCase();
		if (directCode && polityByCode.has(directCode)) {
			const polity = polityByCode.get(directCode)!;
			if (!isPoly(polity.geometry)) continue;
			for (const poly of toPolygons(ext.geometry)) {
				const candidate = opts.preferMapGeometry
					? poly
					: safeIntersect(poly, polity.geometry);
				if (!candidate) continue;
				const repaired = opts.preferMapGeometry
					? repairPreferred(candidate)
					: repairFragment(candidate);
				if (!repaired) continue;
				const list = fragmentsByCode.get(directCode) ?? [];
				list.push(repaired);
				fragmentsByCode.set(directCode, list);
			}
			directCodes.add(directCode);
			continue;
		}

		const regionSide = String(ext.properties?.side ?? '');
		const featureAreaKm2 = geometryAreaKm2(ext.geometry);

		// Candidate fragments per polity, prefiltered by bbox and side compatibility.
		interface Candidate {
			code: string;
			clipped: Polygon | MultiPolygon;
		}
		const candidates: Candidate[] = [];
		const clippedAreaByCode = new Map<string, number>();
		for (const [code, polity] of polityByCode) {
			if (directCodes.has(code)) continue;
			if (!isPoly(polity.geometry)) continue;
			if (!sidesCompatible(regionSide, classifyWw2PolitySide(code, date))) continue;
			if (!bboxOverlaps(ext.geometry as Polygon | MultiPolygon, polity.geometry)) continue;
			for (const poly of toPolygons(ext.geometry)) {
				const clipped = intersectWithPrepared(poly, code);
				if (!clipped) continue;
				const clippedArea = geometryAreaKm2(clipped);
				if (clippedArea < minFragment) continue;
				candidates.push({ code, clipped });
				clippedAreaByCode.set(code, (clippedAreaByCode.get(code) ?? 0) + clippedArea);
			}
		}
		if (process.env.MAPIMPORT_DEBUG) {
			const dbg: string[] = [];
			for (const [code, polity] of polityByCode) {
				if (directCodes.has(code)) { dbg.push(`${code}:direct`); continue; }
				if (!isPoly(polity.geometry)) { dbg.push(`${code}:!poly`); continue; }
				if (!sidesCompatible(regionSide, classifyWw2PolitySide(code, date))) { dbg.push(`${code}:side(${regionSide}|${classifyWw2PolitySide(code, date)})`); continue; }
				if (!bboxOverlaps(ext.geometry as Polygon | MultiPolygon, polity.geometry)) { dbg.push(`${code}:bbox`); continue; }
				dbg.push(`${code}:cand(${clippedAreaByCode.get(code) ?? 0})`);
			}
			console.error(`[cand] ${String(ext.properties?.id)} area=${featureAreaKm2.toFixed(0)} ${dbg.join(' ')}`);
		}

		// Dominant match: one polity covers most of this component — the image border
		// wins outright instead of clipping the component into every same-side polity.
		let bestCode: string | null = null;
		let bestArea = 0;
		for (const [code, areaSum] of clippedAreaByCode) {
			if (areaSum > bestArea) {
				bestArea = areaSum;
				bestCode = code;
			}
		}
		if (bestCode && bestArea >= DOMINANT_COVERAGE * featureAreaKm2) {
			for (const poly of toPolygons(ext.geometry)) {
				const repaired = opts.preferMapGeometry
					? repairPreferred(poly)
					: repairFragment(poly);
				if (!repaired) continue;
				const list = fragmentsByCode.get(bestCode) ?? [];
				list.push(repaired);
				fragmentsByCode.set(bestCode, list);
			}
			directCodes.add(bestCode);
			continue;
		}

		for (const candidate of candidates) {
			const repaired = repairFragment(candidate.clipped);
			if (!repaired) continue;
			const list = fragmentsByCode.get(candidate.code) ?? [];
			list.push(repaired);
			fragmentsByCode.set(candidate.code, list);
		}
	}

	const results: Feature[] = [];

	for (const [code, polity] of polityByCode) {
		if (!isPoly(polity.geometry)) continue;
		const fragments = fragmentsByCode.get(code) ?? [];
		const scenarioArea = geometryAreaKm2(polity.geometry);

		let referenceArea = scenarioArea;
		if (mapExtent) {
			const overlap = safeIntersect(polity.geometry, mapExtent);
			if (overlap) {
				const overlapArea = geometryAreaKm2(overlap);
				if (overlapArea > 0) referenceArea = overlapArea;
			}
		}

		let geometry: Polygon | MultiPolygon = polity.geometry;
		let usedMap = false;

		if (fragments.length > 0) {
			const merged = mergeGeometries(fragments);
			if (merged) {
				const edgeLimit =
					opts.preferMapGeometry && directCodes.has(code) ? 500 : MAX_MAP_EDGE_KM;
				const candidate = sanitizeGeometry(merged, edgeLimit);
				const mapArea = geometryAreaKm2(candidate);
				const passesCoverage =
					directCodes.has(code) ||
					mapArea >= referenceArea * minCoverage ||
					mapArea >= MIN_MAP_AREA_KM2;
				const passesEdge = maxGeometryEdgeKm(candidate) <= edgeLimit;
				if (process.env.MAPIMPORT_DEBUG) {
					console.error(
						`[assign] ${code}: frags ${fragments.length} mapArea ${mapArea.toFixed(0)} ref ${referenceArea.toFixed(0)} cov ${passesCoverage} edge ${maxGeometryEdgeKm(candidate).toFixed(0)}/${edgeLimit} ${passesEdge}`
					);
				}
				if (passesCoverage && passesEdge) {
					geometry = candidate;
					usedMap = true;
				}
			}
		}

		if (!usedMap) {
			const repaired = repairPolygon(polity.geometry, {
				maxEdgeThresholdKm: MAX_MAP_EDGE_KM,
				simplifyToleranceDeg: 0.015
			});
			if (repaired) geometry = repaired;
		}

		geometry = sanitizeGeometry(geometry, MAX_MAP_EDGE_KM);

		results.push({
			...polity,
			geometry,
			properties: {
				...polity.properties,
				countryCode: code,
				source: usedMap ? mapSource : String(polity.properties?.source ?? 'scenario')
			}
		});
	}

	return results;
}
