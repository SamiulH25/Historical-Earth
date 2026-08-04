import { describe, expect, it } from 'vitest';
import {
	computeFlagPixelRatio,
	flagLogicalDimensions,
	FLAG_LOGICAL_HEIGHT,
	FLAG_LOGICAL_WIDTH
} from './flagSizing';

describe('flagSizing', () => {
	it('defines logical bounds matching flagcdn 32×24', () => {
		expect(FLAG_LOGICAL_WIDTH).toBe(32);
		expect(FLAG_LOGICAL_HEIGHT).toBe(24);
	});

	it('keeps flagcdn-sized sources at pixelRatio 1', () => {
		expect(computeFlagPixelRatio(32, 24)).toBe(1);
		const dims = flagLogicalDimensions(32, 24);
		expect(dims.pixelRatio).toBe(1);
		expect(dims.width).toBe(32);
		expect(dims.height).toBe(24);
	});

	it('normalizes 320×240 custom PNGs to 32×24 logical size', () => {
		const dims = flagLogicalDimensions(320, 240);
		expect(dims.pixelRatio).toBe(10);
		expect(dims.width).toBeCloseTo(32);
		expect(dims.height).toBeCloseTo(24);
	});

	it('normalizes 320×200 wide flags preserving aspect ratio', () => {
		const dims = flagLogicalDimensions(320, 200);
		expect(dims.pixelRatio).toBe(10);
		expect(dims.width).toBeCloseTo(32);
		expect(dims.height).toBeCloseTo(20);
		expect(dims.height).toBeLessThanOrEqual(FLAG_LOGICAL_HEIGHT);
	});

	it('normalizes 640×480 high-res sources', () => {
		const dims = flagLogicalDimensions(640, 480);
		expect(dims.pixelRatio).toBe(20);
		expect(dims.width).toBeCloseTo(32);
		expect(dims.height).toBeCloseTo(24);
	});

	it('handles tall unusual aspect ratios within height bound', () => {
		const dims = flagLogicalDimensions(48, 96);
		expect(dims.pixelRatio).toBe(4);
		expect(dims.width).toBeCloseTo(12);
		expect(dims.height).toBeCloseTo(24);
		expect(dims.width).toBeLessThanOrEqual(FLAG_LOGICAL_WIDTH);
		expect(dims.height).toBeLessThanOrEqual(FLAG_LOGICAL_HEIGHT);
	});

	it('handles wide unusual aspect ratios within width bound', () => {
		const dims = flagLogicalDimensions(96, 48);
		expect(dims.pixelRatio).toBe(3);
		expect(dims.width).toBeCloseTo(32);
		expect(dims.height).toBeCloseTo(16);
	});

	it('matches sourced custom flag dimensions (330×220)', () => {
		const dims = flagLogicalDimensions(330, 220);
		expect(dims.pixelRatio).toBeCloseTo(10.3125);
		expect(dims.width).toBeCloseTo(32);
		expect(dims.height).toBeCloseTo(21.33, 1);
		expect(dims.width).toBeLessThanOrEqual(FLAG_LOGICAL_WIDTH);
		expect(dims.height).toBeLessThanOrEqual(FLAG_LOGICAL_HEIGHT);
	});

	it('falls back to pixelRatio 1 for invalid dimensions', () => {
		expect(computeFlagPixelRatio(0, 24)).toBe(1);
		expect(computeFlagPixelRatio(32, -1)).toBe(1);
		expect(computeFlagPixelRatio(NaN, 24)).toBe(1);
		expect(computeFlagPixelRatio(32, Infinity)).toBe(1);
	});
});
