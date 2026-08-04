import { simplify } from '@turf/turf';
import type { LonLat } from '../../src/lib/war/model.js';
import type { AffineTransform } from './types.js';
import { pixelToLonLat } from './affine.js';
import { getPixelRgb, type DecodedImage } from './image.js';

export interface ColorMatcher {
	matches(r: number, g: number, b: number): boolean;
}

export function hexToRgb(hex: string): [number, number, number] {
	const n = parseInt(hex.slice(1), 16);
	return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function buildColorMatcher(config: {
	targetColor?: string;
	colorRange?: { rgbMin: [number, number, number]; rgbMax: [number, number, number] };
	tolerance: number;
}): ColorMatcher {
	if (config.colorRange) {
		const { rgbMin, rgbMax } = config.colorRange;
		return {
			matches(r, g, b) {
				return (
					r >= rgbMin[0] && r <= rgbMax[0] &&
					g >= rgbMin[1] && g <= rgbMax[1] &&
					b >= rgbMin[2] && b <= rgbMax[2]
				);
			}
		};
	}

	const target = hexToRgb(config.targetColor ?? '#ff0000');
	const tol = config.tolerance;
	return {
		matches(r, g, b) {
			const dr = r - target[0];
			const dg = g - target[1];
			const db = b - target[2];
			return Math.sqrt(dr * dr + dg * dg + db * db) <= tol;
		}
	};
}

function packKey(x: number, y: number): number {
	return (x << 16) | y;
}

/** 8-connected flood fill returning pixel coordinates. */
export function floodComponent(
	mask: Uint8Array,
	width: number,
	height: number,
	startX: number,
	startY: number
): [number, number][] {
	const pixels: [number, number][] = [];
	const stack: [number, number][] = [[startX, startY]];
	const visited = new Set<number>();
	visited.add(packKey(startX, startY));

	while (stack.length > 0) {
		const [x, y] = stack.pop()!;
		pixels.push([x, y]);
		for (let dy = -1; dy <= 1; dy++) {
			for (let dx = -1; dx <= 1; dx++) {
				if (dx === 0 && dy === 0) continue;
				const nx = x + dx;
				const ny = y + dy;
				if (nx < 0 || ny < 0 || nx >= width || ny >= height) continue;
				const key = packKey(nx, ny);
				if (visited.has(key) || mask[ny * width + nx] === 0) continue;
				visited.add(key);
				stack.push([nx, ny]);
			}
		}
	}
	return pixels;
}

function neighbors8(
	x: number,
	y: number,
	set: Set<number>
): [number, number][] {
	const out: [number, number][] = [];
	for (let dy = -1; dy <= 1; dy++) {
		for (let dx = -1; dx <= 1; dx++) {
			if (dx === 0 && dy === 0) continue;
			const nx = x + dx;
			const ny = y + dy;
			if (set.has(packKey(nx, ny))) out.push([nx, ny]);
		}
	}
	return out;
}

/** Order component pixels into an open or closed polyline by graph walk. */
export function traceComponentPolyline(pixels: [number, number][]): [number, number][] {
	if (pixels.length === 0) return [];
	if (pixels.length === 1) return pixels;

	const set = new Set(pixels.map(([x, y]) => packKey(x, y)));

	let start = pixels[0]!;
	for (const [x, y] of pixels) {
		if (neighbors8(x, y, set).length === 1) {
			start = [x, y];
			break;
		}
	}

	const path: [number, number][] = [start];
	const visited = new Set<number>([packKey(start[0], start[1])]);
	let current = start;

	while (true) {
		const candidates = neighbors8(current[0], current[1], set).filter(
			([x, y]) => !visited.has(packKey(x, y))
		);
		if (candidates.length === 0) break;
		const prev = path.length >= 2 ? path[path.length - 2]! : null;
		let next = candidates[0]!;
		if (prev && candidates.length > 1) {
			const dx0 = current[0] - prev[0];
			const dy0 = current[1] - prev[1];
			let bestScore = -Infinity;
			for (const cand of candidates) {
				const dx1 = cand[0] - current[0];
				const dy1 = cand[1] - current[1];
				const score = dx0 * dx1 + dy0 * dy1;
				if (score > bestScore) {
					bestScore = score;
					next = cand;
				}
			}
		}
		path.push(next);
		visited.add(packKey(next[0], next[1]));
		current = next;
		if (visited.size === pixels.length) break;
	}

	return path;
}

/** Thin a thick horizontal-ish component to one pixel per column (centerline). */
export function centerlineFromComponent(pixels: [number, number][]): [number, number][] {
	const byX = new Map<number, number[]>();
	for (const [x, y] of pixels) {
		const ys = byX.get(x) ?? [];
		ys.push(y);
		byX.set(x, ys);
	}
	const xs = [...byX.keys()].sort((a, b) => a - b);
	return xs.map((x) => {
		const ys = byX.get(x)!;
		const y = ys.reduce((sum, v) => sum + v, 0) / ys.length;
		return [x, Math.round(y)] as [number, number];
	});
}

export function simplifyPolylineLonLat(line: LonLat[], toleranceDeg: number): LonLat[] {
	if (line.length < 3) return line;
	const feature = {
		type: 'Feature' as const,
		properties: {},
		geometry: { type: 'LineString' as const, coordinates: line.map(([lon, lat]) => [lon, lat]) }
	};
	const simplified = simplify(feature, { tolerance: toleranceDeg, highQuality: true });
	if (simplified.geometry.type !== 'LineString') return line;
	return simplified.geometry.coordinates.map((c) => [c[0]!, c[1]!] as LonLat);
}

export function extractFrontLines(
	image: DecodedImage,
	transform: AffineTransform,
	config: {
		matcher: ColorMatcher;
		minComponentPixels: number;
		simplifyToleranceDeg: number;
		crop?: { x: number; y: number; width: number; height: number };
	}
): LonLat[][] {
	const crop = config.crop ?? { x: 0, y: 0, width: image.width, height: image.height };
	const mask = new Uint8Array(image.width * image.height);

	for (let y = crop.y; y < crop.y + crop.height; y++) {
		for (let x = crop.x; x < crop.x + crop.width; x++) {
			const [r, g, b] = getPixelRgb(image, x, y);
			if (config.matcher.matches(r, g, b)) {
				mask[y * image.width + x] = 1;
			}
		}
	}

	const lines: LonLat[][] = [];
	const globalVisited = new Set<number>();

	for (let y = crop.y; y < crop.y + crop.height; y++) {
		for (let x = crop.x; x < crop.x + crop.width; x++) {
			const key = packKey(x, y);
			if (mask[y * image.width + x] === 0 || globalVisited.has(key)) continue;

			const component = floodComponent(mask, image.width, image.height, x, y);
			for (const [cx, cy] of component) {
				globalVisited.add(packKey(cx, cy));
			}
			if (component.length < config.minComponentPixels) continue;

			const traced =
				component.length > config.minComponentPixels * 2
					? centerlineFromComponent(component)
					: traceComponentPolyline(component);

			const lonLat = traced.map(([px, py]) => pixelToLonLat(transform, px, py));
			const simplified = simplifyPolylineLonLat(lonLat, config.simplifyToleranceDeg);
			if (simplified.length >= 2) lines.push(simplified);
		}
	}

	return lines;
}
