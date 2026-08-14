import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { PNG } from 'pngjs';
import { decodeImageFile } from '../image.js';
import { segmentByPalette, rgbToLab, deltaE, morphOpenClose } from './segment.js';
import { paletteFileSchema, pipelineConfigSchema } from './types.js';

const FIXTURE = join(
	import.meta.dirname,
	'../fixtures/ww2-europe-1942-colored'
);

describe('segmentByPalette', () => {
	it('labels pixels by nearest palette color', () => {
		const palette = paletteFileSchema.parse(
			JSON.parse(readFileSync(join(FIXTURE, 'palette.json'), 'utf8'))
		);
		const image = decodeImageFile(join(FIXTURE, 'map.png'));
		const crop = { x: 0, y: 0, width: 200, height: 200 };
		const result = segmentByPalette(image, crop, palette);

		expect(result.width).toBe(200);
		expect(result.height).toBe(200);
		expect(result.labels.length).toBe(200 * 200);
		expect(result.regionByLabel.size).toBe(palette.regions.length);

		let labeled = 0;
		for (let i = 0; i < result.labels.length; i++) {
			if (result.labels[i]! > 0) labeled++;
		}
		expect(labeled).toBeGreaterThan(100);
	});

	it('ignores near-white pixels', () => {
		const png = new PNG({ width: 4, height: 4 });
		for (let i = 0; i < png.data.length; i += 4) {
			png.data[i] = 255;
			png.data[i + 1] = 255;
			png.data[i + 2] = 255;
			png.data[i + 3] = 255;
		}
		const image = { width: 4, height: 4, data: png.data };
		const palette = paletteFileSchema.parse({
			regions: [{ id: 'test', rgb: [232, 72, 56] as [number, number, number] }]
		});
		const result = segmentByPalette(image, { x: 0, y: 0, width: 4, height: 4 }, palette);
		expect(result.labels.every((l) => l === 0)).toBe(true);
	});

	it('lab mode does not assign vichy pink to the axis palette entry', () => {
		const png = new PNG({ width: 2, height: 1 });
		png.data[0] = 100; png.data[1] = 132; png.data[2] = 200; png.data[3] = 255;
		png.data[4] = 248; png.data[5] = 200; png.data[6] = 196; png.data[7] = 255;
		const image = { width: 2, height: 1, data: png.data };
		const palette = paletteFileSchema.parse({
			regions: [
				{ id: 'axis', rgb: [100, 132, 200], maxLabDist: 18 },
				{ id: 'vichy', rgb: [248, 200, 196], maxLabDist: 18 }
			]
		});
		const result = segmentByPalette(image, { x: 0, y: 0, width: 2, height: 1 }, palette, {
			cleanup: false,
			colorSpace: 'lab'
		});
		expect(result.labels[0]).toBe(1);
		expect(result.labels[1]).toBe(2);
	});

	it('lab mode can reject a pixel that RGB mode would accept', () => {
		const png = new PNG({ width: 1, height: 1 });
		png.data[0] = 180; png.data[1] = 80; png.data[2] = 80; png.data[3] = 255;
		const image = { width: 1, height: 1, data: png.data };
		const palette = paletteFileSchema.parse({
			regions: [{ id: 'ussr', rgb: [232, 72, 56], maxDistSq: 40000, maxLabDist: 12 }]
		});
		const rgb = segmentByPalette(image, { x: 0, y: 0, width: 1, height: 1 }, palette, {
			cleanup: false,
			colorSpace: 'rgb'
		});
		const lab = segmentByPalette(image, { x: 0, y: 0, width: 1, height: 1 }, palette, {
			cleanup: false,
			colorSpace: 'lab'
		});
		expect(rgb.labels[0]).toBe(1);
		expect(lab.labels[0]).toBe(0);
	});

	it('labels the colored fixture crop when using pipeline colorSpace and morph opts', () => {
		const palette = paletteFileSchema.parse(
			JSON.parse(readFileSync(join(FIXTURE, 'palette.json'), 'utf8'))
		);
		const pipeline = pipelineConfigSchema.parse(
			JSON.parse(readFileSync(join(FIXTURE, 'pipeline.json'), 'utf8'))
		);
		const image = decodeImageFile(join(FIXTURE, 'map.png'));
		const result = segmentByPalette(image, { x: 400, y: 400, width: 200, height: 200 }, palette, {
			cleanup: pipeline.segmentCleanup,
			colorSpace: pipeline.colorSpace,
			morphOpenRadius: pipeline.morphOpenRadius,
			morphCloseRadius: pipeline.morphCloseRadius
		});
		let labeled = 0;
		for (let i = 0; i < result.labels.length; i++) {
			if (result.labels[i]! > 0) labeled++;
		}
		expect(pipeline.colorSpace).toBe('lab');
		expect(labeled).toBeGreaterThan(100);
	});
});

describe('morphOpenClose', () => {
	it('open radius 1 removes a 1-pixel speckle', () => {
		const w = 5;
		const h = 5;
		const labels = new Uint16Array(w * h);
		labels[2 * w + 2] = 1;
		const out = morphOpenClose(labels, w, h, 1, 0);
		expect(out[2 * w + 2]).toBe(0);
	});

	it('close radius 1 fills a 1-pixel hole', () => {
		const w = 5;
		const h = 5;
		const labels = new Uint16Array(w * h);
		for (let y = 1; y <= 3; y++) {
			for (let x = 1; x <= 3; x++) labels[y * w + x] = 1;
		}
		labels[2 * w + 2] = 0;
		const out = morphOpenClose(labels, w, h, 0, 1);
		expect(out[2 * w + 2]).toBe(1);
	});
});

describe('rgbToLab', () => {
	it('maps white to L near 100 and black to L near 0', () => {
		const white = rgbToLab(255, 255, 255);
		const black = rgbToLab(0, 0, 0);
		expect(white[0]).toBeGreaterThan(95);
		expect(black[0]).toBeLessThan(5);
	});

	it('treats similar blues as farther in Lab than RGB implies', () => {
		const axis = rgbToLab(100, 132, 200);
		const vichy = rgbToLab(248, 200, 196);
		const axisDark = rgbToLab(64, 104, 184);
		expect(deltaE(axis, vichy)).toBeGreaterThan(deltaE(axis, axisDark));
	});
});
