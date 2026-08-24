#!/usr/bin/env tsx
import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { fitAffineTransform } from '../../affine.js';
import { pixelToLonLatProjected } from '../../projection.js';
import { haversineKm } from '../../../war/v2/geometry.js';
import type { ControlPoint } from '../../types.js';

const FIXTURE = dirname(fileURLToPath(import.meta.url));

const CITIES: { name: string; lonlat: [number, number]; seed: [number, number] }[] = [
	{ name: 'Helsinki', lonlat: [24.94, 60.17], seed: [55, 130] },
	{ name: 'Leningrad', lonlat: [30.31, 59.93], seed: [305, 185] },
	{ name: 'Moscow', lonlat: [37.62, 55.75], seed: [445, 355] },
	{ name: 'Warsaw', lonlat: [21.01, 52.23], seed: [165, 685] },
	{ name: 'Kiev', lonlat: [30.52, 50.45], seed: [380, 520] },
	{ name: 'Bucharest', lonlat: [26.1, 44.43], seed: [520, 720] },
	{ name: 'Volgograd', lonlat: [44.5, 48.71], seed: [695, 535] },
	{ name: 'Istanbul', lonlat: [28.98, 41.01], seed: [95, 865] }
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
pixels = refine(pixels, 60, 6);
console.log('After coarse:', maxResidual(pixels).toFixed(1), 'km');
pixels = refine(pixels, 18, 3);
console.log('After medium:', maxResidual(pixels).toFixed(1), 'km');
pixels = refine(pixels, 6, 2);
console.log('After fine:', maxResidual(pixels).toFixed(1), 'km');
pixels = refine(pixels, 2, 1);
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
