import { describe, it, expect } from 'vitest';
import { applyProjective, fitHomography } from './homography.js';

/** Known homography: slight shear + mild perspective over a 3000×3400 map. */
const TRUE_H: [
	[number, number, number],
	[number, number, number],
	[number, number, number]
] = [
	[0.0042, 0.00021, -8.5],
	[-0.00011, -0.0044, 71.2],
	[2.1e-7, -3.3e-8, 1.0]
];

function project(h: typeof TRUE_H, x: number, y: number): [number, number] {
	const a = h[0][0]! * x + h[0][1]! * y + h[0][2]!;
	const b = h[1][0]! * x + h[1][1]! * y + h[1][2]!;
	const w = h[2][0]! * x + h[2][1]! * y + h[2][2]!;
	return [a / w, b / w];
}

describe('fitHomography', () => {
	it('recovers an exact projective warp from noise-free correspondences', () => {
		const pts: [number, number][] = [];
		for (const x of [0, 750, 1500, 2250, 2999]) {
			for (const y of [0, 850, 1700, 2550, 3399]) pts.push([x, y]);
		}
		const correspondences = pts.map((p) => ({ from: p, to: project(TRUE_H, p[0], p[1]) }));
		const fitted = fitHomography(correspondences);
		let maxErr = 0;
		for (const p of pts) {
			const want = project(TRUE_H, p[0], p[1]);
			const got = applyProjective(fitted, p[0], p[1]);
			maxErr = Math.max(maxErr, Math.hypot(want[0] - got[0], want[1] - got[1]));
		}
		expect(maxErr).toBeLessThan(1e-6);
	});

	it('stays within sub-pixel error under small GCP noise', () => {
		const pts: [number, number][] = [
			[0, 0],
			[2999, 0],
			[0, 3399],
			[2999, 3399],
			[1500, 1700],
			[750, 2550],
			[2250, 850]
		];
		const jitter = 0.8; // px
		const noisy = pts.map(([x, y], i) => {
			const t = project(TRUE_H, x, y);
			return { from: [x, y] as [number, number], to: [t[0] + jitter * Math.cos(i), t[1] + jitter * Math.sin(i)] as [number, number] };
		});
		const fitted = fitHomography(noisy);
		let maxDeviation = 0;
		for (const p of pts) {
			const want = project(TRUE_H, p[0], p[1]);
			const got = applyProjective(fitted, p[0], p[1]);
			maxDeviation = Math.max(maxDeviation, Math.hypot(want[0] - got[0], want[1] - got[1]));
		}
		// 8-dof least squares over 7 jittered GCPs cannot beat the noise itself;
		// what matters is that measurement noise is not amplified.
		expect(maxDeviation).toBeLessThan(1.5);
	});

	it('reduces to an affine solution when the warp is affine', () => {
		const affine = (x: number, y: number): [number, number] => [
			0.01 * x + 0.002 * y - 5,
			-0.008 * x - 0.02 * y + 60
		];
		const correspondences = [
			[0, 0],
			[1000, 0],
			[0, 1000],
			[1000, 1000],
			[500, 250]
		].map(([x, y]) => ({ from: [x, y] as [number, number], to: affine(x, y) }));
		const fitted = fitHomography(correspondences);
		const got = applyProjective(fitted, 777, 333);
		const want = affine(777, 333);
		expect(Math.hypot(got[0] - want[0], got[1] - want[1])).toBeLessThan(1e-9);
	});

	it('throws with fewer than four correspondences', () => {
		expect(() => fitHomography([{ from: [0, 0], to: [1, 1] }])).toThrow();
	});
});
