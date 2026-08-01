import centroid from '@turf/centroid';
import type { Feature } from 'geojson';

export interface GeoAnchor {
	lon: number;
	lat: number;
}

function isFiniteCoord(value: number): boolean {
	return Number.isFinite(value);
}

/** Prefer label centroid, then point geometry, then polygon centroid, then click fallback. */
export function extractAnchorFromFeature(
	feature: Feature,
	fallback: { lon: number; lat: number }
): GeoAnchor {
	const props = feature.properties ?? {};
	const labelLon = Number(props.labelCentroidLon);
	const labelLat = Number(props.labelCentroidLat);
	if (isFiniteCoord(labelLon) && isFiniteCoord(labelLat)) {
		return { lon: labelLon, lat: labelLat };
	}

	const geometry = feature.geometry;
	if (geometry?.type === 'Point') {
		const [lon, lat] = geometry.coordinates;
		if (isFiniteCoord(lon) && isFiniteCoord(lat)) {
			return { lon, lat };
		}
	}

	if (
		geometry &&
		(geometry.type === 'Polygon' ||
			geometry.type === 'MultiPolygon' ||
			geometry.type === 'LineString' ||
			geometry.type === 'MultiLineString')
	) {
		try {
			const center = centroid(feature);
			const [lon, lat] = center.geometry.coordinates;
			if (isFiniteCoord(lon) && isFiniteCoord(lat)) {
				return { lon, lat };
			}
		} catch {
			// Fall through to click position.
		}
	}

	return fallback;
}
