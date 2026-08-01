import { describe, expect, it } from 'vitest';
import type { Feature } from 'geojson';
import {
	dedupeBorderFeatures,
	prepareBorderFeatures,
	sanitizeFeatureGeometry
} from '$lib/geo/borderGeometry';

function polygonFeature(
	id: string,
	ring: [number, number][],
	props: Record<string, unknown> = {}
): Feature {
	return {
		type: 'Feature',
		id,
		geometry: { type: 'Polygon', coordinates: [ring] },
		properties: props
	};
}

describe('borderGeometry', () => {
	it('removes empty rings from multipolygons', () => {
		const feature: Feature = {
			type: 'Feature',
			id: 'gl',
			geometry: {
				type: 'MultiPolygon',
				coordinates: [
					[
						[
							[-60, 70],
							[-55, 70],
							[-55, 75],
							[-60, 75],
							[-60, 70]
						]
					],
					[[]],
					[[[-54, 69], [-52, 69], [-52, 70], [-54, 70], [-54, 69]]]
				]
			},
			properties: { name: 'Greenland', countryCode: 'GL' }
		};

		const cleaned = sanitizeFeatureGeometry(feature);
		expect(cleaned?.geometry.type).toBe('MultiPolygon');
		if (cleaned?.geometry.type === 'MultiPolygon') {
			expect(cleaned.geometry.coordinates).toHaveLength(2);
		}
	});

	it('prefers Natural Earth geometry over historical-basemap duplicates', () => {
		const basemap = polygonFeature(
			'co-basemap',
			[
				[-75, 8],
				[-70, 8],
				[-70, 12],
				[-75, 12],
				[-75, 8]
			],
			{ name: 'Colombia', source: 'aourednik/historical-basemaps' }
		);
		const ne = polygonFeature(
			'co-ne',
			[
				[-79, -4],
				[-67, -4],
				[-67, 12],
				[-79, 12],
				[-79, -4]
			],
			{
				name: 'Colombia',
				countryCode: 'CO',
				source: 'natural-earth/ne_50m_admin_0_countries'
			}
		);

		const result = dedupeBorderFeatures([basemap, ne]);
		expect(result).toHaveLength(1);
		expect(result[0].properties?.source).toContain('natural-earth');
	});

	it('excludes Russia slivers from the Americas bundle', () => {
		const russia = polygonFeature(
			'ru',
			[
				[-175, 64],
				[-170, 64],
				[-170, 67],
				[-175, 67],
				[-175, 64]
			],
			{ name: 'Russia', countryCode: 'RU', source: 'aourednik/historical-basemaps' }
		);
		const us = polygonFeature(
			'us',
			[
				[-125, 32],
				[-95, 32],
				[-95, 49],
				[-125, 49],
				[-125, 32]
			],
			{
				name: 'United States',
				countryCode: 'US',
				source: 'natural-earth/ne_50m_admin_0_countries'
			}
		);

		const result = prepareBorderFeatures([russia, us], { excludeAmericasSlivers: true });
		expect(result.map((f) => f.properties?.countryCode)).toEqual(['US']);
	});

	it('keeps Russia in world border bundles', () => {
		const russia = polygonFeature(
			'ru',
			[
				[30, 55],
				[180, 55],
				[180, 75],
				[30, 75],
				[30, 55]
			],
			{
				name: 'Russia',
				countryCode: 'RU',
				source: 'natural-earth/ne_50m_admin_0_countries'
			}
		);
		const us = polygonFeature(
			'us',
			[
				[-125, 32],
				[-95, 32],
				[-95, 49],
				[-125, 49],
				[-125, 32]
			],
			{
				name: 'United States',
				countryCode: 'US',
				source: 'natural-earth/ne_50m_admin_0_countries'
			}
		);

		const result = prepareBorderFeatures([russia, us]);
		expect(result.map((f) => f.properties?.countryCode).sort()).toEqual(['RU', 'US']);
	});
});
