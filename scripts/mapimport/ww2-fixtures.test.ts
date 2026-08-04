import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, it, expect } from 'vitest';
import type { FeatureCollection, LineString } from 'geojson';
import { lineArcLengthKm } from '../war/v2/geometry.js';
import { georefRefSchema, mapKeyframeFragmentSchema } from './types.js';

const FIXTURES = join(dirname(fileURLToPath(import.meta.url)), 'fixtures');

type LonLatBox = { lonMin: number; lonMax: number; latMin: number; latMax: number };

function readJson<T>(path: string): T {
	return JSON.parse(readFileSync(path, 'utf8')) as T;
}

function assertCoordsInBox(coords: number[][], box: LonLatBox): void {
	for (const [lon, lat] of coords) {
		expect(lon).toBeGreaterThanOrEqual(box.lonMin);
		expect(lon).toBeLessThanOrEqual(box.lonMax);
		expect(lat).toBeGreaterThanOrEqual(box.latMin);
		expect(lat).toBeLessThanOrEqual(box.latMax);
	}
}

function collectLineCoords(geojson: FeatureCollection): number[][] {
	const coords: number[][] = [];
	for (const feature of geojson.features) {
		if (feature.geometry?.type === 'LineString') {
			coords.push(...(feature.geometry as LineString).coordinates);
		}
	}
	return coords;
}

function longestLineKm(geojson: FeatureCollection): number {
	let max = 0;
	for (const feature of geojson.features) {
		if (feature.geometry?.type !== 'LineString') continue;
		const len = lineArcLengthKm(
			(feature.geometry as LineString).coordinates as [number, number][]
		);
		if (len > max) max = len;
	}
	return max;
}

const EASTERN_BOX: LonLatBox = { lonMin: 15, lonMax: 60, latMin: 40, latMax: 65 };
const WESTERN_BOX: LonLatBox = { lonMin: -10, lonMax: 25, latMin: 38, latMax: 56 };
const EUROPE_COLORED_BOX: LonLatBox = { lonMin: -10, lonMax: 64, latMin: 35, latMax: 71 };

describe('WW2 real map fixtures', () => {
	describe('ww2-eastern-1942', () => {
		const dir = join(FIXTURES, 'ww2-eastern-1942');

		it('ref.json passes georefRefSchema with sane residuals', () => {
			const ref = georefRefSchema.parse(readJson(join(dir, 'ref.json')));
			expect(ref.residuals.maxKm).toBeLessThan(600);
		});

		it.each(['fronts-black.geojson', 'fronts-green.geojson'])(
			'%s has features in Eastern Front bounds',
			(filename) => {
				const geojson = readJson<FeatureCollection>(join(dir, filename));
				expect(geojson.features.length).toBeGreaterThanOrEqual(1);
				assertCoordsInBox(collectLineCoords(geojson), EASTERN_BOX);
			}
		);

		it.each(['keyframe-black.json', 'keyframe-green.json'])(
			'%s passes mapKeyframeFragmentSchema',
			(filename) => {
				const keyframe = mapKeyframeFragmentSchema.parse(readJson(join(dir, filename)));
				expect(keyframe.date).toBeTruthy();
				expect(keyframe.frontOverrides.length).toBeGreaterThanOrEqual(1);
			}
		);

		it('fronts-black.geojson longest line exceeds 500 km', () => {
			const geojson = readJson<FeatureCollection>(join(dir, 'fronts-black.geojson'));
			expect(longestLineKm(geojson)).toBeGreaterThan(500);
		});
	});

	describe('ww2-western-1944', () => {
		const dir = join(FIXTURES, 'ww2-western-1944');

		it('ref.json passes georefRefSchema with sane residuals', () => {
			const ref = georefRefSchema.parse(readJson(join(dir, 'ref.json')));
			expect(ref.residuals.maxKm).toBeLessThan(600);
		});

		it.each(['fronts-red.geojson', 'fronts-yellow.geojson'])(
			'%s has features in Western Front bounds',
			(filename) => {
				const geojson = readJson<FeatureCollection>(join(dir, filename));
				expect(geojson.features.length).toBeGreaterThanOrEqual(1);
				assertCoordsInBox(collectLineCoords(geojson), WESTERN_BOX);
			}
		);

		it.each(['keyframe-red.json', 'keyframe-yellow.json'])(
			'%s passes mapKeyframeFragmentSchema',
			(filename) => {
				const keyframe = mapKeyframeFragmentSchema.parse(readJson(join(dir, filename)));
				expect(keyframe.date).toBeTruthy();
				expect(keyframe.frontOverrides.length).toBeGreaterThanOrEqual(1);
			}
		);

		it('fronts-red.geojson longest line exceeds 200 km', () => {
			const geojson = readJson<FeatureCollection>(join(dir, 'fronts-red.geojson'));
			expect(longestLineKm(geojson)).toBeGreaterThan(200);
		});
	});

	describe('ww2-europe-1942-colored', () => {
		const dir = join(FIXTURES, 'ww2-europe-1942-colored');

		it('ref.json passes georefRefSchema with sane residuals', () => {
			const ref = georefRefSchema.parse(readJson(join(dir, 'ref.json')));
			expect(ref.residuals.maxKm).toBeLessThan(700);
		});

		it('fronts-ussr.geojson has features in European bounds', () => {
			const geojson = readJson<FeatureCollection>(join(dir, 'fronts-ussr.geojson'));
			expect(geojson.features.length).toBeGreaterThanOrEqual(1);
			assertCoordsInBox(collectLineCoords(geojson), EUROPE_COLORED_BOX);
		});

		it('fronts-ussr.geojson longest line exceeds 800 km', () => {
			const geojson = readJson<FeatureCollection>(join(dir, 'fronts-ussr.geojson'));
			expect(longestLineKm(geojson)).toBeGreaterThan(800);
		});

		it('keyframe-ussr.json passes mapKeyframeFragmentSchema', () => {
			const keyframe = mapKeyframeFragmentSchema.parse(readJson(join(dir, 'keyframe-ussr.json')));
			expect(keyframe.date).toBeTruthy();
			expect(keyframe.frontOverrides.length).toBeGreaterThanOrEqual(1);
		});
	});
});
