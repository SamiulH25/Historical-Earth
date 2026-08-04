import { describe, it, expect } from 'vitest';
import {
	buildSeparableTransform,
	latToMercatorY,
	mercatorYToLat,
	pixelToLonLatProjected
} from './projection.js';

describe('projection', () => {
	it('round-trips mercator Y', () => {
		for (const lat of [0, 30, 51.5, 70]) {
			expect(mercatorYToLat(latToMercatorY(lat))).toBeCloseTo(lat, 8);
		}
	});

	it('maps pixel center to geographic center (equirectangular)', () => {
		const content = { x: 0, y: 0, width: 1000, height: 1000 };
		const geo = { west: -10, east: 10, north: 50, south: 30 };
		const t = buildSeparableTransform(content, geo, 'equirectangular');
		const [lon, lat] = pixelToLonLatProjected(t, 'equirectangular', 500, 500);
		expect(lon).toBeCloseTo(0, 6);
		expect(lat).toBeCloseTo(40, 6);
	});
});
