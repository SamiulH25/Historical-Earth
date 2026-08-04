import { describe, expect, it } from 'vitest';
import type { Feature } from 'geojson';
import {
	EARLY_MODERN_FROM,
	EARLY_MODERN_TO,
	filterEarlyModernAreaThreshold,
	filterEarlyModernRenderFeatures,
	isEarlyModernYear,
	OVERLAP_RESOLUTION_RULES,
	resolveOverlappingPolities
} from './overlaps.js';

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

describe('overlaps', () => {
	it('isEarlyModernYear boundaries', () => {
		expect(isEarlyModernYear(1599)).toBe(false);
		expect(isEarlyModernYear(EARLY_MODERN_FROM)).toBe(true);
		expect(isEarlyModernYear(EARLY_MODERN_TO)).toBe(true);
		expect(isEarlyModernYear(1801)).toBe(false);
	});

	it('drops HRE overlay when German constituent states are present', () => {
		const input = [
			feature('Holy Roman Empire', { countryCode: 'DE' }),
			feature('Bavaria', { countryCode: 'DE' }),
			feature('Saxony', { countryCode: 'DE' })
		];
		const result = resolveOverlappingPolities(input, 1650);
		expect(result.map((f) => f.properties?.polity)).toEqual(['Bavaria', 'Saxony']);
	});

	it('drops Qing Empire when China core is present', () => {
		const input = [
			feature('Qing Empire', { countryCode: 'CN' }),
			feature('China', { countryCode: 'CN' })
		];
		const result = resolveOverlappingPolities(input, 1750);
		expect(result.map((f) => f.properties?.polity)).toEqual(['China']);
	});

	it('drops Mughal constituent mosaic while Mughal Empire is present', () => {
		const input = [
			feature('Mughal Empire', { countryCode: 'IN' }),
			feature('Rajputana', { countryCode: 'IN' }),
			feature('Bengal', { countryCode: 'IN' })
		];
		const result = resolveOverlappingPolities(input, 1700);
		expect(result.map((f) => f.properties?.polity)).toEqual(['Mughal Empire']);
	});

	it('drops French Consulate when France (FR) is present', () => {
		const input = [
			feature('France', { countryCode: 'FR' }),
			feature('French Consulate', { countryCode: 'FR' })
		];
		const result = resolveOverlappingPolities(input, 1800);
		expect(result.map((f) => f.properties?.polity)).toEqual(['France']);
	});

	it('drops Austrian Empire before 1804', () => {
		const input = [
			feature('Austrian Empire', { countryCode: 'AT' }),
			feature('Habsburg Monarchy', { countryCode: 'AT' })
		];
		const result = resolveOverlappingPolities(input, 1800);
		expect(result.map((f) => f.properties?.polity)).toEqual(['Habsburg Monarchy']);
	});

	it('applies regime name priority for ZA duplicates', () => {
		const input = [
			feature('British Cape Colony', { countryCode: 'ZA' }),
			feature('Cape Colony', { countryCode: 'ZA' })
		];
		const result = resolveOverlappingPolities(input, 1800);
		expect(result.map((f) => f.properties?.polity)).toEqual(['Cape Colony']);
	});

	it('drops uncoded basemap features at 1800 but not at 1880', () => {
		const input = [feature('Inca Empire', { source: 'aourednik/historical-basemaps' })];
		expect(filterEarlyModernRenderFeatures(input, 1800)).toHaveLength(0);
		expect(filterEarlyModernRenderFeatures(input, 1880)).toHaveLength(1);
	});

	it('drops tiny uncoded fragments below area threshold at 1800', () => {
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
		const result = filterEarlyModernAreaThreshold([tiny, large], 1800, 25_000);
		expect(result.map((f) => f.properties?.polity)).toEqual(['Mali Empire']);
	});

	it('overlap rules cover the full early-modern window', () => {
		for (const rule of OVERLAP_RESOLUTION_RULES) {
			expect(rule.fromYear).toBeGreaterThanOrEqual(EARLY_MODERN_FROM);
			expect(rule.toYear).toBeLessThanOrEqual(EARLY_MODERN_TO + 6);
		}
	});
});

describe('validate-overlaps failure detection', () => {
	it('detects overlap when HRE rule is bypassed', () => {
		const hre = feature('Holy Roman Empire', { countryCode: 'DE' });
		const bavaria = {
			...feature('Bavaria', { countryCode: 'DE' }),
			geometry: {
				type: 'Polygon' as const,
				coordinates: [
					[
						[0, 0],
						[2, 0],
						[2, 2],
						[0, 2],
						[0, 0]
					]
				]
			}
		};
		const unresolved = [hre, bavaria];
		const resolved = resolveOverlappingPolities(unresolved, 1650);
		expect(resolved.length).toBeLessThan(unresolved.length);
	});
});
