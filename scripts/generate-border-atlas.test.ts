import { describe, expect, it } from 'vitest';
import { readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import {
	ATLAS_SIMPLIFY_TOLERANCE,
	buildCompactPolities,
	compactGeometry,
	quantizeCoord
} from './generate-border-atlas.js';
import { borderSnapshotSchema } from '../src/lib/schemas/data.js';
import { expandCompactGeometry } from '../src/lib/data/borderAtlasSchema.js';

describe('generate-border-atlas', () => {
	it('compactGeometry quantizes coordinates', () => {
		const geom = expandCompactGeometry(
			compactGeometry({
				type: 'Polygon',
				coordinates: [
					[
						[-120.123456, 35.987654],
						[-80.111111, 35.222222],
						[-80.111111, 45.333333],
						[-120.123456, 35.987654]
					]
				]
			})!
		);
		expect(geom.coordinates[0][0][0]).toBe(-120.1);
		expect(quantizeCoord(35.987654)).toBe(36);
	});

	it('buildCompactPolities produces smaller output than full snapshot', () => {
		const fullPath = join(import.meta.dirname, '../static/data/borders/1862-01-01.json');
		const full = borderSnapshotSchema.parse(JSON.parse(readFileSync(fullPath, 'utf8')));
		const polities = buildCompactPolities(full.geojson);
		const compactBytes = Buffer.byteLength(JSON.stringify(polities));
		const fullBytes = statSync(fullPath).size;
		expect(compactBytes).toBeLessThan(fullBytes * 0.05);
		expect(ATLAS_SIMPLIFY_TOLERANCE).toBeGreaterThan(0.1);
	});
});
