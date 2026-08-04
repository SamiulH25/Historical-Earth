import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, it, expect } from 'vitest';
import type { FeatureCollection, Polygon, MultiPolygon } from 'geojson';
import { borderSnapshotSchema } from '../../src/lib/schemas/data.js';

const FIXTURES = join(dirname(fileURLToPath(import.meta.url)), 'fixtures');
const COLORED_DIR = join(FIXTURES, 'ww2-europe-1942-colored');

function readJson<T>(path: string): T {
	return JSON.parse(readFileSync(path, 'utf8')) as T;
}

function featureBboxSpanKm(feature: { geometry?: Polygon | MultiPolygon | null }): number {
	const coords: number[][] = [];
	const geom = feature.geometry;
	if (!geom) return 0;
	if (geom.type === 'Polygon') {
		for (const ring of geom.coordinates) coords.push(...ring);
	} else if (geom.type === 'MultiPolygon') {
		for (const poly of geom.coordinates) {
			for (const ring of poly) coords.push(...ring);
		}
	}
	let lonMin = Infinity;
	let lonMax = -Infinity;
	let latMin = Infinity;
	let latMax = -Infinity;
	for (const [lon, lat] of coords) {
		lonMin = Math.min(lonMin, lon!);
		lonMax = Math.max(lonMax, lon!);
		latMin = Math.min(latMin, lat!);
		latMax = Math.max(latMax, lat!);
	}
	const latSpanKm = (latMax - latMin) * 111;
	const lonSpanKm = (lonMax - lonMin) * 111 * Math.cos(((latMin + latMax) / 2) * (Math.PI / 180));
	return latSpanKm * lonSpanKm;
}

describe('WW2 europe 1942 colored boundaries', () => {
	const borders = readJson<FeatureCollection>(join(COLORED_DIR, 'borders.geojson'));

	it('has at least 8 polygon region features', () => {
		expect(borders.features.length).toBeGreaterThanOrEqual(8);
		for (const feature of borders.features) {
			expect(['Polygon', 'MultiPolygon']).toContain(feature.geometry?.type);
		}
	});

	it('ussr feature spans more than 1M km² (bbox area proxy)', () => {
		const ussr = borders.features.find((f) => f.properties?.id === 'ussr');
		expect(ussr).toBeTruthy();
		const span = featureBboxSpanKm(ussr!);
		expect(span).toBeGreaterThan(1_000_000);
	});

	it('border snapshot validates against schema', () => {
		const snapshot = readJson(join(COLORED_DIR, 'border-snapshot.json'));
		const parsed = borderSnapshotSchema.parse(snapshot);
		expect(parsed.date).toBe('1942-06-01');
		expect(parsed.geojson.features.length).toBeGreaterThanOrEqual(15);
	});
});
