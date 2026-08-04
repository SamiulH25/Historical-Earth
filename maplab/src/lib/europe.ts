import type { Geometry } from 'geojson';

/** WW2 European theater — same bbox as war spec. */
export const EUROPE_BBOX: [number, number, number, number] = [-30, 25, 60, 72];

export const EUROPE_VIEW = {
	center: [15, 50] as [number, number],
	zoom: 4.2,
	pitch: 0,
	bearing: 0
};

export function inEuropeBbox(lon: number, lat: number): boolean {
	const [w, s, e, n] = EUROPE_BBOX;
	return lon >= w && lon <= e && lat >= s && lat <= n;
}

/** Keep features whose centroid falls in the European theater. */
export function filterToEurope<T extends { geometry?: Geometry | null }>(features: T[]): T[] {
	return features.filter((f) => {
		const c = centroidOf(f.geometry);
		return c ? inEuropeBbox(c[0], c[1]) : false;
	});
}

function centroidOf(geometry: Geometry | null | undefined): [number, number] | null {
	if (!geometry) return null;
	if (geometry.type === 'Point') return geometry.coordinates as [number, number];
	const coords: [number, number][] = [];
	const walk = (g: Geometry) => {
		if (g.type === 'Polygon') coords.push(...(g.coordinates[0] as [number, number][]));
		else if (g.type === 'MultiPolygon')
			for (const poly of g.coordinates) coords.push(...(poly[0] as [number, number][]));
	};
	walk(geometry);
	if (coords.length === 0) return null;
	let sx = 0;
	let sy = 0;
	for (const [x, y] of coords) {
		sx += x;
		sy += y;
	}
	return [sx / coords.length, sy / coords.length];
}
