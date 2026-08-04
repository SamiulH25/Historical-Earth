import { describe, expect, it } from 'vitest';
import type { Feature, Polygon } from 'geojson';
import { validateSnapshotFeatures } from './geometry-repair.js';
import { WW2_1942_REQUIRED_CODES } from './build-ww2-snapshot.js';

function mockFeature(code: string, edgeKm: number): Feature {
	const delta = edgeKm / 111;
	return {
		type: 'Feature',
		properties: { countryCode: code, name: code },
		geometry: {
			type: 'Polygon',
			coordinates: [
				[
					[10, 50],
					[10 + delta, 50],
					[10 + delta, 50 + delta],
					[10, 50 + delta],
					[10, 50]
				]
			]
		} satisfies Polygon
	};
}

describe('integrate-snapshot validation', () => {
	it('passes for sufficient features with required codes and low edges', () => {
		const features = WW2_1942_REQUIRED_CODES.map((code) => mockFeature(code, 50));
		const result = validateSnapshotFeatures(features, {
			requiredCodes: [...WW2_1942_REQUIRED_CODES],
			maxEdgeKm: 500,
			minFeatureCount: 15
		});
		expect(result.ok).toBe(true);
		expect(result.errors).toHaveLength(0);
	});

	it('fails when a required code is missing', () => {
		const features = WW2_1942_REQUIRED_CODES.filter((c) => c !== 'DE').map((code) =>
			mockFeature(code, 50)
		);
		const result = validateSnapshotFeatures(features, {
			requiredCodes: [...WW2_1942_REQUIRED_CODES],
			maxEdgeKm: 500,
			minFeatureCount: 15
		});
		expect(result.ok).toBe(false);
		expect(result.errors.some((e) => e.includes('DE'))).toBe(true);
	});

	it('fails when max edge exceeds threshold', () => {
		const features = WW2_1942_REQUIRED_CODES.map((code) =>
			mockFeature(code, code === 'RU' ? 600 : 50)
		);
		const result = validateSnapshotFeatures(features, {
			requiredCodes: [...WW2_1942_REQUIRED_CODES],
			maxEdgeKm: 500,
			minFeatureCount: 15
		});
		expect(result.ok).toBe(false);
		expect(result.errors.some((e) => e.includes('RU') && e.includes('max edge'))).toBe(true);
	});
});
