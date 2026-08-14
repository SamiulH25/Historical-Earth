import { describe, it, expect } from 'vitest';
import type { Feature, Polygon } from 'geojson';
import { assignMapBordersToCountries } from './assign-countries.js';

function box(lon0: number, lat0: number, lon1: number, lat1: number): Polygon {
	return {
		type: 'Polygon',
		coordinates: [
			[
				[lon0, lat0],
				[lon1, lat0],
				[lon1, lat1],
				[lon0, lat1],
				[lon0, lat0]
			]
		]
	};
}

function feature(geometry: Polygon, props: Record<string, unknown>): Feature {
	return { type: 'Feature', properties: props, geometry };
}

describe('assignMapBordersToCountries', () => {
	it('does not assign axis regions to allied countries', () => {
		const extracted = [
			feature(box(0, 50, 1, 51), { regionId: 'axis-occupied', side: 'axis' })
		];
		const scenario = [
			feature(box(0, 49.5, 0.55, 50.6), { countryCode: 'DE', name: 'Germany' }),
			feature(box(0.5, 49.5, 1.2, 50.6), { countryCode: 'RU', name: 'USSR' })
		];

		const result = assignMapBordersToCountries(extracted, scenario, {
			minFragmentKm2: 1,
			minCoverageRatio: 0.01,
			date: '1942-06-01'
		});
		const de = result.find((f) => f.properties?.countryCode === 'DE');
		const ru = result.find((f) => f.properties?.countryCode === 'RU');

		expect(de?.properties?.source).toContain('mapimport');
		expect(ru?.properties?.source).not.toContain('mapimport');
	});
	it('assigns map fragments to overlapping scenario countries', () => {
		const extracted = [
			feature(box(0, 50, 0.5, 50.5), { regionId: 'axis-occupied', side: 'axis' }),
			feature(box(0.6, 50, 1.1, 50.5), { regionId: 'ussr', countryCode: 'RU', side: 'allies' })
		];
		const scenario = [
			feature(box(0, 49.5, 0.55, 50.6), { countryCode: 'DE', name: 'Germany' }),
			feature(box(0.5, 49.5, 1.2, 50.6), { countryCode: 'RU', name: 'USSR' })
		];

		const result = assignMapBordersToCountries(extracted, scenario, {
			minFragmentKm2: 1,
			minCoverageRatio: 0.01
		});
		const de = result.find((f) => f.properties?.countryCode === 'DE');
		const ru = result.find((f) => f.properties?.countryCode === 'RU');

		expect(de?.properties?.source).toContain('mapimport');
		expect(ru?.properties?.source).toContain('mapimport');
	});
});
