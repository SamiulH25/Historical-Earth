import { describe, it, expect } from 'vitest';
import type { Feature } from 'geojson';
import { vectorizeLabels } from './vectorize.js';
import type { PaletteRegion } from './types.js';

const identityProjector = (x: number, y: number): [number, number] => [
	x * 0.05 - 5,
	55 - y * 0.05
];

function outerRing(feature: Feature): number[][] {
	const geometry = feature.geometry;
	if (!geometry || (geometry.type !== 'Polygon' && geometry.type !== 'MultiPolygon')) {
		throw new Error('expected polygon geometry');
	}
	const coordinates =
		geometry.type === 'Polygon' ? geometry.coordinates[0]! : geometry.coordinates[0]![0]!;
	return coordinates;
}

function allRings(feature: Feature): number[][][] {
	const geometry = feature.geometry;
	if (!geometry || geometry.type !== 'Polygon') throw new Error('expected Polygon');
	return geometry.coordinates as unknown as number[][][];
}

function shoelace(ring: number[][]): number {
	let s = 0;
	for (let i = 0; i < ring.length - 1; i++) {
		s += ring[i]![0]! * ring[i + 1]![1]! - ring[i + 1]![0]! * ring[i]![1]!;
	}
	return s;
}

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

		const features = vectorizeLabels(
			labels, w, h, { x: 0, y: 0 }, identityProjector, regionByLabel,
			{ minRegionPixels: 100, mergeAdjacent: true, simplifyPixelRadius: 0 }
		);

		expect(features.length).toBe(1);
		expect(features[0]!.properties?.regionId).toBe('box');
		expect(features[0]!.geometry?.type).toMatch(/Polygon|MultiPolygon/);
		const ring = outerRing(features[0]!);
		const xs = ring.map((c) => c[0]);
		expect(Math.min(...xs)).toBeCloseTo(10 * 0.05 - 5, 6);
		expect(Math.max(...xs)).toBeCloseTo(30 * 0.05 - 5, 6);
	});

	it('simplification collapses boundary noise while keeping the shape', () => {
		const w = 60;
		const h = 60;
		const labels = new Uint16Array(w * h);
		const region: PaletteRegion = { id: 'blob', rgb: [200, 0, 0] };
		const regionByLabel = new Map<number, PaletteRegion>([[1, region]]);
		for (let y = 14; y < 46; y++) {
			for (let x = 14; x < 46; x++) {
				const edgeNoise = ((x * 7 + y * 13) % 5) - 2;
				const core = x >= 15 && x < 45 && y >= 15 && y < 45;
				const fringe =
					x >= 14 && x < 46 && y >= 14 && y < 46 && Math.abs(edgeNoise) <= 1;
				if (core || fringe) labels[y * w + x] = 1;
			}
		}
		const raw = vectorizeLabels(
			labels, w, h, { x: 0, y: 0 }, identityProjector, regionByLabel,
			{ minRegionPixels: 50, mergeAdjacent: true, simplifyPixelRadius: 0 }
		);
		const simplified = vectorizeLabels(
			labels, w, h, { x: 0, y: 0 }, identityProjector, regionByLabel,
			{ minRegionPixels: 50, mergeAdjacent: true, simplifyPixelRadius: 1.5 }
		);
		expect(raw.length).toBe(1);
		expect(simplified.length).toBe(1);
		expect(outerRing(simplified[0]!).length).toBeLessThan(outerRing(raw[0]!).length);
		for (const dim of [0, 1]) {
			const rawVals = outerRing(raw[0]!).map((c) => c[dim]!);
			const simpVals = outerRing(simplified[0]!).map((c) => c[dim]!);
			expect(Math.min(...simpVals)).toBeGreaterThanOrEqual(Math.min(...rawVals) - 0.06);
			expect(Math.max(...simpVals)).toBeLessThanOrEqual(Math.max(...rawVals) + 0.06);
		}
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
			labels, w, h, { x: 0, y: 0 }, identityProjector, regionByLabel,
			{ minRegionPixels: 20, mergeAdjacent: true, keepHoles: true, simplifyPixelRadius: 0 }
		);
		expect(features.length).toBe(1);
		expect(features[0]!.geometry?.type).toBe('Polygon');
		expect(allRings(features[0]!).length).toBeGreaterThanOrEqual(2);
	});

	it('emits RFC7946 winding: exterior CCW, hole CW', () => {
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
			labels, w, h, { x: 0, y: 0 }, identityProjector, regionByLabel,
			{ minRegionPixels: 20, mergeAdjacent: true, keepHoles: true, simplifyPixelRadius: 0 }
		);
		const rings = allRings(features[0]!);
		expect(shoelace(rings[0]!)).toBeGreaterThan(0);
		expect(shoelace(rings[1]!)).toBeLessThan(0);
	});

	it('adjacent labels share the seam within simplification tolerance', () => {
		const w = 20;
		const h = 10;
		const labels = new Uint16Array(w * h);
		const left: PaletteRegion = { id: 'left', rgb: [1, 1, 1] };
		const right: PaletteRegion = { id: 'right', rgb: [2, 2, 2] };
		const regionByLabel = new Map<number, PaletteRegion>([[1, left], [2, right]]);
		for (let y = 2; y < 8; y++) {
			for (let x = 2; x < 10; x++) labels[y * w + x] = 1;
			for (let x = 10; x < 18; x++) labels[y * w + x] = 2;
		}
		const features = vectorizeLabels(
			labels, w, h, { x: 0, y: 0 }, identityProjector, regionByLabel,
			{ minRegionPixels: 10, mergeAdjacent: false, simplifyPixelRadius: 0 }
		);
		expect(features.length).toBe(2);
		const seamLon = identityProjector(10, 0)[0];
		const seamLats = (fi: number) => {
			const seen = new Set<number>();
			for (const c of outerRing(features[fi]!)) {
				if (Math.abs(c[0]! - seamLon) < 1e-9) seen.add(Math.round(c[1]! * 1e9) / 1e9);
			}
			return [...seen].sort((a, b) => a - b);
		};
		expect(seamLats(0)).toEqual(seamLats(1));
	});
});
