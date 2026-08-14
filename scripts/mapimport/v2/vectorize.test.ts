import { describe, it, expect } from 'vitest';
import { vectorizeLabels } from './vectorize.js';
import type { PaletteRegion } from './types.js';

const identityTransform = {
	type: 'affine' as const,
	forward: [
		[0.05, 0, -5],
		[0, -0.05, 55]
	] as [[number, number, number], [number, number, number]],
	inverse: [
		[20, 0, 100],
		[0, -20, 1100]
	] as [[number, number, number], [number, number, number]]
};

describe('vectorizeLabels', () => {
	it('extracts a rectangle region as polygon feature', () => {
		const w = 40;
		const h = 40;
		const labels = new Uint16Array(w * h);
		const region: PaletteRegion = { id: 'box', rgb: [200, 0, 0] };
		const regionByLabel = new Map<number, PaletteRegion>([[1, region]]);

		for (let y = 10; y < 30; y++) {
			for (let x = 10; x < 30; x++) {
				labels[y * w + x] = 1;
			}
		}

		const features = vectorizeLabels(labels, w, h, { x: 0, y: 0 }, identityTransform, 'equirectangular', regionByLabel, {
			minRegionPixels: 100,
			simplifyToleranceDeg: 0.001,
			mergeAdjacent: true
		});

		expect(features.length).toBe(1);
		expect(features[0]!.properties?.regionId).toBe('box');
		expect(features[0]!.geometry?.type).toMatch(/Polygon|MultiPolygon/);
	});

	it('drops a pixel spike when spikeWidthPx is set', () => {
		const w = 56;
		const h = 40;
		const labels = new Uint16Array(w * h);
		const region: PaletteRegion = { id: 'box', rgb: [200, 0, 0] };
		const regionByLabel = new Map<number, PaletteRegion>([[1, region]]);
		for (let y = 8; y <= 32; y++) {
			for (let x = 8; x <= 32; x++) labels[y * w + x] = 1;
		}
		for (let y = 18; y <= 21; y++) {
			for (let x = 32; x <= 50; x++) labels[y * w + x] = 1;
		}

		const spiked = vectorizeLabels(
			labels, w, h, { x: 0, y: 0 }, identityTransform, 'equirectangular', regionByLabel,
			{ minRegionPixels: 50, simplifyToleranceDeg: 0.0001, mergeAdjacent: true, simplifyPixelRadius: 1.5, spikeWidthPx: 0 }
		);
		const cleaned = vectorizeLabels(
			labels, w, h, { x: 0, y: 0 }, identityTransform, 'equirectangular', regionByLabel,
			{ minRegionPixels: 50, simplifyToleranceDeg: 0.0001, mergeAdjacent: true, simplifyPixelRadius: 1.5, spikeWidthPx: 3 }
		);
		expect(spiked.length).toBe(1);
		expect(cleaned.length).toBe(1);
		const spikeCoords = (spiked[0]!.geometry as { coordinates: number[][][] }).coordinates[0]!;
		const cleanCoords = (cleaned[0]!.geometry as { coordinates: number[][][] }).coordinates[0]!;
		expect(cleanCoords.length).toBeLessThan(spikeCoords.length);
	});

	it('keeps an enclosed hole when keepHoles is true', () => {
		const w = 30;
		const h = 30;
		const labels = new Uint16Array(w * h);
		const region: PaletteRegion = { id: 'donut', rgb: [0, 200, 0] };
		const regionByLabel = new Map<number, PaletteRegion>([[1, region]]);
		for (let y = 5; y < 25; y++) {
			for (let x = 5; x < 25; x++) labels[y * w + x] = 1;
		}
		for (let y = 12; y < 18; y++) {
			for (let x = 12; x < 18; x++) labels[y * w + x] = 0;
		}

		const features = vectorizeLabels(
			labels, w, h, { x: 0, y: 0 }, identityTransform, 'equirectangular', regionByLabel,
			{ minRegionPixels: 20, simplifyToleranceDeg: 0.0001, mergeAdjacent: true, keepHoles: true }
		);
		expect(features.length).toBe(1);
		expect(features[0]!.geometry?.type).toBe('Polygon');
		const poly = features[0]!.geometry as { coordinates: number[][][] };
		expect(poly.coordinates.length).toBeGreaterThanOrEqual(2);
	});
});
