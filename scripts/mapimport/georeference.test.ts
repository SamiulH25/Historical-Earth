import { describe, it, expect } from 'vitest';
import {
	buildGeorefRef,
	fitAffineTransform,
	lonLatToPixel,
	pixelToLonLat
} from './affine.js';
import { syntheticControlPoints } from './synthetic.js';

describe('affine georeferencing', () => {
	it('fits control points with near-zero residual on corner anchors', () => {
		const points = syntheticControlPoints(0, 40, 10, 50);
		const transform = fitAffineTransform(points);
		const ref = buildGeorefRef('test.png', 100, 100, points, transform);

		expect(ref.residuals.maxKm).toBeLessThan(0.01);
		expect(ref.residuals.meanKm).toBeLessThan(0.01);

		for (const p of points) {
			const fitted = pixelToLonLat(transform, p.pixel[0], p.pixel[1]);
			expect(fitted[0]).toBeCloseTo(p.lonlat[0], 5);
			expect(fitted[1]).toBeCloseTo(p.lonlat[1], 5);
		}
	});

	it('round-trips pixel ↔ lonlat through inverse transform', () => {
		const points = syntheticControlPoints(0, 40, 10, 50);
		const transform = fitAffineTransform(points);

		const samples: [number, number][] = [
			[0, 0],
			[50, 50],
			[99, 99],
			[10, 50],
			[90, 50]
		];

		for (const [x, y] of samples) {
			const lonlat = pixelToLonLat(transform, x, y);
			const back = lonLatToPixel(transform, lonlat[0], lonlat[1]);
			expect(back[0]).toBeCloseTo(x, 3);
			expect(back[1]).toBeCloseTo(y, 3);
		}
	});

	it('rejects collinear control points', () => {
		const points = [
			{ pixel: [0, 0] as [number, number], lonlat: [0, 50] as [number, number] },
			{ pixel: [1, 0] as [number, number], lonlat: [1, 50] as [number, number] },
			{ pixel: [2, 0] as [number, number], lonlat: [2, 50] as [number, number] }
		];
		expect(() => fitAffineTransform(points)).toThrow(/invertible|collinear/i);
	});
});
