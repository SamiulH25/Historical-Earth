import { writeFileSync, unlinkSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { describe, it, expect } from 'vitest';
import { PNG } from 'pngjs';
import { fitAffineTransform } from './affine.js';
import { extractComponentRings, pixelRingToPolygon, stripPixelSpikes } from './contour.js';
import { decodeImageFile } from './image.js';
import { buildColorMatcher } from './trace.js';
import {
	createSyntheticFilledRect,
	expectedSyntheticRectBbox,
	syntheticControlPoints
} from './synthetic.js';

function decodeImageFromPngBuffer(buffer: Buffer) {
	const path = join(tmpdir(), `mapimport-contour-test-${Date.now()}.png`);
	writeFileSync(path, buffer);
	try {
		return decodeImageFile(path);
	} finally {
		unlinkSync(path);
	}
}

function polygonBbox(coords: number[][]): {
	lonMin: number;
	lonMax: number;
	latMin: number;
	latMax: number;
} {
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
	return { lonMin, lonMax, latMin, latMax };
}

describe('contour extraction', () => {
	it('traces a synthetic filled rectangle into a closed polygon with expected bbox', () => {
		const rectX = 20;
		const rectY = 30;
		const rectW = 20;
		const rectH = 20;
		const png = createSyntheticFilledRect([255, 0, 0], rectX, rectY, rectW, rectH);
		const buffer = PNG.sync.write(png);
		const image = decodeImageFromPngBuffer(buffer);

		const mask = new Uint8Array(image.width * image.height);
		const matcher = buildColorMatcher({ targetColor: '#ff0000', tolerance: 40 });
		for (let y = 0; y < image.height; y++) {
			for (let x = 0; x < image.width; x++) {
				const idx = (y * image.width + x) * 4;
				const r = image.data[idx]!;
				const g = image.data[idx + 1]!;
				const b = image.data[idx + 2]!;
				if (matcher.matches(r, g, b)) mask[y * image.width + x] = 1;
			}
		}

		const rings = extractComponentRings(mask, image.width, image.height, 50);
		expect(rings.length).toBe(1);

		const ring = rings[0]!;
		const first = ring[0]!;
		const last = ring[ring.length - 1]!;
		expect(first[0]).toBe(last[0]);
		expect(first[1]).toBe(last[1]);

		const transform = fitAffineTransform(syntheticControlPoints());
		const polygon = pixelRingToPolygon(ring, transform, 0.001);
		expect(polygon.type).toBe('Polygon');

		const outer = polygon.coordinates[0]!;
		expect(outer.length).toBeGreaterThanOrEqual(4);

		const actual = polygonBbox(outer);
		const expected = expectedSyntheticRectBbox(rectX, rectY, rectW, rectH);
		expect(actual.lonMin).toBeCloseTo(expected.lonMin, 0);
		expect(actual.lonMax).toBeCloseTo(expected.lonMax, 0);
		expect(actual.latMin).toBeCloseTo(expected.latMin, 0);
		expect(actual.latMax).toBeCloseTo(expected.latMax, 0);
	});
});

describe('stripPixelSpikes', () => {
	it('removes a thin outward vertex from a square ring', () => {
		const ring: [number, number][] = [
			[0, 0],
			[20, 0],
			[20, 10],
			[100, 10],
			[20, 11],
			[20, 20],
			[0, 20],
			[0, 0]
		];
		const stripped = stripPixelSpikes(ring, 3);
		expect(stripped.some(([x, y]) => x === 100 && y === 10)).toBe(false);
		expect(stripped.length).toBeGreaterThanOrEqual(5);
		const first = stripped[0]!;
		const last = stripped[stripped.length - 1]!;
		expect(first[0]).toBe(last[0]);
		expect(first[1]).toBe(last[1]);
	});

	it('is a no-op when spikeWidthPx is 0', () => {
		const ring: [number, number][] = [
			[0, 0],
			[10, 0],
			[10, 10],
			[0, 10],
			[0, 0]
		];
		expect(stripPixelSpikes(ring, 0)).toEqual(ring);
	});
});
