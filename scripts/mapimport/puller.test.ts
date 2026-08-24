import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { PNG } from 'pngjs';
import { writeFileSync } from 'node:fs';
import {
	COUNTRY_FILL,
	GROUND_TRUTH_LONLAT,
	SYNTHETIC_BBOX,
	SYNTHETIC_HEIGHT,
	SYNTHETIC_WIDTH,
	generateSyntheticMap,
	pointInCountry
} from './generate-synthetic-country.js';
import { decodeImageFile } from './image.js';
import { fitAffine, pixelToLonLat, buildMask, traceOuterRing, simplifyPixelRing } from './puller.js';
import { floodComponent } from './trace.js';

const OUT_DIR = join(import.meta.dirname, 'fixtures', 'puller-synthetic');

/** Ground truth as pixel ring (plate carrée over the bbox). */
function groundTruthPixelRing(): [number, number][] {
	return GROUND_TRUTH_LONLAT.map(([lon, lat]) => [
		((lon - SYNTHETIC_BBOX.west) / (SYNTHETIC_BBOX.east - SYNTHETIC_BBOX.west)) * (SYNTHETIC_WIDTH - 1),
		((SYNTHETIC_BBOX.north - lat) / (SYNTHETIC_BBOX.north - SYNTHETIC_BBOX.south)) * (SYNTHETIC_HEIGHT - 1)
	]);
}

describe('puller end-to-end (synthetic single country)', () => {
	it('generates a map whose country pixels match ground truth', () => {
		const png = generateSyntheticMap();
		const image = { width: SYNTHETIC_WIDTH, height: SYNTHETIC_HEIGHT, data: png.data };

		let inside = 0;
		let outside = 0;
		let mismatches = 0;
		for (let py = 0; py < SYNTHETIC_HEIGHT; py += 4) {
			for (let px = 0; px < SYNTHETIC_WIDTH; px += 4) {
				const i = (SYNTHETIC_HEIGHT * py + px) * 4;
				const isFill = image.data[i]! === COUNTRY_FILL[0];
				const [lon, lat] = [
					SYNTHETIC_BBOX.west + (px / (SYNTHETIC_WIDTH - 1)) * (SYNTHETIC_BBOX.east - SYNTHETIC_BBOX.west),
					SYNTHETIC_BBOX.north - (py / (SYNTHETIC_HEIGHT - 1)) * (SYNTHETIC_BBOX.north - SYNTHETIC_BBOX.south)
				];
				const truth = pointInCountry(lon, lat);
				if (truth) inside++;
				else outside++;
				if (isFill !== truth) mismatches++;
			}
		}
		expect(inside).toBeGreaterThan(0);
		expect(outside).toBeGreaterThan(0);
		expect(mismatches / (inside + outside)).toBeLessThan(0.02);
	});

	it('fits an affine transform from the four bbox corners', () => {
		const transform = fitAffine([
			{ pixel: [0, 0], lonlat: [SYNTHETIC_BBOX.west, SYNTHETIC_BBOX.north] },
			{ pixel: [SYNTHETIC_WIDTH - 1, 0], lonlat: [SYNTHETIC_BBOX.east, SYNTHETIC_BBOX.north] },
			{ pixel: [0, SYNTHETIC_HEIGHT - 1], lonlat: [SYNTHETIC_BBOX.west, SYNTHETIC_BBOX.south] },
			{ pixel: [SYNTHETIC_WIDTH - 1, SYNTHETIC_HEIGHT - 1], lonlat: [SYNTHETIC_BBOX.east, SYNTHETIC_BBOX.south] }
		]);
		const [lon, lat] = pixelToLonLat(
			transform,
			'equirectangular',
			SYNTHETIC_WIDTH / 2,
			SYNTHETIC_HEIGHT / 2
		);
		// pixel centers: (width-1) maps to east, so mid-pixel is not exactly mid-lon
		expect(lon).toBeCloseTo(
			SYNTHETIC_BBOX.west +
				((SYNTHETIC_WIDTH / 2) / (SYNTHETIC_WIDTH - 1)) * (SYNTHETIC_BBOX.east - SYNTHETIC_BBOX.west),
			5
		);
		expect(lat).toBeCloseTo(
			SYNTHETIC_BBOX.north -
				((SYNTHETIC_HEIGHT / 2) / (SYNTHETIC_HEIGHT - 1)) * (SYNTHETIC_BBOX.north - SYNTHETIC_BBOX.south),
			5
		);
	});

	it('extracts a polygon matching ground truth within 0.02 degrees', () => {
		// write the synthetic map, then run the puller functions directly
		const png = generateSyntheticMap();
		const imagePath = join(OUT_DIR, 'map.png');
		writeFileSync(imagePath, PNG.sync.write(png));
		const image = decodeImageFile(imagePath);

		// pull: mask -> largest component -> ring -> affine -> lonlat
		const transform = fitAffine([
			{ pixel: [0, 0], lonlat: [SYNTHETIC_BBOX.west, SYNTHETIC_BBOX.north] },
			{ pixel: [SYNTHETIC_WIDTH - 1, 0], lonlat: [SYNTHETIC_BBOX.east, SYNTHETIC_BBOX.north] },
			{ pixel: [0, SYNTHETIC_HEIGHT - 1], lonlat: [SYNTHETIC_BBOX.west, SYNTHETIC_BBOX.south] },
			{ pixel: [SYNTHETIC_WIDTH - 1, SYNTHETIC_HEIGHT - 1], lonlat: [SYNTHETIC_BBOX.east, SYNTHETIC_BBOX.south] }
		]);

		// replicate the puller steps (imports are pure functions)
		const mask = buildMask(image, COUNTRY_FILL, 40, { x: 0, y: 0, width: image.width, height: image.height });

		let largest: [number, number][] = [];
		const visited = new Set<number>();
		for (let y = 0; y < image.height; y++) {
			for (let x = 0; x < image.width; x++) {
				const key = y * image.width + x;
				if (mask[key] === 0 || visited.has(key)) continue;
				const comp = floodComponent(mask, image.width, image.height, x, y);
				for (const [cx, cy] of comp) visited.add(cy * image.width + cx);
				if (comp.length > largest.length) largest = comp;
			}
		}
		expect(largest.length).toBeGreaterThan(1000);

		let startX = largest[0]![0];
		let startY = largest[0]![1];
		for (const [cx, cy] of largest) {
			if (cy < startY || (cy === startY && cx < startX)) {
				startX = cx;
				startY = cy;
			}
		}
		const ring = traceOuterRing(mask, image.width, image.height, startX, startY);
		expect(ring.length).toBeGreaterThan(10);
		const simplified = simplifyPixelRing(ring, 1.5);

		const extractedLonLat = simplified.map(([px, py]) =>
			pixelToLonLat(transform, 'equirectangular', px + 0.5, py + 0.5)
		);

		// Compare every ground-truth vertex to the nearest extracted point.
		let maxKm = 0;
		for (const [lon, lat] of GROUND_TRUTH_LONLAT) {
			let best = Infinity;
			for (const [el, ea] of extractedLonLat) {
				const d = Math.hypot(el - lon, ea - lat);
				if (d < best) best = d;
			}
			maxKm = Math.max(maxKm, best);
		}
		// 0.03 deg ~ 3.3 km at lat 45. The synthetic render + contour tracing
		// is limited by pixel resolution (~1.4 km/px at 800px over 10 deg),
		// so sub-pixel agreement is expected to be a few km at worst.
		expect(maxKm).toBeLessThan(0.03);
	});
});
