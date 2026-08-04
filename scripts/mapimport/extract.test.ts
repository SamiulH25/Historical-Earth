import { writeFileSync, unlinkSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { describe, it, expect } from 'vitest';
import { PNG } from 'pngjs';
import { haversineKm } from '../war/v2/geometry.js';
import { buildGeorefRef, fitAffineTransform } from './affine.js';
import { decodeImageFile } from './image.js';
import { buildColorMatcher, extractFrontLines } from './trace.js';
import {
	createSyntheticFrontImage,
	expectedSyntheticLineLonLat,
	syntheticControlPoints
} from './synthetic.js';

function decodeImageFromPngBuffer(buffer: Buffer) {
	const path = join(tmpdir(), `mapimport-test-${Date.now()}.png`);
	writeFileSync(path, buffer);
	try {
		return decodeImageFile(path);
	} finally {
		unlinkSync(path);
	}
}

describe('line extraction', () => {
	it('extracts a synthetic horizontal red front line', () => {
		const png = createSyntheticFrontImage();
		const buffer = PNG.sync.write(png);
		const image = decodeImageFromPngBuffer(buffer);

		const points = syntheticControlPoints();
		const transform = fitAffineTransform(points);
		const ref = buildGeorefRef('synthetic.png', png.width, png.height, points, transform);

		const matcher = buildColorMatcher({ targetColor: '#ff0000', tolerance: 40 });
		const lines = extractFrontLines(image, ref.transform, {
			matcher,
			minComponentPixels: 8,
			simplifyToleranceDeg: 0.001
		});

		expect(lines.length).toBeGreaterThanOrEqual(1);
		const line = lines[0]!;
		expect(line.length).toBeGreaterThanOrEqual(2);

		const expected = expectedSyntheticLineLonLat();
		const startDist = haversineKm(line[0]!, expected[0]!);
		const endDist = haversineKm(line[line.length - 1]!, expected[1]!);
		expect(startDist).toBeLessThan(1);
		expect(endDist).toBeLessThan(1);
	});
});
