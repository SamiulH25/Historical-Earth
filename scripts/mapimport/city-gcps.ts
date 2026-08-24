#!/usr/bin/env tsx
/**
 * Locate city labels in a scanned map by searching for dark pixel clusters
 * near expected positions, producing dense control points across a region.
 *
 * The affine from ref.json gives an approximate position for each known city;
 * this scans a small window around it for the darkest text cluster and
 * reports the refined pixel. This turns a handful of well-known city
 * coordinates into dense GCPs that cover the whole country being extracted.
 */
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { decodeImageFile } from './image.js';

interface CitySeed {
	name: string;
	lonlat: [number, number];
	/** Expected pixel from the coarse affine (filled by caller). */
	pixel?: [number, number];
}

export interface CityGcpResult {
	city: string;
	pixel: [number, number];
	lonlat: [number, number];
	quality: number;
}

/**
 * Find the darkest connected cluster near (cx, cy) within `radius` px.
 * Returns the centroid of the darkest 5x5 block.
 */
export function locateCityLabel(
	image: { width: number; height: number; data: Uint8Array },
	cx: number,
	cy: number,
	radius = 60
): { pixel: [number, number]; quality: number } | null {
	const { width, height, data } = image;
	const x0 = Math.max(0, Math.round(cx - radius));
	const x1 = Math.min(width - 1, Math.round(cx + radius));
	const y0 = Math.max(0, Math.round(cy - radius));
	const y1 = Math.min(height - 1, Math.round(cy + radius));

	let bestScore = 0;
	let bestX = cx;
	let bestY = cy;
	let found = false;

	// Score each pixel by darkness; then find the densest dark cluster via a
	// sliding window.
	const dark = new Float32Array((x1 - x0 + 1) * (y1 - y0 + 1));
	for (let y = y0; y <= y1; y++) {
		for (let x = x0; x <= x1; x++) {
			const i = (y * width + x) * 4;
			const lum = (data[i]! + data[i + 1]! + data[i + 2]!) / 3;
			const darkness = 255 - lum;
			dark[(y - y0) * (x1 - x0 + 1) + (x - x0)] = darkness;
		}
	}

	// 7x7 window density
	const win = 7;
	for (let y = 0; y + win <= y1 - y0 + 1; y++) {
		for (let x = 0; x + win <= x1 - x0 + 1; x++) {
			let score = 0;
			for (let dy = 0; dy < win; dy++) {
				for (let dx = 0; dx < win; dx++) {
					score += dark[(y + dy) * (x1 - x0 + 1) + (x + dx)]!;
				}
			}
			if (score > bestScore) {
				bestScore = score;
				bestX = x0 + x + Math.floor(win / 2);
				bestY = y0 + y + Math.floor(win / 2);
				found = true;
			}
		}
	}

	if (!found) return null;
	// quality 0..1
	return { pixel: [bestX, bestY], quality: Math.min(1, bestScore / (win * win * 255)) };
}

/** Convert a coarse affine (pixel->lonlat) to its inverse for lonlat->pixel. */
export function invertAffine(forward: [[number, number, number], [number, number, number]]) {
	const [a, b, c] = forward[0]!;
	const [d, e, f] = forward[1]!;
	const det = a * e - b * d;
	if (Math.abs(det) < 1e-12) throw new Error('non-invertible affine');
	const ia = e / det;
	const ib = -b / det;
	const id = -d / det;
	const ie = a / det;
	return [
		[ia, ib, -(ia * c + ib * f)],
		[id, ie, -(id * c + ie * f)]
	] as [[number, number, number], [number, number, number]];
}

/**
 * Build dense GCPs from city seeds + a coarse affine.
 * Returns the located city GCPs (only ones with a confident label match).
 */
export function citiesToGcps(
	image: { width: number; height: number; data: Uint8Array },
	coarseAffine: [[number, number, number], [number, number, number]],
	seeds: CitySeed[],
	opts: { radius?: number; minQuality?: number } = {}
): CityGcpResult[] {
	const inv = invertAffine(coarseAffine);
	const radius = opts.radius ?? 60;
	const minQuality = opts.minQuality ?? 0.1;

	const results: CityGcpResult[] = [];
	for (const seed of seeds) {
		const [lon, lat] = seed.lonlat;
		const cx = inv[0]![0]! * lon + inv[0]![1]! * lat + inv[0]![2]!;
		const cy = inv[1]![0]! * lon + inv[1]![1]! * lat + inv[1]![2]!;
		const found = locateCityLabel(image, cx, cy, radius);
		if (!found || found.quality < minQuality) continue;
		results.push({
			city: seed.name,
			pixel: found.pixel,
			lonlat: seed.lonlat,
			quality: found.quality
		});
	}
	return results;
}

// CLI
function main(): void {
	const fixture = process.argv[2];
	if (!fixture) {
		console.error('Usage: tsx scripts/mapimport/city-gcps.ts <fixture-dir>');
		process.exit(1);
	}
	const image = decodeImageFile(join(fixture, 'map.png'));
	const ref = JSON.parse(readFileSync(join(fixture, 'ref.json'), 'utf8')) as {
		transform: { forward: [[number, number, number], [number, number, number]] };
	};
	const seeds: CitySeed[] = [
		{ name: 'London', lonlat: [-0.12, 51.5] },
		{ name: 'Paris', lonlat: [2.35, 48.86] },
		{ name: 'Berlin', lonlat: [13.4, 52.52] },
		{ name: 'Rome', lonlat: [12.5, 41.9] },
		{ name: 'Stockholm', lonlat: [18.07, 59.33] },
		{ name: 'Moscow', lonlat: [37.6, 55.75] },
		{ name: 'Madrid', lonlat: [-3.7, 40.4] },
		{ name: 'Kiev', lonlat: [30.5, 50.45] },
		{ name: 'Minsk', lonlat: [27.5, 53.9] },
		{ name: 'Kharkov', lonlat: [36.2, 50.0] },
		{ name: 'Stalingrad', lonlat: [44.5, 48.7] },
		{ name: 'Odessa', lonlat: [30.7, 46.5] },
		{ name: 'Leningrad', lonlat: [30.3, 59.9] },
		{ name: 'Murmansk', lonlat: [33.1, 68.9] },
		{ name: 'Arkhangelsk', lonlat: [40.5, 64.5] },
		{ name: 'Gorky', lonlat: [44.0, 56.3] }
	];
	const gcps = citiesToGcps(image, ref.transform.forward, seeds, { radius: 80 });
	console.log(`Located ${gcps.length}/${seeds.length} city labels`);
	for (const g of gcps) {
		console.log(`  ${g.city.padEnd(12)} pixel [${g.pixel.join(', ')}] quality ${g.quality.toFixed(2)}`);
	}
	writeFileSync(
		join(fixture, 'city-gcps.json'),
		`${JSON.stringify({ points: gcps.map((g) => ({ pixel: g.pixel, lonlat: g.lonlat })) }, null, 2)}\n`
	);
	console.log('Wrote city-gcps.json');
}

if (process.argv[1] && resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url))) {
	main();
}
