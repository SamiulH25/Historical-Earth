import { describe, it, expect } from 'vitest';
import {
	buildTriangulatedTransform,
	triangulatedPixelToLonLat,
	triangulatedResidualsKm,
	delaunayTriangulate,
	type ControlPoint
} from './piecewise.js';

describe('delaunayTriangulate', () => {
	it('triangulates 4 points into 2 triangles', () => {
		const tris = delaunayTriangulate([
			[0, 0],
			[10, 0],
			[10, 10],
			[0, 10]
		]);
		expect(tris.length).toBe(2);
	});

	it('triangulates a 3x3 grid into 8 triangles', () => {
		const pts: [number, number][] = [];
		for (let y = 0; y < 3; y++) {
			for (let x = 0; x < 3; x++) pts.push([x * 10, y * 10]);
		}
		const tris = delaunayTriangulate(pts);
		expect(tris.length).toBe(8);
	});
});

describe('buildTriangulatedTransform', () => {
	// A 3x3 grid of control points with a *warped* mapping: the middle row is
	// displaced in lon/lat, which a single affine cannot capture.
	const points: ControlPoint[] = [];
	for (let y = 0; y < 3; y++) {
		for (let x = 0; x < 3; x++) {
			points.push({
				pixel: [x * 100, y * 100],
				lonlat: [x * 5, y * 5]
			});
		}
	}
	// warp: displace the center point's lon by +1 (simulating local distortion)
	points[4] = { pixel: [100, 100], lonlat: [6, 5] };

	it('exactly fits every control point (zero residual)', () => {
		const t = buildTriangulatedTransform(points);
		const residuals = triangulatedResidualsKm(t, points);
		// control points sit on triangle vertices, so interpolation is exact
		for (const r of residuals) {
			expect(r).toBeLessThan(1e-6);
		}
	});

	it('interpolates smoothly inside a triangle', () => {
		const t = buildTriangulatedTransform(points);
		// midpoint of the left edge of the center cell (between [0,100] and [100,100])
		const [lon, lat] = triangulatedPixelToLonLat(t, 50, 100);
		// should be between 0 and 6 in lon (the warped center), ~3
		expect(lon).toBeGreaterThan(2);
		expect(lon).toBeLessThan(4);
		expect(lat).toBeCloseTo(5, 6);
	});

	it('falls back to affine outside the convex hull', () => {
		const t = buildTriangulatedTransform(points);
		// far outside the grid, the affine fallback applies
		const [lon, lat] = triangulatedPixelToLonLat(t, 1000, 1000);
		expect(Number.isFinite(lon)).toBe(true);
		expect(Number.isFinite(lat)).toBe(true);
	});
});
