#!/usr/bin/env node
/**
 * Standalone "map data puller" — extract exactly one country's border from a
 * map image and return a GeoJSON polygon in lon/lat that can be overlaid on a
 * MapLibre basemap.
 *
 * The pipeline is deliberately simple and self-contained:
 *   1. decode the image (png/jpg) -> RGBA
 *   2. segment a single palette color into a binary mask
 *   3. trace the outer contour of the largest component (Moore-neighbor tracing)
 *   4. simplify the pixel ring (Douglas-Peucker in pixel space)
 *   5. georeference: fit an affine transform from control points
 *      (pixel <-> lon/lat pairs) and project the ring to lon/lat
 *
 * Usage:
 *   tsx scripts/mapimport/puller.ts --image map.png --color #cc0000
 *       --points points.json --out out.geojson
 *
 *   Or with --use-bounds: --image map.png --color #cc0000
 *       --bounds 10,40,20,50 --out out.geojson
 *       (maps the image content bounds to a lon/lat box, plate carrée)
 *
 * Options:
 *   --color       hex color of the country fill (default #cc0000)
 *   --tolerance   max rgb distance for a pixel to belong to the country (default 40)
 *   --min-pixels  minimum component size in pixels (default 200)
 *   --simplify    pixel-space Douglas-Peucker tolerance (default 1.5)
 *   --spike       strip spikes wider than N px (default 0 = off)
 *   --crop        x,y,width,height to restrict processing (default full image)
 *   --projection  equirectangular | webMercator (default equirectangular)
 *   --points      control-points JSON: { points: [{ pixel:[x,y], lonlat:[lon,lat] }] }
 *   --bounds      lonWest,latSouth,lonEast,latNorth for content-bounds georef
 *   --triangulate use piecewise Delaunay+barycentric georef instead of affine
 *                 (only with --points; better for warped scans with 4+ GCPs)
 */
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { PNG } from 'pngjs';
import jpeg from 'jpeg-js';
import { simplify } from '@turf/turf';
import type { Feature, FeatureCollection, Polygon } from 'geojson';
import {
	buildTriangulatedTransform,
	triangulatedPixelToLonLat,
	triangulatedResidualsKm,
	type TriangulatedTransform
} from './piecewise.js';

// ---------------------------------------------------------------------------
// Image decoding
// ---------------------------------------------------------------------------

interface DecodedImage {
	width: number;
	height: number;
	/** RGBA bytes, length = width * height * 4 */
	data: Uint8Array;
}

function decodeImageFile(path: string): DecodedImage {
	const buffer = readFileSync(path);
	const ext = extname(path).toLowerCase();
	if (ext === '.png') {
		const png = PNG.sync.read(buffer);
		return { width: png.width, height: png.height, data: png.data };
	}
	if (ext === '.jpg' || ext === '.jpeg') {
		const decoded = jpeg.decode(buffer, { useTArray: true });
		const { width, height, data } = decoded;
		const rgba = new Uint8Array(width * height * 4);
		for (let i = 0, j = 0; i < data.length; i += 3, j += 4) {
			rgba[j] = data[i]!;
			rgba[j + 1] = data[i + 1]!;
			rgba[j + 2] = data[i + 2]!;
			rgba[j + 3] = 255;
		}
		return { width, height, data: rgba };
	}
	throw new Error(`Unsupported image format: ${ext} (use .png or .jpg)`);
}

function pixelRgb(image: DecodedImage, x: number, y: number): [number, number, number] {
	const i = (y * image.width + x) * 4;
	return [image.data[i]!, image.data[i + 1]!, image.data[i + 2]!];
}

function hexToRgb(hex: string): [number, number, number] {
	const n = parseInt(hex.replace('#', ''), 16);
	return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

// ---------------------------------------------------------------------------
// Segmentation
// ---------------------------------------------------------------------------

export function buildMask(
	image: DecodedImage,
	color: [number, number, number],
	tolerance: number,
	crop: { x: number; y: number; width: number; height: number }
): Uint8Array {
	const mask = new Uint8Array(image.width * image.height);
	const tolSq = tolerance * tolerance;
	for (let y = crop.y; y < crop.y + crop.height; y++) {
		for (let x = crop.x; x < crop.x + crop.width; x++) {
			const [r, g, b] = pixelRgb(image, x, y);
			const dr = r - color[0];
			const dg = g - color[1];
			const db = b - color[2];
			if (dr * dr + dg * dg + db * db <= tolSq) mask[y * image.width + x] = 1;
		}
	}
	return mask;
}

// ---------------------------------------------------------------------------
// Contour tracing
// ---------------------------------------------------------------------------

const MOORE_DX = [1, 1, 0, -1, -1, -1, 0, 1];
const MOORE_DY = [0, 1, 1, 1, 0, -1, -1, -1];

function maskAt(mask: Uint8Array, w: number, h: number, x: number, y: number): boolean {
	if (x < 0 || y < 0 || x >= w || y >= h) return false;
	return mask[y * w + x] !== 0;
}

/** Flood-fill a connected component starting at (sx, sy). */
export function floodComponent(
	mask: Uint8Array,
	w: number,
	h: number,
	sx: number,
	sy: number
): [number, number][] {
	const pixels: [number, number][] = [];
	const stack: [number, number][] = [[sx, sy]];
	const visited = new Set<number>([sy * w + sx]);
	while (stack.length > 0) {
		const [x, y] = stack.pop()!;
		pixels.push([x, y]);
		for (let dy = -1; dy <= 1; dy++) {
			for (let dx = -1; dx <= 1; dx++) {
				if (dx === 0 && dy === 0) continue;
				const nx = x + dx;
				const ny = y + dy;
				if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
				const key = ny * w + nx;
				if (visited.has(key) || mask[key] === 0) continue;
				visited.add(key);
				stack.push([nx, ny]);
			}
		}
	}
	return pixels;
}

/** Moore-neighbor contour tracing; returns a closed pixel ring. */
export function traceOuterRing(
	mask: Uint8Array,
	w: number,
	h: number,
	startX: number,
	startY: number
): [number, number][] {
	const ring: [number, number][] = [];
	let x = startX;
	let y = startY;
	let backDir = 6;
	const maxSteps = w * h * 4;
	let steps = 0;
	do {
		ring.push([x, y]);
		let found = false;
		for (let i = 0; i < 8; i++) {
			const d = (backDir + 1 + i) % 8;
			const nx = x + MOORE_DX[d]!;
			const ny = y + MOORE_DY[d]!;
			if (maskAt(mask, w, h, nx, ny)) {
				x = nx;
				y = ny;
				backDir = (d + 4) % 8;
				found = true;
				break;
			}
		}
		if (!found) break;
		steps++;
	} while ((x !== startX || y !== startY || ring.length < 3) && steps < maxSteps);

	if (ring.length > 0) {
		const first = ring[0]!;
		const last = ring[ring.length - 1]!;
		if (first[0] !== last[0] || first[1] !== last[1]) ring.push(first);
	}
	return ring;
}

/** Douglas-Peucker on a pixel ring. */
export function simplifyPixelRing(ring: [number, number][], tolerance: number): [number, number][] {
	if (ring.length <= 4 || tolerance <= 0) return ring;

	function perpDist(
		p: [number, number],
		a: [number, number],
		b: [number, number]
	): number {
		const dx = b[0] - a[0];
		const dy = b[1] - a[1];
		const lenSq = dx * dx + dy * dy;
		if (lenSq === 0) return Math.hypot(p[0] - a[0], p[1] - a[1]);
		const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / lenSq));
		return Math.hypot(p[0] - (a[0] + t * dx), p[1] - (a[1] + t * dy));
	}

	function rdp(points: [number, number][], eps: number): [number, number][] {
		if (points.length <= 2) return points;
		let maxDist = 0;
		let maxIdx = 0;
		const end = points.length - 1;
		for (let i = 1; i < end; i++) {
			const d = perpDist(points[i]!, points[0]!, points[end]!);
			if (d > maxDist) {
				maxDist = d;
				maxIdx = i;
			}
		}
		if (maxDist > eps) {
			const left = rdp(points.slice(0, maxIdx + 1), eps);
			const right = rdp(points.slice(maxIdx), eps);
			return [...left.slice(0, -1), ...right];
		}
		return [points[0]!, points[end]!];
	}

	const closed = ring[0]![0] === ring[ring.length - 1]![0] && ring[0]![1] === ring[ring.length - 1]![1];
	const work = closed ? ring.slice(0, -1) : ring;
	const simplified = rdp(work, tolerance);
	if (closed && simplified.length > 0) simplified.push(simplified[0]!);
	return simplified.length >= 4 ? simplified : ring;
}

// ---------------------------------------------------------------------------
// Georeferencing
// ---------------------------------------------------------------------------

interface AffineTransform {
	forward: [[number, number, number], [number, number, number]];
	inverse: [[number, number, number], [number, number, number]];
}

interface ControlPoint {
	pixel: [number, number];
	lonlat: [number, number];
}

function solveLeastSquares(
	rows: [number, number, number][],
	targets: number[]
): [number, number, number] {
	const n = rows.length;
	const ata = [
		[0, 0, 0],
		[0, 0, 0],
		[0, 0, 0]
	];
	const atb = [0, 0, 0];
	for (let i = 0; i < n; i++) {
		const row = rows[i]!;
		const t = targets[i]!;
		for (let j = 0; j < 3; j++) {
			atb[j]! += row[j]! * t;
			for (let k = 0; k < 3; k++) ata[j]![k]! += row[j]! * row[k]!;
		}
	}
	return solve3x3(ata, atb);
}

function solve3x3(
	matrix: number[][],
	rhs: number[]
): [number, number, number] {
	const a = matrix.map((row) => [...row]);
	const b = [...rhs];
	for (let col = 0; col < 3; col++) {
		let pivot = col;
		for (let row = col + 1; row < 3; row++) {
			if (Math.abs(a[row]![col]!) > Math.abs(a[pivot]![col]!)) pivot = row;
		}
		if (Math.abs(a[pivot]![col]!) < 1e-12) {
			throw new Error('Degenerate control points — points may be collinear');
		}
		if (pivot !== col) {
			[a[col], a[pivot]] = [a[pivot]!, a[col]!];
			[b[col], b[pivot]] = [b[pivot]!, b[col]!];
		}
		const pv = a[col]![col]!;
		for (let row = col + 1; row < 3; row++) {
			const f = a[row]![col]! / pv;
			for (let k = col; k < 3; k++) a[row]![k]! -= f * a[col]![k]!;
			b[row]! -= f * b[col]!;
		}
	}
	const x = [0, 0, 0];
	for (let row = 2; row >= 0; row--) {
		let sum = b[row]!;
		for (let k = row + 1; k < 3; k++) sum -= a[row]![k]! * x[k]!;
		x[row] = sum / a[row]![row]!;
	}
	return x as [number, number, number];
}

function invert2x2(a: number, b: number, d: number, e: number): [number, number, number, number] | null {
	const det = a * e - b * d;
	if (Math.abs(det) < 1e-12) return null;
	const invDet = 1 / det;
	return [e * invDet, -b * invDet, -d * invDet, a * invDet];
}

/** Least-squares affine fit of pixel -> lon/lat. */
export function fitAffine(points: ControlPoint[]): AffineTransform {
	const design: [number, number, number][] = points.map((p) => [p.pixel[0], p.pixel[1], 1]);
	const [a, b, c] = solveLeastSquares(design, points.map((p) => p.lonlat[0]));
	const [d, e, f] = solveLeastSquares(design, points.map((p) => p.lonlat[1]));
	const inv = invert2x2(a, b, d, e);
	if (!inv) throw new Error('Affine transform is not invertible');
	const [ia, ib, id, ie] = inv;
	return {
		forward: [
			[a, b, c],
			[d, e, f]
		],
		inverse: [
			[ia, ib, -(ia * c + ib * f)],
			[id, ie, -(id * c + ie * f)]
		]
	};
}

function latToMercatorY(lat: number): number {
	const rad = (lat * Math.PI) / 180;
	return (Math.log(Math.tan(Math.PI / 4 + rad / 2)) * 180) / Math.PI;
}

function mercatorYToLat(y: number): number {
	return (180 / Math.PI) * (2 * Math.atan(Math.exp((y * Math.PI) / 180)) - Math.PI / 2);
}

/** Plate carrée / web-mercator separable transform from content bounds to a lon/lat box. */
function buildBoundsTransform(
	content: { x: number; y: number; width: number; height: number },
	geo: { west: number; east: number; north: number; south: number },
	projection: 'equirectangular' | 'webMercator'
): AffineTransform {
	const lonScale = (geo.east - geo.west) / content.width;
	const lonOffset = geo.west - content.x * lonScale;
	if (projection === 'equirectangular') {
		const latScale = (geo.south - geo.north) / content.height;
		const latOffset = geo.north - content.y * latScale;
		return {
			forward: [
				[lonScale, 0, lonOffset],
				[0, latScale, latOffset]
			],
			inverse: [
				[1 / lonScale, 0, -lonOffset / lonScale],
				[0, 1 / latScale, -latOffset / latScale]
			]
		};
	}
	const northY = latToMercatorY(geo.north);
	const southY = latToMercatorY(geo.south);
	const yScale = (southY - northY) / content.height;
	const yOffset = northY - content.y * yScale;
	return {
		forward: [
			[lonScale, 0, lonOffset],
			[0, yScale, yOffset]
		],
		inverse: [
			[1 / lonScale, 0, -lonOffset / lonScale],
			[0, 1 / yScale, -yOffset / yScale]
		]
	};
}

export function pixelToLonLat(
	t: AffineTransform,
	projection: 'equirectangular' | 'webMercator',
	x: number,
	y: number
): [number, number] {
	const [row0, row1] = t.forward;
	const lon = row0[0] * x + row0[1] * y + row0[2];
	const yVal = row1[0] * x + row1[1] * y + row1[2];
	return projection === 'webMercator' ? [lon, mercatorYToLat(yVal)] : [lon, yVal];
}

function detectContentBounds(
	image: DecodedImage,
	minMapY = 0
): { x: number; y: number; width: number; height: number } {
	const { width, height, data } = image;
	let minX = width;
	let maxX = 0;
	let minY = height;
	let maxY = 0;
	for (let y = 0; y < height; y++) {
		for (let x = 0; x < width; x++) {
			const i = (y * width + x) * 4;
			const r = data[i]!;
			const g = data[i + 1]!;
			const b = data[i + 2]!;
			if (r > 248 && g > 248 && b > 248) continue;
			if (r < 20 && g < 20 && b < 20) continue;
			minX = Math.min(minX, x);
			maxX = Math.max(maxX, x);
			minY = Math.min(minY, y);
			maxY = Math.max(maxY, y);
		}
	}
	if (minX > maxX || minY > maxY) return { x: 0, y: 0, width, height };
	minY = Math.max(minY, minMapY);
	return { x: minX, y: minY, width: maxX - minX + 1, height: maxY - minY + 1 };
}

function haversineKm(a: [number, number], b: [number, number]): number {
	const R = 6371;
	const toRad = (d: number) => (d * Math.PI) / 180;
	const dLat = toRad(b[1] - a[1]);
	const dLon = toRad(b[0] - a[0]);
	const s =
		Math.sin(dLat / 2) ** 2 +
		Math.cos(toRad(a[1])) * Math.cos(toRad(b[1])) * Math.sin(dLon / 2) ** 2;
	return 2 * R * Math.asin(Math.sqrt(s));
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------

function parseArgs(argv: string[]): Record<string, string> {
	const out: Record<string, string> = {};
	for (let i = 0; i < argv.length; i++) {
		const a = argv[i]!;
		if (a.startsWith('--')) {
			const key = a.slice(2);
			const next = argv[i + 1];
			if (next !== undefined && !next.startsWith('--')) {
				out[key] = next;
				i++;
			} else {
				out[key] = 'true';
			}
		}
	}
	return out;
}

function parseCrop(s: string): { x: number; y: number; width: number; height: number } {
	const [x, y, width, height] = s.split(',').map(Number);
	if ([x, y, width, height].some((v) => !Number.isFinite(v))) {
		throw new Error(`Invalid --crop: ${s} (expected x,y,width,height)`);
	}
	return { x, y, width, height };
}

function main(): void {
	const args = parseArgs(process.argv.slice(2));
	const imagePath = resolve(args['image'] ?? 'map.png');
	if (!existsSync(imagePath)) throw new Error(`Image not found: ${imagePath}`);
	const image = decodeImageFile(imagePath);

	const color = hexToRgb(args.color ?? '#cc0000');
	const tolerance = Number(args.tolerance ?? 40);
	const minPixels = Number(args['min-pixels'] ?? 200);
	const simplifyPx = Number(args.simplify ?? 1.5);
	const spikePx = Number(args.spike ?? 0);
	const projection = (args.projection ?? 'equirectangular') as 'equirectangular' | 'webMercator';
	const crop = args.crop ? parseCrop(args.crop) : { x: 0, y: 0, width: image.width, height: image.height };

	// Georeferencing: control points, or content-bounds -> lon/lat box.
	let transform: AffineTransform | TriangulatedTransform;
	let residualKm = 0;
	let triangulated = false;
	if (args.points) {
		const file = JSON.parse(readFileSync(resolve(args.points), 'utf8')) as { points: ControlPoint[] };
		if (args.triangulate && file.points.length >= 4) {
			transform = buildTriangulatedTransform(file.points);
			triangulated = true;
			residualKm = Math.max(...triangulatedResidualsKm(transform, file.points));
		} else {
			transform = fitAffine(file.points);
			// report residuals for the user
			let max = 0;
			for (const p of file.points) {
				const fitted = pixelToLonLat(transform, projection, p.pixel[0], p.pixel[1]);
				max = Math.max(max, haversineKm(p.lonlat, fitted));
			}
			residualKm = max;
		}
	} else if (args.bounds) {
		const [west, south, east, north] = args.bounds.split(',').map(Number);
		if ([west, south, east, north].some((v) => !Number.isFinite(v))) {
			throw new Error(`Invalid --bounds: ${args.bounds} (expected lonWest,latSouth,lonEast,latNorth)`);
		}
		const content = detectContentBounds(image);
		transform = buildBoundsTransform(content, { west, east, north, south }, projection);
		residualKm = 0;
	} else {
		throw new Error('Provide --points points.json or --bounds lonW,latS,lonE,latN');
	}

	// 1. Segment
	const mask = buildMask(image, color, tolerance, crop);

	// 2. Find the largest connected component and trace its contour.
	let largest: [number, number][] = [];
	const visited = new Set<number>();
	for (let y = 0; y < image.height; y++) {
		for (let x = 0; x < image.width; x++) {
			const key = y * image.width + x;
			if (mask[key] === 0 || visited.has(key)) continue;
			const comp = floodComponent(mask, image.width, image.height, x, y);
			for (const [cx, cy] of comp) visited.add(cy * image.width + cx);
			if (comp.length >= minPixels && comp.length > largest.length) largest = comp;
		}
	}

	if (largest.length === 0) {
		throw new Error(`No region found for color ${args.color ?? '#cc0000'} (min ${minPixels} px)`);
	}

	// Pick a boundary start point on the component.
	let startX = largest[0]![0];
	let startY = largest[0]![1];
	for (const [cx, cy] of largest) {
		if (cy < startY || (cy === startY && cx < startX)) {
			startX = cx;
			startY = cy;
		}
	}
	const ring = traceOuterRing(mask, image.width, image.height, startX, startY);
	if (ring.length < 4) throw new Error('Traced contour is degenerate');

	// 3. Simplify in pixel space.
	const simplified = simplifyPixelRing(ring, simplifyPx);

	// 4. Project to lon/lat.
	const coords: [number, number][] = simplified.map(([px, py]) => {
		if (triangulated && transform.type === 'triangulated') {
			return triangulatedPixelToLonLat(transform, px + 0.5, py + 0.5);
		}
		return pixelToLonLat(transform as AffineTransform, projection, px + 0.5, py + 0.5);
	});
	const polygon: Polygon = { type: 'Polygon', coordinates: [coords] };
	const simplifiedGeo = simplify(
		{ type: 'Feature', properties: {}, geometry: polygon },
		{ tolerance: 0.001, highQuality: true }
	);

	const feature: Feature = {
		type: 'Feature',
		properties: {
			id: 'extracted-country',
			label: 'extracted-country',
			color: args.color ?? '#cc0000',
			source: 'puller',
			pixelArea: largest.length,
			vertexCount: simplified.length,
			georefResidualKm: Number(residualKm.toFixed(3)),
			georefMode: triangulated ? 'triangulated' : 'affine'
		},
		geometry:
			simplifiedGeo.geometry.type === 'Polygon' || simplifiedGeo.geometry.type === 'MultiPolygon'
				? simplifiedGeo.geometry
				: polygon
	};

	const fc: FeatureCollection = { type: 'FeatureCollection', features: [feature] };
	const outPath = resolve(args.out ?? 'extracted.geojson');
	writeFileSync(outPath, `${JSON.stringify(fc, null, 2)}\n`, 'utf8');

	// Report
	const bbox = feature.geometry.type === 'Polygon'
		? feature.geometry.coordinates[0]!.reduce(
				(acc, c) => [
					Math.min(acc[0]!, c[0]),
					Math.min(acc[1]!, c[1]),
					Math.max(acc[2]!, c[0]),
					Math.max(acc[3]!, c[1])
				],
				[180, 90, -180, -90]
			)
		: [0, 0, 0, 0];
	console.log(`Extracted ${largest.length} px region -> ${simplified.length} vertices`);
	console.log(`Georef: ${triangulated ? 'triangulated' : 'affine'} | residual: ${residualKm.toFixed(3)} km`);
	console.log(
		`Bounding box: lon ${bbox[0]!.toFixed(4)}..${bbox[2]!.toFixed(4)}, lat ${bbox[1]!.toFixed(4)}..${bbox[3]!.toFixed(4)}`
	);
	console.log(`Wrote ${outPath}`);
}

if (process.argv[1] && resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url))) {
	main();
}
