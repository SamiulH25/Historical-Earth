import { describe, it, expect } from 'vitest';
import { traceMaskComponents, signedShoelace, labelComponents } from './crackTrace.js';

function maskFrom(w: number, h: number, rects: { x: number; y: number; w: number; h: number }[]): Uint8Array {
	const mask = new Uint8Array(w * h);
	for (const r of rects) {
		for (let y = r.y; y < r.y + r.h; y++) {
			for (let x = r.x; x < r.x + r.w; x++) mask[y * w + x] = 1;
		}
	}
	return mask;
}

describe('traceMaskComponents', () => {
	it('traces a rectangle as a tight lattice ring', () => {
		const mask = maskFrom(10, 10, [{ x: 2, y: 2, w: 4, h: 3 }]);
		const components = traceMaskComponents(mask, 10, 10, { minPixels: 1 });
		expect(components.length).toBe(1);
		expect(components[0]!.holes.length).toBe(0);
		// Ring visits only lattice corners of the rect: (2,2)..(6,5)
		const xs = components[0]!.outer.map((p) => p[0]);
		const ys = components[0]!.outer.map((p) => p[1]);
		expect(Math.min(...xs)).toBe(2);
		expect(Math.max(...xs)).toBe(6);
		expect(Math.min(...ys)).toBe(2);
		expect(Math.max(...ys)).toBe(5);
		// Positive area = pixel count for a solid rect
		expect(signedShoelace(components[0]!.outer)).toBeCloseTo(12, 6);
	});

	it('keeps complementary masks tiled: shared edge identical, areas sum to union', () => {
		// Left region A: x<5 ; right region B: x>=5 — they share the vertical crack at x=5
		const maskA = maskFrom(10, 8, [{ x: 0, y: 0, w: 5, h: 8 }]);
		const maskB = maskFrom(10, 8, [{ x: 5, y: 0, w: 5, h: 8 }]);
		const a = traceMaskComponents(maskA, 10, 8, { minPixels: 1 })[0]!.outer;
		const b = traceMaskComponents(maskB, 10, 8, { minPixels: 1 })[0]!.outer;

		const sharedA = a.filter(([x, y]) => x === 5).sort();
		const sharedB = b.filter(([x]) => x === 5).sort((p, q) => p[1] - q[1]);
		expect(sharedA.length).toBeGreaterThan(0);
		// Same vertex set on the seam (orientation differs, geometry must not)
		const key = (p: [number, number]) => `${p[0]},${p[1]}`;
		const setA = new Set(sharedA.map(key));
		for (const p of sharedB) expect(setA.has(key(p))).toBe(true);

		expect(signedShoelace(a)).toBeCloseTo(40, 6);
		expect(signedShoelace(b)).toBeCloseTo(40, 6);
	});

	it('attaches an enclosed hole to its outer ring', () => {
		const mask = maskFrom(12, 12, [{ x: 1, y: 1, w: 10, h: 10 }]);
		// Punch a hole
		for (let y = 4; y < 8; y++) {
			for (let x = 4; x < 8; x++) mask[y * 12 + x] = 0;
		}
		const components = traceMaskComponents(mask, 12, 12, { minPixels: 1, minHolePixels: 1 });
		expect(components.length).toBe(1);
		expect(components[0]!.holes.length).toBe(1);
		expect(signedShoelace(components[0]!.holes[0]!)).toBeLessThan(0);
		expect(signedShoelace(components[0]!.holes[0]!)).toBeCloseTo(-16, 6);
	});

	it('drops tiny components below minPixels', () => {
		const mask = maskFrom(20, 20, [
			{ x: 0, y: 0, w: 6, h: 6 },
			{ x: 15, y: 15, w: 2, h: 2 }
		]);
		const components = traceMaskComponents(mask, 20, 20, { minPixels: 10 });
		expect(components.length).toBe(1);
	});

	it('separates diagonally touching cells into distinct rings', () => {
		const mask = new Uint8Array(4 * 4);
		mask[0] = 1; // cell (0,0)
		mask[5] = 1; // cell (1,1)
		const components = traceMaskComponents(mask, 4, 4, { minPixels: 1 });
		expect(components.length).toBe(2);
	});
});

describe('labelComponents', () => {
	it('labels 4-connected pixels as one component', () => {
		const mask = new Uint8Array(9);
		mask[0] = 1;
		mask[1] = 1;
		mask[4] = 1; // (1,1) touches (1,0) vertically
		const { ids, sizes } = labelComponents(mask, 3, 3);
		expect(sizes.length).toBe(1);
		expect(sizes[0]).toBe(3);
		expect(ids[0]).toBe(ids[4]);
	});
});
