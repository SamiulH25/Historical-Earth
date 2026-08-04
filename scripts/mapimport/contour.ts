import { simplify } from '@turf/turf';
import type { Polygon } from 'geojson';
import { pixelToLonLat } from './affine.js';
import { floodComponent } from './trace.js';
import type { AffineTransform } from './types.js';

const MOORE_DX = [1, 1, 0, -1, -1, -1, 0, 1];
const MOORE_DY = [0, 1, 1, 1, 0, -1, -1, -1];

function packKey(x: number, y: number): number {
	return (x << 16) | y;
}

function isInside(mask: Uint8Array, w: number, h: number, x: number, y: number): boolean {
	if (x < 0 || y < 0 || x >= w || y >= h) return false;
	return mask[y * w + x] !== 0;
}

/** Pixel in mask with 4-neighbor outside or at image edge. */
export function isBoundaryPixel(mask: Uint8Array, w: number, h: number, x: number, y: number): boolean {
	if (!isInside(mask, w, h, x, y)) return false;
	if (x === 0 || y === 0 || x === w - 1 || y === h - 1) return true;
	return (
		!isInside(mask, w, h, x - 1, y) ||
		!isInside(mask, w, h, x + 1, y) ||
		!isInside(mask, w, h, x, y - 1) ||
		!isInside(mask, w, h, x, y + 1)
	);
}

function initialBackDir(mask: Uint8Array, w: number, h: number, x: number, y: number): number {
	if (!isInside(mask, w, h, x, y - 1)) return 6;
	if (!isInside(mask, w, h, x - 1, y)) return 4;
	if (!isInside(mask, w, h, x, y + 1)) return 2;
	if (!isInside(mask, w, h, x + 1, y)) return 0;
	return 6;
}

/** Moore-neighbor contour tracing on binary mask; returns closed pixel ring. */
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
	let backDir = initialBackDir(mask, w, h, startX, startY);
	const maxSteps = w * h * 4;
	let steps = 0;

	do {
		ring.push([x, y]);
		let found = false;
		for (let i = 0; i < 8; i++) {
			const d = (backDir + 1 + i) % 8;
			const nx = x + MOORE_DX[d]!;
			const ny = y + MOORE_DY[d]!;
			if (isInside(mask, w, h, nx, ny)) {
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
		if (first[0] !== last[0] || first[1] !== last[1]) {
			ring.push(first);
		}
	}
	return ring;
}

/** Flood each component and trace its outer ring. */
export function extractComponentRings(
	mask: Uint8Array,
	w: number,
	h: number,
	minPixels: number
): [number, number][][] {
	const globalVisited = new Set<number>();
	const rings: [number, number][][] = [];

	for (let y = 0; y < h; y++) {
		for (let x = 0; x < w; x++) {
			const key = packKey(x, y);
			if (mask[y * w + x] === 0 || globalVisited.has(key)) continue;

			const component = floodComponent(mask, w, h, x, y);
			for (const [cx, cy] of component) {
				globalVisited.add(packKey(cx, cy));
			}
			if (component.length < minPixels) continue;

			let startX = component[0]![0];
			let startY = component[0]![1];
			for (const [cx, cy] of component) {
				if (cy < startY || (cy === startY && cx < startX)) {
					startX = cx;
					startY = cy;
				}
			}

			if (!isBoundaryPixel(mask, w, h, startX, startY)) {
				let found = false;
				for (const [cx, cy] of component) {
					if (isBoundaryPixel(mask, w, h, cx, cy)) {
						startX = cx;
						startY = cy;
						found = true;
						break;
					}
				}
				if (!found) continue;
			}

			const ring = traceOuterRing(mask, w, h, startX, startY);
			if (ring.length >= 4) {
				rings.push(ring);
			}
		}
	}
	return rings;
}

/** Convert pixel ring to lon/lat polygon with turf simplify. */
export function pixelRingToPolygon(
	ring: [number, number][],
	transform: AffineTransform,
	simplifyToleranceDeg: number
): Polygon {
	const coords: [number, number][] = [];
	for (const [px, py] of ring) {
		const [lon, lat] = pixelToLonLat(transform, px + 0.5, py + 0.5);
		coords.push([lon, lat]);
	}

	if (coords.length > 0) {
		const first = coords[0]!;
		const last = coords[coords.length - 1]!;
		if (first[0] !== last[0] || first[1] !== last[1]) {
			coords.push(first);
		}
	}

	const deduped: [number, number][] = [];
	for (const c of coords) {
		const prev = deduped[deduped.length - 1];
		if (!prev || prev[0] !== c[0] || prev[1] !== c[1]) {
			deduped.push(c);
		}
	}

	const polygon: Polygon = { type: 'Polygon', coordinates: [deduped] };
	const feature = { type: 'Feature' as const, properties: {}, geometry: polygon };
	const simplified = simplify(feature, { tolerance: simplifyToleranceDeg, highQuality: true });
	if (simplified.geometry.type === 'Polygon') {
		return simplified.geometry;
	}
	return polygon;
}
