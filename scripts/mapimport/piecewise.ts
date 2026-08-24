/**
 * Piecewise (triangulated) georeferencing.
 *
 * Fits a Delaunay triangulation over control points (pixel space) and
 * interpolates pixel -> lon/lat with barycentric coordinates inside each
 * triangle. This corrects the non-affine distortion a single global affine
 * cannot model (lens/skew/scan warp on real maps).
 *
 * Points outside the convex hull of the control points fall back to a
 * least-squares affine so the transform is always defined.
 */
import type { Feature } from 'geojson';

export interface ControlPoint {
	pixel: [number, number];
	lonlat: [number, number];
}

export interface TriangulatedTransform {
	type: 'triangulated';
	/** Triangles in pixel space, each with barycentric-corner lon/lat. */
	triangles: {
		a: [number, number];
		b: [number, number];
		c: [number, number];
		lonLatA: [number, number];
		lonLatB: [number, number];
		lonLatC: [number, number];
	}[];
	/** Fallback affine for points outside the hull. */
	fallback: AffineLike;
}

export interface AffineLike {
	forward: [[number, number, number], [number, number, number]];
}

function det2(a: [number, number], b: [number, number]): number {
	return a[0] * b[1] - a[1] * b[0];
}

/**
 * Delaunay triangulation (Bowyer–Watson). Points are pixel coordinates.
 * Returns triangles as index triples.
 */
export function delaunayTriangulate(points: [number, number][]): [number, number, number][] {
	const n = points.length;
	if (n < 3) return [];
	// Super-triangle that encloses all points.
	let minX = Infinity;
	let minY = Infinity;
	let maxX = -Infinity;
	let maxY = -Infinity;
	for (const [x, y] of points) {
		if (x < minX) minX = x;
		if (y < minY) minY = y;
		if (x > maxX) maxX = x;
		if (y > maxY) maxY = y;
	}
	const dx = maxX - minX || 1;
	const dy = maxY - minY || 1;
	const all: [number, number][] = [
		...points,
		[minX - 10 * dx, minY - 10 * dy],
		[maxX + 10 * dx, minY - 10 * dy],
		[minX + (maxX - minX) / 2, maxY + 10 * dy]
	];

	let triangles: [number, number, number][] = [[n, n + 1, n + 2]];

	function inCircumcircle(pi: number, a: number, b: number, c: number): boolean {
		const p = all[pi]!;
		const pa = all[a]!;
		const pb = all[b]!;
		const pc = all[c]!;
		// Robust circumcircle test via determinant. The sign depends on the
		// orientation of (a,b,c); normalize by the orientation so the result is
		// consistent regardless of winding.
		const ax = pa[0] - p[0];
		const ay = pa[1] - p[1];
		const bx = pb[0] - p[0];
		const by = pb[1] - p[1];
		const cx = pc[0] - p[0];
		const cy = pc[1] - p[1];
		const det =
			(ax * ax + ay * ay) * (bx * cy - by * cx) -
			(bx * bx + by * by) * (ax * cy - ay * cx) +
			(cx * cx + cy * cy) * (ax * by - ay * bx);
		// Orientation of (a, b, c):
		const orient =
			(pa[0] - pc[0]) * (pb[1] - pc[1]) - (pb[0] - pc[0]) * (pa[1] - pc[1]);
		// If the triangle is counterclockwise, det > 0 means inside.
		return orient > 0 ? det > 0 : det < 0;
	}

	for (let i = 0; i < n; i++) {
		// Find all triangles whose circumcircle contains point i.
		const bad: [number, number, number][] = triangles.filter((tri) =>
			inCircumcircle(i, tri[0], tri[1], tri[2])
		);

		// Boundary edges: edges of bad triangles that appear only once.
		const edgeCount = new Map<string, number>();
		for (const tri of bad) {
			const edges: [number, number][] = [
				[tri[0], tri[1]],
				[tri[1], tri[2]],
				[tri[2], tri[0]]
			];
			for (const [a, b] of edges) {
				const key = a < b ? `${a}:${b}` : `${b}:${a}`;
				edgeCount.set(key, (edgeCount.get(key) ?? 0) + 1);
			}
		}
		const boundary: [number, number][] = [];
		for (const [key, count] of edgeCount) {
			if (count === 1) {
				const [a, b] = key.split(':').map(Number) as [number, number];
				boundary.push([a, b]);
			}
		}

		// Remove bad triangles; re-add from boundary edges + new point.
		triangles = triangles.filter((tri) => !bad.includes(tri));
		for (const [a, b] of boundary) {
			triangles.push([a, b, i]);
		}
	}

	// Drop triangles touching the super-triangle.
	return triangles.filter(
		(tri) => tri[0]! < n && tri[1]! < n && tri[2]! < n
	);
}

/**
 * Build a triangulated transform from control points.
 */
export function buildTriangulatedTransform(points: ControlPoint[]): TriangulatedTransform {
	if (points.length < 3) {
		throw new Error('Triangulated georef needs at least 3 control points');
	}
	const pixelPts: [number, number][] = points.map((p) => p.pixel);
	const tris = delaunayTriangulate(pixelPts);
	if (tris.length === 0) {
		throw new Error('Triangulation produced no triangles');
	}

	// Fallback affine: least-squares over all points (same as fitAffine).
	const design: [number, number, number][] = points.map((p) => [p.pixel[0], p.pixel[1], 1]);
	const lons = points.map((p) => p.lonlat[0]);
	const lats = points.map((p) => p.lonlat[1]);
	const [a, b, c] = solveLeastSquares(design, lons);
	const [d, e, f] = solveLeastSquares(design, lats);
	const fallback: AffineLike = {
		forward: [
			[a, b, c],
			[d, e, f]
		]
	};

	return {
		type: 'triangulated',
		triangles: tris.map(([ia, ib, ic]) => {
			const pa = points[ia]!;
			const pb = points[ib]!;
			const pc = points[ic]!;
			return {
				a: pa.pixel,
				b: pb.pixel,
				c: pc.pixel,
				lonLatA: pa.lonlat,
				lonLatB: pb.lonlat,
				lonLatC: pc.lonlat
			};
		}),
		fallback
	};
}

function solveLeastSquares(rows: [number, number, number][], targets: number[]): [number, number, number] {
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
	// Gaussian elimination
	const a = ata.map((r) => [...r]);
	const b = [...atb];
	for (let col = 0; col < 3; col++) {
		let pivot = col;
		for (let row = col + 1; row < 3; row++) {
			if (Math.abs(a[row]![col]!) > Math.abs(a[pivot]![col]!)) pivot = row;
		}
		if (Math.abs(a[pivot]![col]!) < 1e-12) throw new Error('Degenerate control points');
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

function pointInTriangle(
	p: [number, number],
	a: [number, number],
	b: [number, number],
	c: [number, number]
): boolean {
	const d1 = (p[0] - b[0]) * (a[1] - b[1]) - (a[0] - b[0]) * (p[1] - b[1]);
	const d2 = (p[0] - c[0]) * (b[1] - c[1]) - (b[0] - c[0]) * (p[1] - c[1]);
	const d3 = (p[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (p[1] - a[1]);
	const hasNeg = d1 < 0 || d2 < 0 || d3 < 0;
	const hasPos = d1 > 0 || d2 > 0 || d3 > 0;
	return !(hasNeg && hasPos);
}

/**
 * Project a pixel coordinate to lon/lat using the triangulated transform.
 * Falls back to the global affine outside the convex hull.
 */
export function triangulatedPixelToLonLat(
	t: TriangulatedTransform,
	x: number,
	y: number
): [number, number] {
	const p: [number, number] = [x, y];
	for (const tri of t.triangles) {
		if (pointInTriangle(p, tri.a, tri.b, tri.c)) {
			// Barycentric coordinates
			const v0: [number, number] = [tri.b[0] - tri.a[0], tri.b[1] - tri.a[1]];
			const v1: [number, number] = [tri.c[0] - tri.a[0], tri.c[1] - tri.a[1]];
			const v2: [number, number] = [p[0] - tri.a[0], p[1] - tri.a[1]];
			const denom = v0[0] * v1[1] - v1[0] * v0[1];
			if (Math.abs(denom) < 1e-12) break;
			const v = (v2[0] * v1[1] - v1[0] * v2[1]) / denom;
			const w = (v0[0] * v2[1] - v2[0] * v0[1]) / denom;
			const u = 1 - v - w;
			if (u < -1e-9 || v < -1e-9 || w < -1e-9) continue;
			const lon = u * tri.lonLatA[0] + v * tri.lonLatB[0] + w * tri.lonLatC[0];
			const lat = u * tri.lonLatA[1] + v * tri.lonLatB[1] + w * tri.lonLatC[1];
			return [lon, lat];
		}
	}
	// Fallback affine
	const [r0, r1] = t.fallback.forward;
	return [r0[0]! * x + r0[1]! * y + r0[2]!, r1[0]! * x + r1[1]! * y + r1[2]!];
}

/** Residual of each control point under the transform (km). */
export function triangulatedResidualsKm(
	t: TriangulatedTransform,
	points: ControlPoint[]
): number[] {
	const toRad = (d: number) => (d * Math.PI) / 180;
	const haversine = (a: [number, number], b: [number, number]) => {
		const dLat = toRad(b[1] - a[1]);
		const dLon = toRad(b[0] - a[0]);
		const s =
			Math.sin(dLat / 2) ** 2 +
			Math.cos(toRad(a[1])) * Math.cos(toRad(b[1])) * Math.sin(dLon / 2) ** 2;
		return 6371 * 2 * Math.atan2(Math.sqrt(s), Math.sqrt(1 - s));
	};
	return points.map((p) => {
		const [lon, lat] = triangulatedPixelToLonLat(t, p.pixel[0], p.pixel[1]);
		return haversine(p.lonlat, [lon, lat]);
	});
}

/** A single GeoJSON point feature, for potential overlay/debugging. */
export function controlPointFeatures(points: ControlPoint[]): Feature[] {
	return points.map((p, i) => ({
		type: 'Feature',
		properties: { id: `gcp-${i}` },
		geometry: { type: 'Point', coordinates: p.lonlat }
	}));
}
