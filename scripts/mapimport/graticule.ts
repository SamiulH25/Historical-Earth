#!/usr/bin/env tsx
/**
 * Detect graticule (lat/lon grid) intersections in a scanned map and turn
 * them into dense control points for the piecewise georeferencer.
 *
 * Strategy:
 *   - scan rows/columns for runs of dark pixels (grid lines)
 *   - group consecutive runs into horizontal/vertical line bands
 *   - intersect each horizontal band centerline with each vertical band
 *     centerline -> pixel intersection
 *   - assign the known lon/lat to each graticule line by matching the
 *     evenly-spaced grid to the map's geographic bounds
 *
 * This only works for maps that have a visible, evenly-spaced graticule
 * (common on historical atlas maps). If none is found, fall back to the
 * author-supplied control points.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { decodeImageFile } from './image.js';
import { detectContentBounds } from './v2/georef-bounds.js';

export interface GraticuleResult {
	points: { pixel: [number, number]; lonlat: [number, number] }[];
	horizontalLines: { y: number; lon?: number }[];
	verticalLines: { x: number; lat?: number }[];
}

interface Band {
	start: number;
	end: number;
	center: number;
}

/** Group 1D run-ends into bands separated by at least `gap` pixels. */
function runsToBands(runs: [number, number][], gap: number): Band[] {
	const bands: Band[] = [];
	for (const [start, end] of runs) {
		const last = bands[bands.length - 1];
		if (last && start - last.end <= gap) {
			last.end = Math.max(last.end, end);
			last.center = Math.round((last.start + last.end) / 2);
		} else {
			bands.push({ start, end, center: Math.round((start + end) / 2) });
		}
	}
	return bands;
}

/**
 * Detect grid lines by looking for rows/columns that have many dark pixels
 * along a straight line (the graticule). Returns band centers.
 */
export function detectGraticuleLines(
	image: { width: number; height: number; data: Uint8Array },
	bounds: { x: number; y: number; width: number; height: number },
	opts: { darkThreshold?: number; minLinePixels?: number } = {}
): { horizontal: Band[]; vertical: Band[] } {
	const { width, height, data } = image;
	const darkThreshold = opts.darkThreshold ?? 100;
	const minLinePixels = opts.minLinePixels ?? Math.round(bounds.width * 0.35);

	// A pixel is "dark" if its luminance is low (grid lines are usually black/grey).
	const isDark = (x: number, y: number): boolean => {
		const i = (y * width + x) * 4;
		const r = data[i]!;
		const g = data[i + 1]!;
		const b = data[i + 2]!;
		return (r + g + b) / 3 < darkThreshold;
	};

	// Horizontal bands: rows where many columns are dark.
	const hRuns: [number, number][] = [];
	for (let y = bounds.y; y < bounds.y + bounds.height; y++) {
		let count = 0;
		for (let x = bounds.x; x < bounds.x + bounds.width; x++) {
			if (isDark(x, y)) count++;
		}
		if (count >= minLinePixels) {
			if (hRuns.length > 0 && hRuns[hRuns.length - 1]![1] === y - 1) {
				hRuns[hRuns.length - 1]![1] = y;
			} else {
				hRuns.push([y, y]);
			}
		}
	}
	const horizontal = runsToBands(hRuns, 3);

	// Vertical bands: columns where many rows are dark.
	const vRuns: [number, number][] = [];
	for (let x = bounds.x; x < bounds.x + bounds.width; x++) {
		let count = 0;
		for (let y = bounds.y; y < bounds.y + bounds.height; y++) {
			if (isDark(x, y)) count++;
		}
		if (count >= minLinePixels) {
			if (vRuns.length > 0 && vRuns[vRuns.length - 1]![1] === x - 1) {
				vRuns[vRuns.length - 1]![1] = x;
			} else {
				vRuns.push([x, x]);
			}
		}
	}
	const vertical = runsToBands(vRuns, 3);

	return { horizontal, vertical };
}

/**
 * Assign lon/lat to grid lines by fitting the detected line spacing to the
 * map's geographic bounds. Assumes an evenly-spaced graticule.
 */
export function assignGraticuleCoords(
	horizontal: Band[],
	vertical: Band[],
	geo: { west: number; east: number; north: number; south: number }
): { horizontal: (Band & { lat: number })[]; vertical: (Band & { lon: number })[] } {
	// Evenly-spaced graticule: fit linear y(lat) and x(lon).
	const hCount = horizontal.length;
	const vCount = vertical.length;

	// lon per vertical line: assume the outermost lines are at west/east.
	const lonFor = (index: number): number => {
		if (vCount <= 1) return (geo.west + geo.east) / 2;
		return geo.west + (index / (vCount - 1)) * (geo.east - geo.west);
	};
	const latFor = (index: number): number => {
		if (hCount <= 1) return (geo.north + geo.south) / 2;
		return geo.north - (index / (hCount - 1)) * (geo.north - geo.south);
	};

	return {
		horizontal: horizontal.map((b, i) => ({ ...b, lat: latFor(i) })),
		vertical: vertical.map((b, i) => ({ ...b, lon: lonFor(i) }))
	};
}

/** Compute graticule intersection control points. */
export function graticuleControlPoints(
	image: { width: number; height: number; data: Uint8Array },
	geo: { west: number; east: number; north: number; south: number },
	opts: { darkThreshold?: number; minLinePixels?: number } = {}
): GraticuleResult {
	const bounds = detectContentBounds(image as never);
	const { horizontal, vertical } = detectGraticuleLines(image, bounds, opts);
	const assigned = assignGraticuleCoords(horizontal, vertical, geo);

	const points: { pixel: [number, number]; lonlat: [number, number] }[] = [];
	for (const h of assigned.horizontal) {
		for (const v of assigned.vertical) {
			points.push({
				pixel: [v.center, h.center],
				lonlat: [v.lon, h.lat]
			});
		}
	}

	return {
		points,
		horizontalLines: assigned.horizontal.map((h) => ({ y: h.center, lon: undefined })),
		verticalLines: assigned.vertical.map((v) => ({ x: v.center, lat: undefined }))
	};
}

// CLI: extract graticule control points from a fixture map.
// Usage: tsx scripts/mapimport/graticule.ts <fixture-dir> <west,south,east,north>
function main(): void {
	const fixtureDir = process.argv[2];
	const [west, south, east, north] = (process.argv[3] ?? '').split(',').map(Number);
	if (!fixtureDir || [west, south, east, north].some((v) => !Number.isFinite(v))) {
		console.error('Usage: tsx scripts/mapimport/graticule.ts <fixture-dir> <west,south,east,north>');
		process.exit(1);
	}
	const imagePath = join(fixtureDir, 'map.png');
	const image = decodeImageFile(imagePath);
	const result = graticuleControlPoints(image, { west, east, north, south });

	console.log(
		`Detected ${result.horizontalLines.length} horizontal, ${result.verticalLines.length} vertical grid lines -> ${result.points.length} intersections`
	);
	for (const p of result.points.slice(0, 10)) {
		console.log(`  pixel [${p.pixel.join(', ')}] -> [${p.lonlat.join(', ')}]`);
	}

	writeFileSync(
		join(fixtureDir, 'graticule-points.json'),
		`${JSON.stringify({ points: result.points }, null, 2)}\n`
	);
	console.log('Wrote graticule-points.json');
}

if (process.argv[1] && resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url))) {
	main();
}
