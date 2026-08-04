import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import type { Feature, FeatureCollection } from 'geojson';
import { buildWorldBorderGeoJSON } from '../world-borders.js';

function geometryHash(geojson: FeatureCollection, countryCode: string): string {
	const feature = geojson.features.find(
		(f) => String(f.properties?.countryCode ?? '').toUpperCase() === countryCode
	);
	expect(feature, `missing polity ${countryCode}`).toBeDefined();
	return createHash('sha256').update(JSON.stringify((feature as Feature).geometry)).digest('hex');
}

describe('Civil War sub-year border snapshots', () => {
	it('produces different Union/CSA geometry across 1862 recapture dates', async () => {
		const jan = await buildWorldBorderGeoJSON('1862-01-01');
		const mar = await buildWorldBorderGeoJSON('1862-03-01');
		const sep = await buildWorldBorderGeoJSON('1862-09-01');

		const janUnion = geometryHash(jan, 'US');
		const marUnion = geometryHash(mar, 'US');
		const sepUnion = geometryHash(sep, 'US');

		const janCsa = geometryHash(jan, 'CSA');
		const marCsa = geometryHash(mar, 'CSA');
		const sepCsa = geometryHash(sep, 'CSA');

		// Tennessee recaptured 1862-03-01 — Union grows, CSA shrinks.
		expect(marUnion).not.toBe(janUnion);
		expect(marCsa).not.toBe(janCsa);

		// Arkansas recaptured 1862-09-01 — further Union advance.
		expect(sepUnion).not.toBe(marUnion);
		expect(sepCsa).not.toBe(marCsa);
	}, 120_000);
});
