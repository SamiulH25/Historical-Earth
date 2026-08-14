import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { loadPipelineConfig } from './extract.js';
import { paletteFileSchema, pipelineConfigSchema } from './types.js';

describe('pipelineConfigSchema defaults', () => {
	it('keeps current behavior when new fields are omitted', () => {
		const parsed = pipelineConfigSchema.parse({
			crop: { x: 0, y: 0, width: 10, height: 10 }
		});
		expect(parsed.colorSpace).toBe('rgb');
		expect(parsed.morphOpenRadius).toBe(0);
		expect(parsed.morphCloseRadius).toBe(0);
		expect(parsed.gcpOutlierKm).toBeUndefined();
		expect(parsed.spikeWidthPx).toBe(0);
		expect(parsed.keepHoles).toBe(false);
		expect(parsed.preferMapGeometry).toBe(false);
		expect(parsed.segmentCleanup).toBe(true);
		expect(parsed.simplifyPixelRadius).toBe(1.5);
	});

	it('europe fixture config parses new optional fields', () => {
		const pipeline = loadPipelineConfig(
			join(import.meta.dirname, '../fixtures/ww2-europe-1942-colored')
		);
		expect(pipeline.colorSpace).toBe('lab');
		expect(pipeline.preferMapGeometry).toBe(true);
	});

	it('colored fixture opts into every new pipeline flag', () => {
		const raw = JSON.parse(
			readFileSync(
				join(import.meta.dirname, '../fixtures/ww2-europe-1942-colored/pipeline.json'),
				'utf8'
			)
		);
		const parsed = pipelineConfigSchema.parse(raw);
		expect(parsed.colorSpace).toBe('lab');
		expect(parsed.morphOpenRadius).toBe(1);
		expect(parsed.morphCloseRadius).toBe(1);
		expect(parsed.gcpOutlierKm).toBe(25);
		expect(parsed.spikeWidthPx).toBe(3);
		expect(parsed.keepHoles).toBe(true);
		expect(parsed.preferMapGeometry).toBe(true);
	});

	it('political fixture opts into spike stripping and holes', () => {
		const raw = JSON.parse(
			readFileSync(
				join(import.meta.dirname, '../fixtures/ww2-europe-1942-political/pipeline.json'),
				'utf8'
			)
		);
		const parsed = pipelineConfigSchema.parse(raw);
		expect(parsed.spikeWidthPx).toBe(3);
		expect(parsed.keepHoles).toBe(true);
	});
});

describe('paletteRegionSchema', () => {
	it('allows optional maxLabDist', () => {
		const parsed = paletteFileSchema.parse({
			regions: [{ id: 'ussr', rgb: [232, 72, 56], maxLabDist: 18 }]
		});
		expect(parsed.regions[0]!.maxLabDist).toBe(18);
	});
});
