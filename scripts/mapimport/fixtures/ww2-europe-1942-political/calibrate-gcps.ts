#!/usr/bin/env tsx
/**
 * Grid-search GCP calibration for points.json.
 * Run from repo root: npx tsx scripts/mapimport/fixtures/ww2-europe-1942-political/calibrate-gcps.ts
 */
import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { fitAffineTransform } from '../../affine.js';
import { pixelToLonLatProjected } from '../../projection.js';
import { haversineKm } from '../../../war/v2/geometry.js';
import type { ControlPoint } from '../../types.js';

const FIXTURE = dirname(fileURLToPath(import.meta.url));

const CITIES: { name: string; lonlat: [number, number]; seed: [number, number] }[] = [
	{ name: 'London', lonlat: [-0.12, 51.5], seed: [457, 1863] },
	{ name: 'Paris', lonlat: [2.35, 48.86], seed: [589, 2154] },
	{ name: 'Berlin', lonlat: [13.4, 52.52], seed: [1367, 1943] },
	{ name: 'Rome', lonlat: [12.5, 41.9], seed: [1359, 2935] },
	{ name: 'Stockholm', lonlat: [18.07, 59.33], seed: [1645, 1320] },
	{ name: 'Moscow', lonlat: [37.6, 55.75], seed: [3099, 1916] },
	{ name: 'Madrid', lonlat: [-3.7, 40.4], seed: [273, 2887] }
];

function maxResidual(pixels: [number, number][]): number {
	const points: ControlPoint[] = pixels.map((pixel, i) => ({
		pixel,
		lonlat: CITIES[i]!.lonlat
	}));
	const transform = fitAffineTransform(points);
	let maxKm = 0;
	for (const p of points) {
		const fitted = pixelToLonLatProjected(transform, 'equirectangular', p.pixel[0], p.pixel[1]);
		maxKm = Math.max(maxKm, haversineKm(p.lonlat, fitted));
	}
	return maxKm;
}

function refine(pixels: [number, number][], radius: number, step: number): [number, number][] {
	const out = pixels.map((p) => [...p] as [number, number]);
	for (let pass = 0; pass < 3; pass++) {
		for (let ci = 0; ci < CITIES.length; ci++) {
			let best = out[ci]!;
			let bestMax = maxResidual(out);
			for (let dy = -radius; dy <= radius; dy += step) {
				for (let dx = -radius; dx <= radius; dx += step) {
					const trial = out.map((p, i) =>
						i === ci ? ([p[0] + dx, p[1] + dy] as [number, number]) : p
					);
					const m = maxResidual(trial);
					if (m < bestMax) {
						bestMax = m;
						best = trial[ci]!;
					}
				}
			}
			out[ci] = best;
		}
	}
	return out;
}

let pixels = CITIES.map((c) => [...c.seed] as [number, number]);
console.log('Initial max residual:', maxResidual(pixels).toFixed(1), 'km');

// Coarse then fine grid search
pixels = refine(pixels, 80, 8);
console.log('After coarse:', maxResidual(pixels).toFixed(1), 'km');
pixels = refine(pixels, 24, 4);
console.log('After medium:', maxResidual(pixels).toFixed(1), 'km');
pixels = refine(pixels, 8, 2);
console.log('After fine:', maxResidual(pixels).toFixed(1), 'km');
pixels = refine(pixels, 3, 1);
const finalMax = maxResidual(pixels);
console.log('Final max residual:', finalMax.toFixed(1), 'km');

const points = {
	points: CITIES.map((c, i) => ({
		pixel: pixels[i]!,
		lonlat: c.lonlat
	}))
};

for (let i = 0; i < CITIES.length; i++) {
	console.log(`  ${CITIES[i]!.name}: [${pixels[i]!.join(', ')}]`);
}

writeFileSync(join(FIXTURE, 'points.json'), `${JSON.stringify(points, null, '\t')}\n`);
console.log('Wrote points.json');

if (finalMax > 80) {
	console.error(`WARNING: max residual ${finalMax.toFixed(1)} km exceeds 80 km target`);
	process.exit(1);
}
