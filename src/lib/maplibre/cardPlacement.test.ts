import { describe, expect, it } from 'vitest';
import { computeCardPlacement, leaderPath } from './cardPlacement';

describe('cardPlacement', () => {
	it('places the card above the anchor by default', () => {
		const placement = computeCardPlacement({ x: 400, y: 300 }, 300, 200, {
			width: 1200,
			height: 800
		});

		expect(placement.placeBelow).toBe(false);
		expect(placement.cardTop).toBe(300 - 14 - 200);
		expect(placement.lineEnd).toEqual({ x: 400, y: 300 });
		expect(placement.lineStart.y).toBe(placement.cardTop + 200);
	});

	it('flips below when the card would clip the top edge', () => {
		const placement = computeCardPlacement({ x: 400, y: 80 }, 300, 200, {
			width: 1200,
			height: 800
		});

		expect(placement.placeBelow).toBe(true);
		expect(placement.cardTop).toBe(80 + 14);
		expect(placement.lineStart.y).toBe(placement.cardTop);
	});

	it('clamps horizontal position inside the viewport', () => {
		const placement = computeCardPlacement({ x: 20, y: 300 }, 300, 200, {
			width: 1200,
			height: 800
		});

		expect(placement.cardLeft).toBe(16);
	});

	it('builds a curved leader path', () => {
		const path = leaderPath({ x: 100, y: 100 }, { x: 120, y: 200 });
		expect(path).toMatch(/^M 100 100 C /);
		expect(path).toContain('120 200');
	});
});
