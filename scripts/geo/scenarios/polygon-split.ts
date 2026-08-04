import {
	bbox,
	bboxClip,
	intersect,
	union,
	featureCollection,
	type BBox,
	type Feature,
	type MultiPolygon,
	type Polygon
} from '@turf/turf';

export type PolyFeature = Feature<Polygon | MultiPolygon>;

/** Molotov–Ribbentrop demarcation in Poland (Sep 1939), simplified along rivers — west = German zone. */
export const POLAND_PARTITION_LINE: [number, number][] = [
	[22.05, 54.45],
	[23.15, 53.85],
	[23.55, 52.75],
	[24.05, 51.55],
	[24.1, 50.35],
	[23.55, 49.55],
	[22.85, 49.05],
	[23.35, 48.25],
	[24.2, 47.55]
];

/** 1940 France line of demarcation — north/west = German occupation, south/east = Vichy. */
export const FRANCE_DEMARCATION_LINE: [number, number][] = [
	[6.15, 46.15],
	[3.2, 46.55],
	[1.1, 47.2],
	[0.7, 47.45],
	[-0.45, 46.05],
	[-1.05, 44.55],
	[-1.78, 43.35]
];

/** Italian front ~1943 — north = RSI, south = Kingdom of Italy. */
export const ITALY_ARMISTICE_LINE: [number, number][] = [
	[11.2, 44.05],
	[11.85, 42.85],
	[12.45, 41.85],
	[13.5, 41.15]
];

/** Eastern Slovakia clip — west of this line from Czechoslovakia. */
export const SLOVAKIA_WEST_LINE: [number, number][] = [
	[17.2, 49.55],
	[18.35, 49.05],
	[19.05, 48.55],
	[19.55, 48.05],
	[20.15, 47.75]
];

/** Yugoslavia split — west = Croatia (NDH), east = remainder. */
export const CROATIA_EAST_LINE: [number, number][] = [
	[18.5, 46.2],
	[18.85, 45.2],
	[19.1, 44.2],
	[19.35, 43.2],
	[19.6, 42.4]
];

function asPolyFeature(feature: Feature | null | undefined): PolyFeature | null {
	if (!feature?.geometry) return null;
	const type = feature.geometry.type;
	if (type !== 'Polygon' && type !== 'MultiPolygon') return null;
	return feature as PolyFeature;
}

function extendLineToBbox(line: [number, number][], box: BBox): [number, number][] {
	const [minX, minY, maxX, maxY] = box;
	return [[line[0][0], maxY], ...line, [line[line.length - 1][0], minY]];
}

/**
 * Build a half-plane mask polygon on the given side of a north→south polyline.
 * `west` / `north` = left side when walking the line from first to last point.
 */
export function halfPlaneMask(
	line: [number, number][],
	box: BBox,
	side: 'west' | 'east' | 'north' | 'south'
): Feature<Polygon> {
	const [minX, minY, maxX, maxY] = box;
	const extended = extendLineToBbox(line, box);

	if (side === 'west' || side === 'north') {
		const ring: [number, number][] = [
			[minX, minY],
			[minX, maxY],
			...extended.map(([lon, lat]) => [lon, lat] as [number, number]),
			[minX, minY]
		];
		return { type: 'Feature', properties: {}, geometry: { type: 'Polygon', coordinates: [ring] } };
	}

	const ring: [number, number][] = [
		[maxX, minY],
		[maxX, maxY],
		...extended.map(([lon, lat]) => [lon, lat] as [number, number]).reverse(),
		[maxX, minY]
	];
	return { type: 'Feature', properties: {}, geometry: { type: 'Polygon', coordinates: [ring] } };
}

export function splitByPolyline(
	feature: PolyFeature,
	line: [number, number][],
	side: 'west' | 'east' | 'north' | 'south'
): PolyFeature | null {
	const box = bbox(feature) as BBox;
	const mask = halfPlaneMask(line, box, side);
	try {
		return asPolyFeature(intersect(featureCollection([feature, mask])));
	} catch {
		return null;
	}
}

export function clipWestOfLon(feature: PolyFeature, lon: number): PolyFeature | null {
	return asPolyFeature(bboxClip(feature, [-180, -90, lon, 90]) as Feature);
}

export function clipEastOfLon(feature: PolyFeature, lon: number): PolyFeature | null {
	return asPolyFeature(bboxClip(feature, [lon, -90, 180, 90]) as Feature);
}

export function mergePolygons(features: PolyFeature[]): PolyFeature | null {
	const valid = features.filter((f) => f?.geometry);
	if (valid.length === 0) return null;
	if (valid.length === 1) return valid[0];

	let merged: PolyFeature | null = valid[0];
	for (let i = 1; i < valid.length; i++) {
		try {
			const next = union(featureCollection([merged, valid[i]].filter(Boolean) as PolyFeature[]));
			merged = asPolyFeature(next);
			if (!merged) return valid[0];
		} catch {
			continue;
		}
	}
	return merged;
}
