#!/usr/bin/env node
/**
 * Generate a synthetic map image with a single "country" filled with a known
 * color, plus the exact ground-truth boundary in lon/lat.
 *
 * The country is a hand-authored polygon in lon/lat over the plate-carrée
 * bbox, rasterized to pixels. This lets us verify the puller end-to-end:
 * the extracted polygon should match the ground truth to sub-kilometer
 * precision, independent of any real-world basemap.
 */
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { PNG } from 'pngjs';

const __dirname = dirname(fileURLToPath(import.meta.url));
const OUT_DIR = join(__dirname, 'fixtures', 'puller-synthetic');
mkdirSync(OUT_DIR, { recursive: true });

export const SYNTHETIC_BBOX = { west: 10, south: 40, east: 20, north: 50 } as const;
export const SYNTHETIC_WIDTH = 800;
export const SYNTHETIC_HEIGHT = 800;
export const COUNTRY_FILL: [number, number, number] = [200, 40, 40];

/** A hand-authored "country" shape: roughly a hexagonal country with a notch. */
export const GROUND_TRUTH_LONLAT: [number, number][] = [
	[12.0, 49.0],
	[13.5, 49.5],
	[15.0, 49.2],
	[16.0, 48.0],
	[17.5, 47.5],
	[17.0, 46.0],
	[15.5, 45.0],
	[13.5, 45.0],
	[12.0, 46.0],
	[11.0, 47.5],
	[12.0, 49.0]
];

function lonLatToPixel(
	lon: number,
	lat: number,
	width: number,
	height: number
): [number, number] {
	// plate carrée over the bbox
	const x = ((lon - SYNTHETIC_BBOX.west) / (SYNTHETIC_BBOX.east - SYNTHETIC_BBOX.west)) * (width - 1);
	const y = ((SYNTHETIC_BBOX.north - lat) / (SYNTHETIC_BBOX.north - SYNTHETIC_BBOX.south)) * (height - 1);
	return [x, y];
}

/** Ray-casting point-in-polygon on the ground-truth lon/lat polygon. */
export function pointInCountry(lon: number, lat: number): boolean {
	let inside = false;
	for (let i = 0, j = GROUND_TRUTH_LONLAT.length - 1; i < GROUND_TRUTH_LONLAT.length; j = i++) {
		const [xi, yi] = GROUND_TRUTH_LONLAT[i]!;
		const [xj, yj] = GROUND_TRUTH_LONLAT[j]!;
		const intersect =
			yi > lat !== yj > lat && lon < ((xj - xi) * (lat - yi)) / (yj - yi + 1e-12) + xi;
		if (intersect) inside = !inside;
	}
	return inside;
}

export function generateSyntheticMap(): PNG {
	const png = new PNG({ width: SYNTHETIC_WIDTH, height: SYNTHETIC_HEIGHT });
	// near-white background
	for (let i = 0; i < png.data.length; i += 4) {
		png.data[i] = 248;
		png.data[i + 1] = 248;
		png.data[i + 2] = 248;
		png.data[i + 3] = 255;
	}
	// fill the country pixels (supersample 3x3 per pixel for crisp edges)
	for (let py = 0; py < SYNTHETIC_HEIGHT; py++) {
		for (let px = 0; px < SYNTHETIC_WIDTH; px++) {
			let hit = 0;
			for (let sy = 0; sy < 3; sy++) {
				for (let sx = 0; sx < 3; sx++) {
					const fx = px + (sx + 0.5) / 3;
					const fy = py + (sy + 0.5) / 3;
					const [lon, lat] = [
						SYNTHETIC_BBOX.west + (fx / (SYNTHETIC_WIDTH - 1)) * (SYNTHETIC_BBOX.east - SYNTHETIC_BBOX.west),
						SYNTHETIC_BBOX.north - (fy / (SYNTHETIC_HEIGHT - 1)) * (SYNTHETIC_BBOX.north - SYNTHETIC_BBOX.south)
					];
					if (pointInCountry(lon, lat)) hit++;
				}
			}
			if (hit >= 5) {
				const i = (SYNTHETIC_HEIGHT * py + px) * 4;
				png.data[i] = COUNTRY_FILL[0];
				png.data[i + 1] = COUNTRY_FILL[1];
				png.data[i + 2] = COUNTRY_FILL[2];
			}
		}
	}
	return png;
}

function main(): void {
	const png = generateSyntheticMap();
	const pngPath = join(OUT_DIR, 'map.png');
	writeFileSync(pngPath, PNG.sync.write(png));
	console.log(`Wrote ${pngPath} (${SYNTHETIC_WIDTH}x${SYNTHETIC_HEIGHT})`);
}

if (process.argv[1] && resolve(fileURLToPath(import.meta.url)) === process.argv[1]) {
	main();
}
