import { describe, expect, it } from 'vitest';
import { densifyRouteCoordinates } from '$lib/geo/routeGeometry';

describe('routeGeometry', () => {
	it('inserts a midpoint for long east-west hops', () => {
		const coords = densifyRouteCoordinates([
			[-79.38, 43.65],
			[-123.12, 49.28]
		]);

		expect(coords.length).toBeGreaterThan(2);
		expect(coords[1][1]).toBeGreaterThanOrEqual(48);
	});
});
