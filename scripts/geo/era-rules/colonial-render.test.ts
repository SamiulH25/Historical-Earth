import { describe, expect, it } from 'vitest';
import type { Feature } from 'geojson';
import {
	filterColonialEraAreaThreshold,
	filterColonialEraRenderFeatures
} from './colonial-render.js';

function feature(name: string, props: Record<string, unknown> = {}): Feature {
	return {
		type: 'Feature',
		geometry: {
			type: 'Polygon',
			coordinates: [
				[
					[0, 0],
					[1, 0],
					[1, 1],
					[0, 1],
					[0, 0]
				]
			]
		},
		properties: { polity: name, name, ...props }
	};
}

describe('colonial-render', () => {
	it('drops uncoded ethnographic basemap layers at 1600', () => {
		const input = [
			feature('Inca Empire', { source: 'aourednik/historical-basemaps' }),
			feature('Patagonian shellfish and marine mammal hunters', {
				source: 'aourednik/historical-basemaps'
			}),
			feature('Spain', {
				source: 'aourednik/historical-basemaps',
				countryCode: 'ES',
				curated: true
			})
		];

		const result = filterColonialEraRenderFeatures(input, 1600);
		expect(result.map((f) => f.properties?.polity)).toEqual(['Spain']);
	});

	it('keeps whitelisted uncoded Cliopatria regional polities', () => {
		const input = [
			feature('Haudenosaunee', { source: 'seshat/cliopatria-v0.2.0' }),
			feature('Ahmadnagar Sultanate', { source: 'seshat/cliopatria-v0.2.0' })
		];

		const result = filterColonialEraRenderFeatures(input, 1600);
		expect(result.map((f) => f.properties?.polity)).toEqual(['Haudenosaunee']);
	});

	it('passes through modern-era features unchanged', () => {
		const input = [feature('Inca Empire', { source: 'aourednik/historical-basemaps' })];
		expect(filterColonialEraRenderFeatures(input, 1900)).toHaveLength(1);
	});

	it('drops tiny uncoded fragments below the area threshold', () => {
		const tiny = feature('Bornu Empire', { source: 'seshat/cliopatria-v0.2.0' });
		const large = {
			...feature('Mali Empire', { source: 'seshat/cliopatria-v0.2.0' }),
			geometry: {
				type: 'Polygon' as const,
				coordinates: [
					[
						[0, 0],
						[10, 0],
						[10, 10],
						[0, 10],
						[0, 0]
					]
				]
			}
		};

		const result = filterColonialEraAreaThreshold([tiny, large], 1600, 25_000);
		expect(result.map((f) => f.properties?.polity)).toEqual(['Mali Empire']);
	});
});
