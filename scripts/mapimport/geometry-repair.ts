import { area, simplify, unkinkPolygon } from '@turf/turf';
import type { Feature, MultiPolygon, Polygon, Position } from 'geojson';
import type { LonLat } from '../../src/lib/war/model.js';
import { haversineKm } from '../war/v2/geometry.js';
import { isEmptyGeometry, mergeGeometries } from '../war/v2/overlap.js';

export interface RepairPolygonOptions {
	maxEdgeThresholdKm?: number;
	minRingAreaKm2?: number;
	simplifyToleranceDeg?: number;
}

export interface SnapshotValidationRules {
	requiredCodes?: string[];
	maxEdgeKm?: number;
	minFeatureCount?: number;
}

/** Longest edge in a closed ring (km). */
export function maxEdgeKm(ring: LonLat[]): number {
	let max = 0;
	for (let i = 0; i < ring.length - 1; i++) {
		max = Math.max(max, haversineKm(ring[i]!, ring[i + 1]!));
	}
	return max;
}

export function maxGeometryEdgeKm(geometry: Polygon | MultiPolygon): number {
	const rings =
		geometry.type === 'Polygon' ? geometry.coordinates : geometry.coordinates.flat();
	let max = 0;
	for (const ring of rings) {
		max = Math.max(max, maxEdgeKm(ring as LonLat[]));
	}
	return max;
}

function ringAreaKm2(ring: Position[]): number {
	if (ring.length < 4) return 0;
	return area({ type: 'Polygon', coordinates: [ring] }) / 1e6;
}

function sanitizeRing(ring: LonLat[], maxEdgeKmThreshold: number): LonLat[] {
	if (ring.length < 4) return ring;
	const filtered: LonLat[] = [ring[0]!];
	for (let i = 1; i < ring.length; i++) {
		const prev = filtered[filtered.length - 1]!;
		const curr = ring[i]!;
		if (haversineKm(prev, curr) > maxEdgeKmThreshold) continue;
		filtered.push(curr);
	}
	while (
		filtered.length >= 4 &&
		haversineKm(filtered[filtered.length - 1]!, filtered[0]!) > maxEdgeKmThreshold
	) {
		filtered.pop();
	}
	return filtered.length >= 4 ? filtered : ring;
}

function filterSpikeVertices(ring: LonLat[], maxEdgeKmThreshold: number): LonLat[] {
	const sanitized = sanitizeRing(ring, maxEdgeKmThreshold);
	if (sanitized.length < 4) return sanitized;
	const filtered: LonLat[] = [sanitized[0]!];
	for (let i = 1; i < sanitized.length - 1; i++) {
		const prev = filtered[filtered.length - 1]!;
		const curr = sanitized[i]!;
		const next = sanitized[i + 1]!;
		const edgeIn = haversineKm(prev, curr);
		const edgeOut = haversineKm(curr, next);
		if (edgeIn > maxEdgeKmThreshold || edgeOut > maxEdgeKmThreshold) {
			continue;
		}
		filtered.push(curr);
	}
	filtered.push(sanitized[sanitized.length - 1]!);
	return filtered.length >= 4 ? filtered : sanitized;
}

function unkinkGeometry(geometry: Polygon | MultiPolygon): Polygon[] {
	try {
		const unkinked = unkinkPolygon({ type: 'Feature', properties: {}, geometry });
		return unkinked.features
			.map((f) => f.geometry)
			.filter((g): g is Polygon => g.type === 'Polygon');
	} catch {
		if (geometry.type === 'Polygon') return [geometry];
		return geometry.coordinates.map((coordinates) => ({ type: 'Polygon', coordinates }));
	}
}

function filterRings(
	polygon: Polygon,
	opts: Required<RepairPolygonOptions>
): Polygon | null {
	const outer = polygon.coordinates[0];
	if (!outer || outer.length < 4) return null;

	const outerRing = filterSpikeVertices(outer as LonLat[], opts.maxEdgeThresholdKm);
	if (maxEdgeKm(outerRing) > opts.maxEdgeThresholdKm) return null;
	if (ringAreaKm2(outerRing) < opts.minRingAreaKm2) return null;

	const holes = polygon.coordinates
		.slice(1)
		.map((hole) => filterSpikeVertices(hole as LonLat[], opts.maxEdgeThresholdKm))
		.filter((hole) => hole.length >= 4)
		.filter((hole) => maxEdgeKm(hole) <= opts.maxEdgeThresholdKm)
		.filter((hole) => ringAreaKm2(hole) >= opts.minRingAreaKm2);

	return { type: 'Polygon', coordinates: [outerRing, ...holes] };
}

/**
 * Unkink, simplify, and drop degenerate rings (spike edges or tiny area).
 */
export function repairPolygon(
	geometry: Polygon | MultiPolygon,
	opts: RepairPolygonOptions = {}
): Polygon | MultiPolygon | null {
	const options: Required<RepairPolygonOptions> = {
		maxEdgeThresholdKm: opts.maxEdgeThresholdKm ?? 120,
		minRingAreaKm2: opts.minRingAreaKm2 ?? 1,
		simplifyToleranceDeg: opts.simplifyToleranceDeg ?? 0.01
	};

	const parts: (Polygon | MultiPolygon)[] = [];
	for (const polygon of unkinkGeometry(geometry)) {
		let simplified: Polygon | MultiPolygon = polygon;
		try {
			const result = simplify(
				{ type: 'Feature', properties: {}, geometry: polygon },
				{ tolerance: options.simplifyToleranceDeg, highQuality: true, mutate: false }
			);
			if (result.geometry.type === 'Polygon' || result.geometry.type === 'MultiPolygon') {
				simplified = result.geometry;
			}
		} catch {
			/* keep original */
		}

		const polygons =
			simplified.type === 'Polygon' ? [simplified] : simplified.coordinates.map((c) => ({
				type: 'Polygon' as const,
				coordinates: c
			}));

		for (const poly of polygons) {
			const filtered = filterRings(poly, options);
			if (filtered && !isEmptyGeometry(filtered)) parts.push(filtered);
		}
	}

	return mergeGeometries(parts);
}

/** Remove degenerate long edges from rings without dropping whole polygons. */
export function sanitizeGeometry(
	geometry: Polygon | MultiPolygon,
	maxEdgeKmThreshold = 150
): Polygon | MultiPolygon {
	const polygons =
		geometry.type === 'Polygon' ? [geometry] : geometry.coordinates.map((c) => ({
			type: 'Polygon' as const,
			coordinates: c
		}));

	const sanitized = polygons
		.map((polygon) => {
			const rings = polygon.coordinates
				.map((ring) => filterSpikeVertices(ring as LonLat[], maxEdgeKmThreshold))
				.filter((ring) => ring.length >= 4);
			return rings.length > 0 ? ({ type: 'Polygon' as const, coordinates: rings }) : null;
		})
		.filter(Boolean) as Polygon[];

	return mergeGeometries(sanitized) ?? geometry;
}

export function validateSnapshotFeatures(
	features: Feature[],
	rules: SnapshotValidationRules = {}
): { ok: boolean; errors: string[] } {
	const errors: string[] = [];
	const maxEdge = rules.maxEdgeKm ?? 500;
	const minCount = rules.minFeatureCount ?? 15;

	if (features.length < minCount) {
		errors.push(`Expected at least ${minCount} features, got ${features.length}`);
	}

	const codes = new Set(
		features.map((f) => String(f.properties?.countryCode ?? '').toUpperCase()).filter(Boolean)
	);

	for (const code of rules.requiredCodes ?? []) {
		if (!codes.has(code.toUpperCase())) {
			errors.push(`Missing required country code: ${code}`);
		}
	}

	for (const feature of features) {
		const code = String(feature.properties?.countryCode ?? 'unknown');
		const geom = feature.geometry;
		if (!geom || (geom.type !== 'Polygon' && geom.type !== 'MultiPolygon')) {
			errors.push(`${code}: invalid geometry type`);
			continue;
		}
		const edge = maxGeometryEdgeKm(geom);
		if (edge > maxEdge) {
			errors.push(`${code}: max edge ${edge.toFixed(0)} km exceeds ${maxEdge} km`);
		}
	}

	return { ok: errors.length === 0, errors };
}
