import { area, featureCollection, intersect } from '@turf/turf';
import type { Feature, MultiPolygon, Polygon } from 'geojson';
import { isEmptyGeometry, mergeGeometries } from '../war/v2/overlap.js';
import { maxGeometryEdgeKm, repairPolygon, sanitizeGeometry } from './geometry-repair.js';
import { classifyWw2PolitySide, sidesCompatible } from './polity-sides.js';

const MIN_FRAGMENT_KM2 = 500;
const MIN_COVERAGE_RATIO = 0.05;
const MIN_MAP_AREA_KM2 = 3000;
const MAX_MAP_EDGE_KM = 150;

function isPoly(geometry: unknown): geometry is Polygon | MultiPolygon {
	if (!geometry || typeof geometry !== 'object') return false;
	const type = (geometry as { type?: string }).type;
	return type === 'Polygon' || type === 'MultiPolygon';
}

function toPolygons(geometry: Polygon | MultiPolygon): Polygon[] {
	if (geometry.type === 'Polygon') return [geometry];
	return geometry.coordinates.map((coordinates) => ({ type: 'Polygon', coordinates }));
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

		for (const poly of toPolygons(ext.geometry)) {
			for (const [code, polity] of polityByCode) {
				if (directCodes.has(code)) continue;
				if (!isPoly(polity.geometry)) continue;
				const politySide = classifyWw2PolitySide(code, date);
				if (!sidesCompatible(regionSide, politySide)) continue;
				const clipped = safeIntersect(poly, polity.geometry);
				if (!clipped) continue;
				const clippedArea = geometryAreaKm2(clipped);
				if (clippedArea < minFragment) continue;
				const repaired = repairFragment(clipped);
				if (!repaired) continue;
				const list = fragmentsByCode.get(code) ?? [];
				list.push(repaired);
				fragmentsByCode.set(code, list);
			}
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
