import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import {
	buildMapimportWw2BorderFeatures,
	WW2_1942_REQUIRED_CODES
} from './build-ww2-snapshot.js';
import { maxGeometryEdgeKm } from './geometry-repair.js';

const FIXTURES = join(dirname(fileURLToPath(import.meta.url)), 'fixtures');
const BORDERS = join(FIXTURES, 'ww2-europe-1942-colored', 'borders-v2.geojson');

describe('buildMapimportWw2BorderFeatures', () => {
	const features = buildMapimportWw2BorderFeatures('1942-06-01', BORDERS);

	it('has at least 15 European polity features', () => {
		expect(features.length).toBeGreaterThanOrEqual(15);
	});

	it('every feature has countryCode and name with polygon geometry', () => {
		for (const feature of features) {
			expect(feature.properties?.countryCode).toBeTruthy();
			expect(feature.properties?.name).toBeTruthy();
			expect(['Polygon', 'MultiPolygon']).toContain(feature.geometry?.type);
		}
	});

	it('includes key WW2 polities DE, VFR, RU, GB', () => {
		const codes = features.map((f) => String(f.properties?.countryCode ?? '').toUpperCase());
		for (const code of ['DE', 'VFR', 'RU', 'GB']) {
			expect(codes).toContain(code);
		}
	});

	it('includes all required 1942 EU codes', () => {
		const codes = new Set(
			features.map((f) => String(f.properties?.countryCode ?? '').toUpperCase())
		);
		for (const code of WW2_1942_REQUIRED_CODES) {
			expect(codes.has(code)).toBe(true);
		}
	});

	it('all features have max edge under 200 km', () => {
		for (const feature of features) {
			const code = String(feature.properties?.countryCode ?? '');
			const geom = feature.geometry;
			if (!geom || (geom.type !== 'Polygon' && geom.type !== 'MultiPolygon')) continue;
			const edge = maxGeometryEdgeKm(geom);
			expect(edge, `${code} max edge ${edge.toFixed(0)} km`).toBeLessThan(200);
		}
	});

	it('has no LineString geometries', () => {
		for (const feature of features) {
			expect(feature.geometry?.type).not.toBe('LineString');
			expect(feature.geometry?.type).not.toBe('MultiLineString');
		}
	});
});
