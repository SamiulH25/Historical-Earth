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

/** Shrink mask by 1px to avoid tracing along the image frame. */
export function erodeMaskOnePx(mask: Uint8Array, w: number, h: number): Uint8Array {
	const out = new Uint8Array(mask.length);
	for (let y = 1; y < h - 1; y++) {
		for (let x = 1; x < w - 1; x++) {
			const i = y * w + x;
			if (
				mask[i] &&
				mask[i - 1] &&
				mask[i + 1] &&
				mask[i - w] &&
				mask[i + w]
			) {
				out[i] = 1;
			}
		}
	}
	return out;
}

/** Douglas-Peucker simplification on a pixel ring. */
export function simplifyPixelRing(
	ring: [number, number][],
	tolerance: number
): [number, number][] {
	if (ring.length <= 4 || tolerance <= 0) return ring;

	function perpendicularDist(
		p: [number, number],
		a: [number, number],
		b: [number, number]
	): number {
		const dx = b[0] - a[0];
		const dy = b[1] - a[1];
		const lenSq = dx * dx + dy * dy;
		if (lenSq === 0) {
			const ex = p[0] - a[0];
			const ey = p[1] - a[1];
			return Math.sqrt(ex * ex + ey * ey);
		}
		const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / lenSq));
		const projX = a[0] + t * dx;
		const projY = a[1] + t * dy;
		const ex = p[0] - projX;
		const ey = p[1] - projY;
		return Math.sqrt(ex * ex + ey * ey);
	}

	function rdp(points: [number, number][], eps: number): [number, number][] {
		if (points.length <= 2) return points;
		let maxDist = 0;
		let maxIdx = 0;
		const end = points.length - 1;
		for (let i = 1; i < end; i++) {
			const d = perpendicularDist(points[i]!, points[0]!, points[end]!);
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

	const open = ring[0]![0] === ring[ring.length - 1]![0] && ring[0]![1] === ring[ring.length - 1]![1];
	const work = open ? ring.slice(0, -1) : ring;
	const simplified = rdp(work, tolerance);
	if (open && simplified.length > 0) {
		simplified.push(simplified[0]!);
	}
	return simplified.length >= 4 ? simplified : ring;
}

function dist(a: [number, number], b: [number, number]): number {
	return Math.hypot(a[0] - b[0], a[1] - b[1]);
}

/** Drop vertices that stick out in a thin spike. Closed rings stay closed. */
export function stripPixelSpikes(
	ring: [number, number][],
	spikeWidthPx: number
): [number, number][] {
	if (spikeWidthPx <= 0 || ring.length < 5) return ring;
	const closed =
		ring[0]![0] === ring[ring.length - 1]![0] && ring[0]![1] === ring[ring.length - 1]![1];
	const pts = closed ? ring.slice(0, -1) : ring.slice();
	const minEdge = spikeWidthPx * 3;
	let changed = true;
	let guard = 0;
	while (changed && pts.length >= 4 && guard < 8) {
		changed = false;
		guard++;
		for (let i = 0; i < pts.length; i++) {
			const prev = pts[(i + pts.length - 1) % pts.length]!;
			const curr = pts[i]!;
			const next = pts[(i + 1) % pts.length]!;
			if (dist(prev, curr) < minEdge || dist(curr, next) < minEdge) continue;
			if (dist(prev, next) < spikeWidthPx) {
				pts.splice(i, 1);
				changed = true;
				break;
			}
		}
	}
	if (pts.length < 4) return ring;
	if (closed) pts.push(pts[0]!);
	return pts;
}

export function pointInRing(pt: [number, number], ring: [number, number][]): boolean {
	let inside = false;
	for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
		const xi = ring[i]![0];
		const yi = ring[i]![1];
		const xj = ring[j]![0];
		const yj = ring[j]![1];
		const intersect =
			yi > pt[1] !== yj > pt[1] &&
			pt[0] < ((xj - xi) * (pt[1] - yi)) / (yj - yi + 1e-12) + xi;
		if (intersect) inside = !inside;
	}
	return inside;
}

export function findInteriorHoles(
	mask: Uint8Array,
	w: number,
	h: number,
	minPixels: number
): [number, number][][] {
	const inverse = new Uint8Array(mask.length);
	for (let i = 0; i < mask.length; i++) inverse[i] = mask[i] ? 0 : 1;
	const rings = extractComponentRings(inverse, w, h, minPixels, false, 0, 0);
	const holes: [number, number][][] = [];
	for (const ring of rings) {
		const touchesEdge = ring.some(([x, y]) => x <= 1 || y <= 1 || x >= w - 2 || y >= h - 2);
		if (!touchesEdge && ring.length >= 4) holes.push(ring);
	}
	return holes;
}

/** Flood each component and trace its outer ring. */
export function extractComponentRings(
	mask: Uint8Array,
	w: number,
	h: number,
	minPixels: number,
	erode = true,
	simplifyPixelRadius = 0,
	spikeWidthPx = 0
): [number, number][][] {
	const workMask = erode ? erodeMaskOnePx(mask, w, h) : mask;
	const globalVisited = new Set<number>();
	const rings: [number, number][][] = [];

	for (let y = 0; y < h; y++) {
		for (let x = 0; x < w; x++) {
			const key = packKey(x, y);
			if (workMask[y * w + x] === 0 || globalVisited.has(key)) continue;

			const component = floodComponent(workMask, w, h, x, y);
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

			if (!isBoundaryPixel(workMask, w, h, startX, startY)) {
				let found = false;
				for (const [cx, cy] of component) {
					if (isBoundaryPixel(workMask, w, h, cx, cy)) {
						startX = cx;
						startY = cy;
						found = true;
						break;
					}
				}
				if (!found) continue;
			}

			const ring = traceOuterRing(workMask, w, h, startX, startY);
			if (ring.length >= 4) {
				const simplified =
					simplifyPixelRadius > 0 ? simplifyPixelRing(ring, simplifyPixelRadius) : ring;
				const stripped = stripPixelSpikes(simplified, spikeWidthPx);
				if (stripped.length >= 4) rings.push(stripped);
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
