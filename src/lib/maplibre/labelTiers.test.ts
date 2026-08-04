import { describe, expect, it } from 'vitest';
import type { Feature, Polygon } from 'geojson';
import {
	computeFeatureAreaSqM,
	filterLabelFeaturesForZoom,
	formatLabelText,
	isLabelTierVisibleAtZoom,
	labelTierForPolity,
	LABEL_TIER_MIN_ZOOM
} from '$lib/layers/labelTiers';

function squarePolygon(sideDeg: number): Feature<Polygon> {
	const h = sideDeg / 2;
	return {
		type: 'Feature',
		geometry: {
			type: 'Polygon',
			coordinates: [
				[
					[-h, -h],
					[h, -h],
					[h, h],
					[-h, h],
					[-h, -h]
				]
			]
		},
		properties: {}
	};
}

describe('labelTiers', () => {
	it('classifies continental polities as tier 0', () => {
		expect(labelTierForPolity('United States', 'US')).toBe(0);
		expect(labelTierForPolity('France', 'FR')).toBe(0);
		expect(labelTierForPolity('Cuba (Spain)')).toBe(0);
		expect(labelTierForPolity('New Spain')).toBe(0);
		expect(labelTierForPolity('Prussia', 'DE')).toBe(0);
	});

	it('classifies micro islands as tier 3', () => {
		expect(labelTierForPolity('Anguilla', 'AI')).toBe(3);
		expect(labelTierForPolity('Montserrat', 'MS')).toBe(3);
		expect(labelTierForPolity('Cayman Is. (United Kingdom)')).toBe(3);
	});

	it('classifies medium nations by region', () => {
		expect(labelTierForPolity('Jamaica', 'JM')).toBe(2);
		expect(labelTierForPolity('Honduras', 'HN')).toBe(1);
		expect(labelTierForPolity('Haiti', 'HT')).toBe(2);
		expect(labelTierForPolity('Guatemala', 'GT')).toBe(1);
	});

	it('ranks France above Parma by area and curated lists', () => {
		const franceArea = computeFeatureAreaSqM(squarePolygon(12));
		const parmaArea = computeFeatureAreaSqM(squarePolygon(0.5));

		expect(labelTierForPolity('France', 'FR', franceArea)).toBe(0);
		expect(labelTierForPolity('Parma', 'IT', parmaArea)).toBe(3);
		expect(franceArea).toBeGreaterThan(parmaArea);
	});

	it('classifies Bavaria as regional (tier 1) and Modena as micro by area', () => {
		const bavariaArea = 70_000 * 1e6;
		const modenaArea = 3_500 * 1e6;

		expect(labelTierForPolity('Bavaria', 'DE', bavariaArea)).toBe(1);
		expect(labelTierForPolity('Modena', 'IT', modenaArea)).toBe(3);
	});

	it('filters labels by map zoom in application code', () => {
		const point = { type: 'Point' as const, coordinates: [0, 0] };
		const features = [
			{ type: 'Feature' as const, properties: { labelTier: 0, name: 'United States' }, geometry: point },
			{ type: 'Feature' as const, properties: { labelTier: 2, name: 'Jamaica' }, geometry: point },
			{ type: 'Feature' as const, properties: { labelTier: 3, name: 'Anguilla' }, geometry: point }
		];

		expect(filterLabelFeaturesForZoom(features, 4.5)).toHaveLength(1);
		expect(filterLabelFeaturesForZoom(features, 5)).toHaveLength(1);
		expect(filterLabelFeaturesForZoom(features, 6)).toHaveLength(2);
		expect(filterLabelFeaturesForZoom(features, 7.5)).toHaveLength(3);
		expect(isLabelTierVisibleAtZoom(0, 4.5)).toBe(true);
		expect(isLabelTierVisibleAtZoom(1, 4.5)).toBe(false);
		expect(isLabelTierVisibleAtZoom(1, 5)).toBe(true);
	});

	it('uses requested minzoom thresholds', () => {
		expect(LABEL_TIER_MIN_ZOOM[0]).toBe(2);
		expect(LABEL_TIER_MIN_ZOOM[1]).toBe(5);
		expect(LABEL_TIER_MIN_ZOOM[2]).toBe(6);
		expect(LABEL_TIER_MIN_ZOOM[3]).toBe(7.5);
	});

	it('builds multi-line label text with leader subtext', () => {
		expect(formatLabelText('United States', 'Federal Republic · President Donald Trump')).toBe(
			'United States\nFederal Republic · President Donald Trump'
		);
	});
});
