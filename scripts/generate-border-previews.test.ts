import { describe, expect, it } from 'vitest';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import {
	buildPreviewSnapshot,
	computePreviewStats,
	PREVIEW_SIMPLIFY_TOLERANCE
} from './generate-border-previews.js';
import { borderSnapshotSchema } from '../src/lib/schemas/data.js';

const ROOT = join(import.meta.dirname, '..');
const BORDERS_DIR = join(ROOT, 'static', 'data', 'borders');
const PREVIEW_DIR = join(ROOT, 'static', 'data', 'borders-preview');

describe('border preview generation', () => {
	it('buildPreviewSnapshot reduces size and preserves identity properties', () => {
		const fullPath = join(BORDERS_DIR, '1862-01-01.json');
		const full = borderSnapshotSchema.parse(JSON.parse(readFileSync(fullPath, 'utf8')));
		const preview = buildPreviewSnapshot(full);
		const fullBytes = statSync(fullPath).size;
		const previewBytes = Buffer.byteLength(JSON.stringify(preview), 'utf8');

		expect(preview.geojson.features.length).toBe(full.geojson.features.length);
		expect(previewBytes).toBeLessThan(fullBytes * 0.25);
		expect(previewBytes).toBeLessThan(1024 * 1024);

		const sample = preview.geojson.features[0];
		expect(sample.properties?.name ?? sample.properties?.polity).toBeTruthy();
		expect(sample.geometry.type).toMatch(/Polygon|MultiPolygon/);
	});

	it('every full snapshot has a matching valid preview within size budget', () => {
		const borderFiles = readdirSync(BORDERS_DIR).filter((f) => f.endsWith('.json'));
		const sizes: number[] = [];
		let fullTotal = 0;

		for (const file of borderFiles) {
			const fullPath = join(BORDERS_DIR, file);
			fullTotal += statSync(fullPath).size;
			const previewPath = join(PREVIEW_DIR, file);
			expect(previewPath, `missing preview for ${file}`).toBeTruthy();

			const previewRaw = JSON.parse(readFileSync(previewPath, 'utf8'));
			const preview = borderSnapshotSchema.parse(previewRaw);
			expect(preview.date).toBe(file.replace('.json', ''));
			expect(preview.geojson.features.length).toBeGreaterThan(0);

			const previewBytes = statSync(previewPath).size;
			sizes.push(previewBytes);
			expect(previewBytes, `${file} preview too large`).toBeLessThan(1024 * 1024);
		}

		const stats = computePreviewStats(sizes, fullTotal);
		expect(stats.reductionRatio).toBeGreaterThan(4);
		expect(stats.medianBytes).toBeLessThan(700 * 1024);
		expect(stats.p95Bytes).toBeLessThan(1024 * 1024);
	});

	it('uses coarser simplification than full snapshots', () => {
		expect(PREVIEW_SIMPLIFY_TOLERANCE).toBeGreaterThan(0.015);
	});
});
