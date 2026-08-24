import type { LonLat } from '../../src/lib/war/model.js';
import { haversineKm } from '../war/v2/geometry.js';
import type { AffineTransform, ControlPoint, GeorefRef } from './types.js';

/** Solve least-squares Ax = b for a 3-column design matrix. */
function solveLeastSquares3(rows: [number, number, number][], targets: number[]): [number, number, number] {
	const n = rows.length;
	const ata = [
		[0, 0, 0],
		[0, 0, 0],
		[0, 0, 0]
	] as [number, number, number][];
	const atb = [0, 0, 0] as [number, number, number];

	for (let i = 0; i < n; i++) {
		const row = rows[i]!;
		const t = targets[i]!;
		for (let j = 0; j < 3; j++) {
			atb[j] += row[j]! * t;
			for (let k = 0; k < 3; k++) {
				ata[j]![k]! += row[j]! * row[k]!;
			}
		}
	}

	return solve3x3(ata, atb);
}

/** Gaussian elimination for 3×3 system. */
function solve3x3(
	matrix: [number, number, number][],
	rhs: [number, number, number]
): [number, number, number] {
	const a = matrix.map((row) => [...row] as [number, number, number]);
	const b = [...rhs] as [number, number, number];

	for (let col = 0; col < 3; col++) {
		let pivot = col;
		for (let row = col + 1; row < 3; row++) {
			if (Math.abs(a[row]![col]!) > Math.abs(a[pivot]![col]!)) pivot = row;
		}
		if (Math.abs(a[pivot]![col]!) < 1e-12) {
			throw new Error('Degenerate control-point configuration — points may be collinear');
		}
		if (pivot !== col) {
			[a[col], a[pivot]] = [a[pivot]!, a[col]!];
			[b[col], b[pivot]] = [b[pivot]!, b[col]!];
		}
		const pivotVal = a[col]![col]!;
		for (let row = col + 1; row < 3; row++) {
			const factor = a[row]![col]! / pivotVal;
			for (let k = col; k < 3; k++) {
				a[row]![k]! -= factor * a[col]![k]!;
			}
			b[row]! -= factor * b[col]!;
		}
	}

	const x = [0, 0, 0] as [number, number, number];
	for (let row = 2; row >= 0; row--) {
		let sum = b[row]!;
		for (let k = row + 1; k < 3; k++) {
			sum -= a[row]![k]! * x[k]!;
		}
		x[row] = sum / a[row]![row]!;
	}
	return x;
}

/** Invert 2×2 matrix [[a,b],[d,e]]. */
function invert2x2(a: number, b: number, d: number, e: number): [number, number, number, number] | null {
	const det = a * e - b * d;
	if (Math.abs(det) < 1e-12) return null;
	const invDet = 1 / det;
	return [e * invDet, -b * invDet, -d * invDet, a * invDet];
}

export function fitAffineTransform(points: ControlPoint[]): AffineTransform {
	const design: [number, number, number][] = points.map((p) => [p.pixel[0], p.pixel[1], 1]);
	const lons = points.map((p) => p.lonlat[0]);
	const lats = points.map((p) => p.lonlat[1]);

	const [a, b, c] = solveLeastSquares3(design, lons);
	const [d, e, f] = solveLeastSquares3(design, lats);

	const forward: AffineTransform['forward'] = [
		[a, b, c],
		[d, e, f]
	];

	const inv = invert2x2(a, b, d, e);
	if (!inv) {
		throw new Error('Affine transform is not invertible');
	}
	const [ia, ib, id, ie] = inv;
	const ix = -(ia * c + ib * f);
	const iy = -(id * c + ie * f);

	const inverse: AffineTransform['inverse'] = [
		[ia, ib, ix],
		[id, ie, iy]
	];

	return { type: 'affine', forward, inverse };
}

export function fitAffineRejectOutliers(
	points: ControlPoint[],
	outlierKm: number,
	residualKm: (transform: AffineTransform, point: ControlPoint) => number
): AffineTransform {
	let current = points;
	for (let iter = 0; iter < 4; iter++) {
		if (current.length < 3) {
			throw new Error('Not enough control points after outlier rejection');
		}
		const transform = fitAffineTransform(current);
		const kept = current.filter((p) => residualKm(transform, p) <= outlierKm);
		if (kept.length === current.length) return transform;
		if (kept.length < 3) {
			throw new Error('Not enough control points after outlier rejection');
		}
		current = kept;
	}
	return fitAffineTransform(current);
}

export function pixelToLonLat(transform: AffineTransform, x: number, y: number): LonLat {
	const [row0, row1] = transform.forward;
	return [row0[0] * x + row0[1] * y + row0[2], row1[0] * x + row1[1] * y + row1[2]];
}

export function lonLatToPixel(transform: AffineTransform, lon: number, lat: number): [number, number] {
	const [row0, row1] = transform.inverse;
	return [row0[0] * lon + row0[1] * lat + row0[2], row1[0] * lon + row1[1] * lat + row1[2]];
}

export function buildGeorefRef(
	image: string,
	width: number,
	height: number,
	points: ControlPoint[],
	transform: AffineTransform
): GeorefRef {
	const residualPoints = points.map((p) => {
		const fitted = pixelToLonLat(transform, p.pixel[0], p.pixel[1]);
		const errorKm = haversineKm(p.lonlat, fitted);
		return {
			pixel: p.pixel,
			expected: p.lonlat,
			fitted,
			errorKm
		};
	});

	const errors = residualPoints.map((r) => r.errorKm);
	const maxKm = Math.max(...errors);
	const meanKm = errors.reduce((sum, e) => sum + e, 0) / errors.length;
	const rmsKm = Math.sqrt(errors.reduce((sum, e) => sum + e * e, 0) / errors.length);

	return {
		image,
		width,
		height,
		transform,
		// Schema default made explicit; callers override via georefRefSchema.parse input.
		projection: 'equirectangular' as const,
		residuals: { maxKm, meanKm, rmsKm, points: residualPoints }
	};
}
