import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest';
import type { Map as MapLibreMap } from 'maplibre-gl';
import { LAYER_BORDERS_FILL, LAYER_BORDERS_LINE } from '$lib/maplibre/layerIds';
import {
	createBorderTransitionController,
	LAYER_BORDERS_FILL_PREV,
	LAYER_BORDERS_LINE_PREV
} from './borderTransitions';

function createMockMap(): MapLibreMap {
	const paint = new Map<string, unknown>();
	const layers = new Set([
		LAYER_BORDERS_FILL,
		LAYER_BORDERS_FILL_PREV,
		LAYER_BORDERS_LINE,
		'borders-line-casing',
		LAYER_BORDERS_LINE_PREV,
		'borders-line-casing-prev'
	]);

	return {
		getLayer: (id: string) => (layers.has(id) ? { id } : undefined),
		setPaintProperty: (layerId: string, prop: string, value: unknown) => {
			paint.set(`${layerId}:${prop}`, value);
		},
		getPaintProperty: (layerId: string, prop: string) => paint.get(`${layerId}:${prop}`),
		triggerRepaint: () => {}
	} as unknown as MapLibreMap;
}

describe('createBorderTransitionController', () => {
	let rafStub: typeof requestAnimationFrame;

	beforeEach(() => {
		rafStub = (cb: FrameRequestCallback) =>
			setTimeout(() => cb(performance.now()), 0) as unknown as number;
		vi.stubGlobal('requestAnimationFrame', rafStub);
		vi.stubGlobal('cancelAnimationFrame', (id: number) => clearTimeout(id));
	});

	afterEach(() => {
		vi.unstubAllGlobals();
	});

	it('settleInstant leaves current visible and prev hidden', () => {
		const map = createMockMap();
		const controller = createBorderTransitionController(map, () => false);

		controller.beginSnapshotChange(false);

		expect(map.getPaintProperty(LAYER_BORDERS_LINE, 'line-opacity')).toBe(1);
		expect(map.getPaintProperty(LAYER_BORDERS_LINE_PREV, 'line-opacity')).toBe(0);
		expect(map.getPaintProperty(LAYER_BORDERS_FILL, 'fill-opacity')).not.toEqual(
			expect.arrayContaining(['*'])
		);
		controller.destroy();
	});

	it('clamps negative fill multipliers during animation', async () => {
		const map = createMockMap();
		const controller = createBorderTransitionController(map, () => false);

		controller.beginSnapshotChange(true);
		expect(map.getPaintProperty(LAYER_BORDERS_LINE, 'line-opacity')).toBe(0);

		await new Promise((resolve) => setTimeout(resolve, 175));
		const fillDuring = map.getPaintProperty(LAYER_BORDERS_FILL, 'fill-opacity');
		if (Array.isArray(fillDuring) && fillDuring[0] === '*') {
			const multiplier = fillDuring[2] as number;
			expect(multiplier).toBeGreaterThanOrEqual(0);
			expect(multiplier).toBeLessThanOrEqual(1);
		}

		await new Promise((resolve) => setTimeout(resolve, 400));
		expect(map.getPaintProperty(LAYER_BORDERS_LINE, 'line-opacity')).toBe(1);
		expect(map.getPaintProperty(LAYER_BORDERS_LINE_PREV, 'line-opacity')).toBe(0);
		controller.destroy();
	});

	it('uses instant swap while scrubbing', () => {
		const map = createMockMap();
		let scrubbing = true;
		const controller = createBorderTransitionController(map, () => scrubbing);

		controller.beginSnapshotChange(true);
		expect(map.getPaintProperty(LAYER_BORDERS_LINE, 'line-opacity')).toBe(1);
		expect(controller.isAnimating()).toBe(false);

		scrubbing = false;
		controller.beginSnapshotChange(true);
		expect(controller.isAnimating()).toBe(true);
		controller.destroy();
	});
});
