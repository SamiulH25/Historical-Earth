import { describe, it, expect } from 'vitest';
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { georefFixture, extractBordersFromFixture, loadPipelineConfig } from './extract.js';

const ROOT = join(import.meta.dirname, '..', '..', '..');
const FIXTURE = 'ww2-europe-1942-colored';
const FIXTURE_DIR = join(import.meta.dirname, '../fixtures', FIXTURE);
const RUN_CLI = join(ROOT, 'scripts/mapimport/v2/run-pipeline.ts');
const TSX = join(ROOT, 'node_modules/.bin/tsx');

describe('mapimport v2 pipeline', () => {
	it('georefs fixture under 80 km', () => {
		const pipeline = loadPipelineConfig(FIXTURE_DIR);
		const { maxKm } = georefFixture(FIXTURE_DIR, pipeline);
		expect(maxKm).toBeLessThan(pipeline.maxGeorefResidualKm);
	});

	it(
		'extracts border regions from europe fixture',
		() => {
			const pipeline = loadPipelineConfig(FIXTURE_DIR);
			georefFixture(FIXTURE_DIR, pipeline);
			const geojson = extractBordersFromFixture(FIXTURE_DIR, pipeline);
			expect(geojson.geo.features.length).toBeGreaterThanOrEqual(4);
			for (const f of geojson.geo.features) {
				expect(f.properties?.source).toBe('mapimport-v2');
				expect(f.geometry).toBeTruthy();
			}
		},
		120_000
	);

	it(
		'CLI writes country-assigned borders',
		() => {
			const result = spawnSync(TSX, [RUN_CLI, '--fixture', FIXTURE, '--force-georef'], {
				cwd: ROOT,
				encoding: 'utf8',
				timeout: 120_000
			});
			expect(result.status).toBe(0);
			const countryPath = join(FIXTURE_DIR, 'borders-by-country.geojson');
			expect(existsSync(countryPath)).toBe(true);
			const geojson = JSON.parse(readFileSync(countryPath, 'utf8'));
			expect(geojson.features.length).toBeGreaterThan(10);
			expect(geojson.features[0]?.properties?.countryCode).toBeTruthy();
		},
		120_000
	);
});
