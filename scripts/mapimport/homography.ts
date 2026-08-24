import type { ControlPoint } from './types.js';

/**
 * Row-major 3×3 projective transform (homography).
 * [lon, lat, w] = H · [x, y, 1]; result = (lon/w, lat/w).
 */
export type ProjectiveTransform = [
	[number, number, number],
	[number, number, number],
	[number, number, number]
];

/** Apply a projective transform to a pixel coordinate. */
export function applyProjective(
	h: ProjectiveTransform,
	x: number,
	y: number
): [number, number] {
	const a = h[0][0]! * x + h[0][1]! * y + h[0][2]!;
	const b = h[1][0]! * x + h[1][1]! * y + h[1][2]!;
	const w = h[2][0]! * x + h[2][1]! * y + h[2][2]!;
	if (Math.abs(w) < 1e-12) throw new Error('Projective transform degenerate at point');
	return [a / w, b / w];
}

/** Gaussian elimination with partial pivoting for an n×n system. */
function solveLinearSystem(a: number[][], b: number[]): number[] {
	const n = b.length;
	for (let col = 0; col < n; col++) {
		let pivot = col;
		for (let row = col + 1; row < n; row++) {
			if (Math.abs(a[row]![col]!) > Math.abs(a[pivot]![col]!)) pivot = row;
		}
		if (Math.abs(a[pivot]![col]!) < 1e-12) throw new Error('Singular system in homography solve');
		if (pivot !== col) {
			[a[col], a[pivot]] = [a[pivot]!, a[col]!];
			[b[col], b[pivot]] = [b[pivot]!, b[col]!];
		}
		const inv = 1 / a[col]![col]!;
		for (let row = col + 1; row < n; row++) {
			const factor = a[row]![col]! * inv;
			if (factor === 0) continue;
			for (let k = col; k < n; k++) a[row]![k]! -= factor * a[col]![k]!;
			b[row]! -= factor * b[col]!;
		}
	}
	const x = new Array<number>(n).fill(0);
	for (let row = n - 1; row >= 0; row--) {
		let sum = b[row]!;
		for (let k = row + 1; k < n; k++) sum -= a[row]![k]! * x[k]!;
		x[row] = sum / a[row]![row]!;
	}
	return x;
}

/**
 * Fit homography mapping pixel → target coords by normalized DLT.
 * Fixes h22 = 1 (target space is locally affine — no perspective foreshortening
 * in lon/lat output), solving an 8-parameter linear system.
 */
export function fitHomography(
	correspondences: { from: [number, number]; to: [number, number] }[]
): ProjectiveTransform {
	if (correspondences.length < 4) {
		throw new Error('Homography needs at least 4 correspondences');
	}

	// Normalize both spaces to ~[-1, 1] for conditioning.
	const centerScale = (pts: { p: [number, number] }[]) => {
		let sx = 0;
		let sy = 0;
		for (const q of pts) {
			sx += q.p[0];
			sy += q.p[1];
		}
		sx /= pts.length;
		sy /= pts.length;
		let meanDist = 0;
		for (const q of pts) meanDist += Math.hypot(q.p[0] - sx, q.p[1] - sy);
		meanDist /= pts.length;
		const s = meanDist > 1e-9 ? Math.SQRT2 / meanDist : 1;
		return { cx: sx, cy: sy, s };
	};

	const srcPts = correspondences.map((c) => ({ p: c.from }));
	const dstPts = correspondences.map((c) => ({ p: c.to }));
	const N1 = centerScale(srcPts);
	const N2 = centerScale(dstPts);

	const rows: number[][] = [];
	const rhs: number[] = [];
	for (const c of correspondences) {
		const [u, v] = [(c.from[0] - N1.cx) * N1.s, (c.from[1] - N1.cy) * N1.s];
		const [x, y] = [(c.to[0] - N2.cx) * N2.s, (c.to[1] - N2.cy) * N2.s];
		// h22 = 1:  u*h00 + v*h01 + h02 - x*(u*h10 + v*h11 + h12) = x
		rows.push([u, v, 1, 0, 0, 0, -x * u, -x * v]);
		rhs.push(x);
		//        0, 0, 0, u, v, 1, -y*u, -y*v ; -y*(...)= y
		rows.push([0, 0, 0, u, v, 1, -y * u, -y * v]);
		rhs.push(y);
	}

	const ata: number[][] = Array.from({ length: 8 }, () => new Array<number>(8).fill(0));
	const atb: number[] = new Array<number>(8).fill(0);
	for (let r = 0; r < rows.length; r++) {
		for (let i = 0; i < 8; i++) {
			atb[i]! += rows[r]![i]! * rhs[r]!;
			for (let jcol = 0; jcol < 8; jcol++) {
				ata[i]![jcol]! += rows[r]![i]! * rows[r]![jcol]!;
			}
		}
	}

	const hN = solveLinearSystem(ata, atb);
	// H' acts on normalized source coords; fold both normalizations into one raw
	// pixel → raw target homography so callers never see the normalized spaces.
	// x = (num0·p / s2) + cx2  with num0 = [h00,h01,h02] in raw source coords.
	const rowFor = (
		h0: number,
		h1: number,
		h2: number
	): [number, number, number] => [
		h0 * N1.s,
		h1 * N1.s,
		h2 - h0 * N1.s * N1.cx - h1 * N1.s * N1.cy
	];
	const num0 = rowFor(hN[0]!, hN[1]!, hN[2]!);
	const num1 = rowFor(hN[3]!, hN[4]!, hN[5]!);
	// w-row: W' = h20 u' + h21 v' + 1 expanded into raw source coords.
	const wRow: [number, number, number] = [
		hN[6]! * N1.s,
		hN[7]! * N1.s,
		1 - hN[6]! * N1.s * N1.cx - hN[7]! * N1.s * N1.cy
	];
	return [
		[
			num0[0]! / N2.s + N2.cx * wRow[0]!,
			num0[1]! / N2.s + N2.cx * wRow[1]!,
			num0[2]! / N2.s + N2.cx * wRow[2]!
		],
		[
			num1[0]! / N2.s + N2.cy * wRow[0]!,
			num1[1]! / N2.s + N2.cy * wRow[1]!,
			num1[2]! / N2.s + N2.cy * wRow[2]!
		],
		wRow
	];
}
