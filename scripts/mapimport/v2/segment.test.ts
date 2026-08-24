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
	it('labels exact palette fills and keeps a white separator unlabeled', () => {
		const png = new PNG({ width: 12, height: 8 });
		for (let y = 0; y < 8; y++) {
			for (let x = 0; x < 12; x++) {
				const o = (y * 12 + x) * 4;
				let rgb: [number, number, number] = [255, 255, 255];
				if (x < 5) rgb = [232, 72, 56];
				else if (x >= 7) rgb = [64, 196, 56];
				png.data[o] = rgb[0];
				png.data[o + 1] = rgb[1];
				png.data[o + 2] = rgb[2];
				png.data[o + 3] = 255;
			}
		}
		const image = { width: 12, height: 8, data: png.data };
		const palette = paletteFileSchema.parse({
			regions: [
				{ id: 'ussr', rgb: [232, 72, 56], side: 'allies', countryCode: 'RU' },
				{ id: 'uk', rgb: [64, 196, 56], side: 'allies', countryCode: 'GB' }
			]
		});
		const result = segmentByPalette(image, { x: 0, y: 0, width: 12, height: 8 }, palette);

		expect(result.regionByLabel.size).toBe(2);
		const counts = new Map<number, number>();
		for (let i = 0; i < result.labels.length; i++) {
			const l = result.labels[i]!;
			counts.set(l, (counts.get(l) ?? 0) + 1);
		}
		// Red fill: 5 columns × 8 rows; green: 5 columns × 8 rows; white seam: 16 px
		expect(counts.get(1)).toBe(40);
		expect(counts.get(2)).toBe(40);
		expect(counts.get(0)).toBe(16);
	});

	it('same-color countries separated by a white border stay separate', () => {
		const png = new PNG({ width: 14, height: 8 });
		for (let y = 0; y < 8; y++) {
			for (let x = 0; x < 14; x++) {
				const o = (y * 14 + x) * 4;
				// Two identical gray fills split by a 1px white border column
				const gray = x === 7 ? 255 : 192;
				png.data[o] = gray;
				png.data[o + 1] = gray;
				png.data[o + 2] = gray;
				png.data[o + 3] = 255;
			}
		}
		const image = { width: 14, height: 8, data: png.data };
		const palette = paletteFileSchema.parse({
			regions: [{ id: 'neutral', rgb: [192, 192, 192], side: 'neutral' }]
		});
		const result = segmentByPalette(image, { x: 0, y: 0, width: 14, height: 8 }, palette);
		// Both halves label as neutral; the white line does not absorb or bridge.
		let left = 0;
		let right = 0;
		for (let y = 0; y < 8; y++) {
			if (result.labels[y * 14 + 3] === 1) left++;
			if (result.labels[y * 14 + 11] === 1) right++;
		}
		expect(left).toBe(8);
		expect(right).toBe(8);
		expect(result.labels[3 * 14 + 7]).toBe(0);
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
