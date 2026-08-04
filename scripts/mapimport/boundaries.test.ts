import { writeFileSync, unlinkSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { describe, it, expect } from 'vitest';
import { PNG } from 'pngjs';
import { fitAffineTransform } from './affine.js';
import { extractBoundaryPolygons } from './boundaries.js';
import { decodeImageFile } from './image.js';
import { SYNTHETIC_SIZE, syntheticControlPoints } from './synthetic.js';

function createTwoColorImage(): PNG {
	const png = new PNG({ width: SYNTHETIC_SIZE, height: SYNTHETIC_SIZE });
	for (let y = 0; y < SYNTHETIC_SIZE; y++) {
		for (let x = 0; x < SYNTHETIC_SIZE; x++) {
			const idx = (SYNTHETIC_SIZE * y + x) * 4;
			const red = x >= 10 && x < 40 && y >= 20 && y < 50;
			const blue = x >= 55 && x < 85 && y >= 30 && y < 70;
			if (red) {
				png.data[idx] = 255;
				png.data[idx + 1] = 0;
				png.data[idx + 2] = 0;
			} else if (blue) {
				png.data[idx] = 0;
				png.data[idx + 1] = 0;
				png.data[idx + 2] = 255;
			} else {
				png.data[idx] = 240;
				png.data[idx + 1] = 240;
				png.data[idx + 2] = 240;
			}
			png.data[idx + 3] = 255;
		}
	}
	return png;
}

describe('boundary extraction', () => {
	it('extracts two polygon features from a two-color synthetic image', () => {
		const png = createTwoColorImage();
		const path = join(tmpdir(), `mapimport-boundaries-test-${Date.now()}.png`);
		writeFileSync(path, PNG.sync.write(png));
		try {
			const image = decodeImageFile(path);
			const transform = fitAffineTransform(syntheticControlPoints());
			const geojson = extractBoundaryPolygons(image, transform, {
				regions: [
					{ id: 'red', targetColor: '#ff0000', tolerance: 40 },
					{ id: 'blue', targetColor: '#0000ff', tolerance: 40 }
				],
				minRegionPixels: 50,
				simplifyToleranceDeg: 0.001,
				mergeAdjacent: true,
				skipBackground: true
			});

			expect(geojson.features.length).toBe(2);
			for (const feature of geojson.features) {
				expect(['Polygon', 'MultiPolygon']).toContain(feature.geometry?.type);
				expect(feature.properties?.source).toBe('mapimport');
			}
			const ids = geojson.features.map((f) => f.properties?.id).sort();
			expect(ids).toEqual(['blue', 'red']);
		} finally {
			unlinkSync(path);
		}
	});
});
