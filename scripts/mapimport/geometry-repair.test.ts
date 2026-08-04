import { describe, expect, it } from 'vitest';
import type { Polygon } from 'geojson';
import {
	maxEdgeKm,
	maxGeometryEdgeKm,
	repairPolygon,
	validateSnapshotFeatures
} from './geometry-repair.js';

describe('geometry-repair', () => {
	it('maxEdgeKm detects spike edges', () => {
		const ring: [number, number][] = [
			[0, 0],
			[0.1, 0],
			[30, 30],
			[0.2, 0],
			[0, 0]
		];
		expect(maxEdgeKm(ring)).toBeGreaterThan(1000);
	});

	it('repairPolygon drops rings with spike edges', () => {
		const spike: Polygon = {
			type: 'Polygon',
			coordinates: [
				[
					[0, 0],
					[0.01, 0],
					[40, 50],
					[0.02, 0],
					[0, 0]
				]
			]
		};
		const good: Polygon = {
			type: 'Polygon',
			coordinates: [
				[
					[10, 50],
					[10.5, 50],
					[10.5, 50.5],
					[10, 50.5],
					[10, 50]
				]
			]
		};
		const repaired = repairPolygon({
			type: 'MultiPolygon',
			coordinates: [spike.coordinates, good.coordinates]
		});
		expect(repaired).not.toBeNull();
		expect(maxGeometryEdgeKm(repaired!)).toBeLessThan(400);
	});

	it('validateSnapshotFeatures reports missing codes and spike edges', () => {
		const spike: Polygon = {
			type: 'Polygon',
			coordinates: [
				[
					[0, 0],
					[0.01, 0],
					[40, 50],
					[0.02, 0],
					[0, 0]
				]
			]
		};
		const result = validateSnapshotFeatures(
			[
				{
					type: 'Feature',
					properties: { countryCode: 'XX' },
					geometry: spike
				}
			],
			{ requiredCodes: ['DE'], maxEdgeKm: 500, minFeatureCount: 15 }
		);
		expect(result.ok).toBe(false);
		expect(result.errors.some((e) => e.includes('Missing required country code'))).toBe(true);
		expect(result.errors.some((e) => e.includes('max edge'))).toBe(true);
	});
});
