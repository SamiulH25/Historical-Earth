import { describe, expect, it } from 'vitest';
import type { Feature, Polygon } from 'geojson';
import { BASE_LABEL_ANCHOR_OVERRIDES, resolveLabelCentroid } from './label-anchors.js';

function bboxFeature(
	minLon: number,
	minLat: number,
	maxLon: number,
	maxLat: number
): Feature<Polygon> {
	return {
		type: 'Feature',
		properties: {},
		geometry: {
			type: 'Polygon',
			coordinates: [
				[
					[minLon, minLat],
					[maxLon, minLat],
					[maxLon, maxLat],
					[minLon, maxLat],
					[minLon, minLat]
				]
			]
		}
	};
}

describe('resolveLabelCentroid', () => {
	const anchors = { ...BASE_LABEL_ANCHOR_OVERRIDES };

	it('uses the IN country anchor for umbrella Indian polities', () => {
		for (const name of ['India', 'British Raj', 'Mughal Empire', 'Republic of India']) {
			const centroid = resolveLabelCentroid(bboxFeature(68, 8, 97, 35), 'IN', name, anchors);
			expect(centroid).toEqual({ lon: 78, lat: 22 });
		}
	});

	it('uses geometry centroids for sub-national IN polities', () => {
		const mysore = bboxFeature(74.5, 11.5, 78.5, 14.5);
		const oudh = bboxFeature(79.5, 25.5, 82.5, 28.5);

		const mysoreCentroid = resolveLabelCentroid(mysore, 'IN', 'Mysore', anchors);
		const oudhCentroid = resolveLabelCentroid(oudh, 'IN', 'Oudh', anchors);

		expect(mysoreCentroid).toBeDefined();
		expect(oudhCentroid).toBeDefined();
		expect(mysoreCentroid).not.toEqual({ lon: 78, lat: 22 });
		expect(oudhCentroid).not.toEqual({ lon: 78, lat: 22 });
		expect(mysoreCentroid!.lon).toBeGreaterThan(74.5);
		expect(mysoreCentroid!.lon).toBeLessThan(78.5);
		expect(oudhCentroid!.lon).toBeGreaterThan(79.5);
		expect(oudhCentroid!.lon).toBeLessThan(82.5);
	});

	it('prefers per-polity anchor overrides over country anchors', () => {
		const customAnchors = {
			...anchors,
			Mysore: [76.6, 12.3] as [number, number]
		};
		const centroid = resolveLabelCentroid(
			bboxFeature(74.5, 11.5, 78.5, 14.5),
			'IN',
			'Mysore',
			customAnchors
		);
		expect(centroid).toEqual({ lon: 76.6, lat: 12.3 });
	});

	it('keeps single-anchor behavior for simple country codes', () => {
		const centroid = resolveLabelCentroid(bboxFeature(-10, 50, 3, 59), 'FR', 'Normandy', anchors);
		expect(centroid).toEqual({ lon: 2.5, lat: 46.5 });
	});
});
