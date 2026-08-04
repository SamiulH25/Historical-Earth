import type { Polygon, MultiPolygon } from 'geojson';
import { bboxClip, bboxPolygon, intersect } from '@turf/turf';
import type { LonLat, TheaterBBox } from '../../../src/lib/war/model.js';

export function clipToTheater(
	geometry: Polygon | MultiPolygon,
	theaterBbox: TheaterBBox
): Polygon | MultiPolygon | null {
	const box = bboxPolygon([theaterBbox[0], theaterBbox[1], theaterBbox[2], theaterBbox[3]]);
	try {
		const clipped = bboxClip(
			{ type: 'Feature', properties: {}, geometry },
			box.bbox as [number, number, number, number]
		);
		if (clipped.geometry.type === 'Polygon' || clipped.geometry.type === 'MultiPolygon') {
			return clipped.geometry;
		}
	} catch {
		/* fall through */
	}
	try {
		const result = intersect({
			type: 'FeatureCollection',
			features: [
				{ type: 'Feature', properties: {}, geometry },
				box
			]
		});
		if (result?.geometry && (result.geometry.type === 'Polygon' || result.geometry.type === 'MultiPolygon')) {
			return result.geometry;
		}
	} catch {
		return null;
	}
	return null;
}

export function bboxNorthwest(bbox: TheaterBBox): LonLat {
	return [bbox[0], bbox[3]];
}
