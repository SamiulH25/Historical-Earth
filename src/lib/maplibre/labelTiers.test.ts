import { describe, expect, it } from 'vitest';
import {
	filterLabelFeaturesForZoom,
	formatLabelText,
	isLabelTierVisibleAtZoom,
	labelTierForPolity
} from '$lib/maplibre/labelTiers';

describe('labelTiers', () => {
	it('classifies continental polities as tier 0', () => {
		expect(labelTierForPolity('United States', 'US')).toBe(0);
		expect(labelTierForPolity('Cuba (Spain)')).toBe(0);
		expect(labelTierForPolity('New Spain')).toBe(0);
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

	it('filters labels by map zoom in application code', () => {
		const point = { type: 'Point' as const, coordinates: [0, 0] };
		const features = [
			{ type: 'Feature' as const, properties: { labelTier: 0, name: 'United States' }, geometry: point },
			{ type: 'Feature' as const, properties: { labelTier: 2, name: 'Jamaica' }, geometry: point },
			{ type: 'Feature' as const, properties: { labelTier: 3, name: 'Anguilla' }, geometry: point }
		];

		expect(filterLabelFeaturesForZoom(features, 2.35)).toHaveLength(1);
		expect(filterLabelFeaturesForZoom(features, 2.6)).toHaveLength(2);
		expect(filterLabelFeaturesForZoom(features, 3)).toHaveLength(3);
		expect(isLabelTierVisibleAtZoom(0, 2.35)).toBe(true);
		expect(isLabelTierVisibleAtZoom(2, 2.35)).toBe(false);
		expect(isLabelTierVisibleAtZoom(2, 2.6)).toBe(true);
	});

	it('builds multi-line label text with leader subtext', () => {
		expect(formatLabelText('United States', 'Federal Republic · President Donald Trump')).toBe(
			'United States\nFederal Republic · President Donald Trump'
		);
	});
});
