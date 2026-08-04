import { describe, expect, it } from 'vitest';
import type { Feature, Point } from 'geojson';
import {
	compareLabelCandidates,
	dedupeLabelFeatures,
	roundedAnchorKey,
	type LabelCandidate
} from './labelDedupe';

function labelFeature(
	name: string,
	lon: number,
	lat: number,
	props: Record<string, unknown> = {}
): Feature<Point> {
	return {
		type: 'Feature',
		geometry: { type: 'Point', coordinates: [lon, lat] },
		properties: { name, labelTier: 2, ...props }
	};
}

describe('labelDedupe', () => {
	it('rounds anchors to one decimal degree', () => {
		expect(roundedAnchorKey(78.04, 22.04)).toBe('78,22');
		expect(roundedAnchorKey(78.06, 22.04)).toBe('78.1,22');
	});

	it('keeps the better-ranked label at a shared anchor', () => {
		const features = dedupeLabelFeatures([
			labelFeature('Mysore (Indian princely state)', 78, 22, {
				polity: 'Mysore (Indian princely state)',
				labelTier: 2,
				countryCode: 'IN'
			}),
			labelFeature('Mughal Empire', 78.04, 22.04, {
				polity: 'Mughal Empire',
				labelTier: 0,
				countryCode: 'IN'
			})
		]);

		expect(features).toHaveLength(1);
		expect(features[0].properties?.name).toBe('Mughal Empire');
	});

	it('prefers lower label tiers when anchors collide', () => {
		const a: LabelCandidate = {
			feature: labelFeature('A', 0, 0),
			name: 'A',
			rawName: 'A',
			lon: 0,
			lat: 0,
			labelTier: 1,
			countryCode: 'IN',
			polityKey: 'IN:a'
		};
		const b: LabelCandidate = {
			feature: labelFeature('B', 0, 0),
			name: 'B',
			rawName: 'B',
			lon: 0,
			lat: 0,
			labelTier: 2,
			countryCode: 'IN',
			polityKey: 'IN:b'
		};

		expect(compareLabelCandidates(a, b)).toBeLessThan(0);
	});

	it('keeps one label per polity id even at different anchors', () => {
		const features = dedupeLabelFeatures([
			labelFeature('Parma', 10, 44, {
				historicalEarthId: 'polity:IT:parma',
				labelTier: 3
			}),
			labelFeature('Parma', 10.5, 44.5, {
				historicalEarthId: 'polity:IT:parma',
				labelTier: 3
			})
		]);

		expect(features).toHaveLength(1);
	});
});
