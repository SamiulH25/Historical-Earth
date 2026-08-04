import type { Feature, FeatureCollection, MultiPolygon, Polygon } from 'geojson';
import { mergeGeometries } from '../war/v2/overlap.js';
import { extractComponentRings, pixelRingToPolygon } from './contour.js';
import { getPixelRgb, type DecodedImage } from './image.js';
import { buildColorMatcher } from './trace.js';
import type { AffineTransform, BoundaryExtractConfig } from './types.js';

export function extractBoundaryPolygons(
	image: DecodedImage,
	transform: AffineTransform,
	config: BoundaryExtractConfig
): FeatureCollection {
	const crop = config.crop ?? { x: 0, y: 0, width: image.width, height: image.height };
	const features: Feature<Polygon | MultiPolygon>[] = [];

	for (const region of config.regions) {
		const matcher = buildColorMatcher({
			targetColor: region.targetColor,
			colorRange: region.colorRange,
			tolerance: region.tolerance ?? 40
		});

		const mask = new Uint8Array(image.width * image.height);
		for (let y = crop.y; y < crop.y + crop.height; y++) {
			for (let x = crop.x; x < crop.x + crop.width; x++) {
				const [r, g, b] = getPixelRgb(image, x, y);
				if (config.skipBackground && r > 245 && g > 245 && b > 245) continue;
				if (matcher.matches(r, g, b)) {
					mask[y * image.width + x] = 1;
				}
			}
		}

		const rings = extractComponentRings(mask, image.width, image.height, config.minRegionPixels);
		const polygons: Polygon[] = [];

		for (const ring of rings) {
			const poly = pixelRingToPolygon(ring, transform, config.simplifyToleranceDeg);
			const outer = poly.coordinates[0];
			if (outer && outer.length >= 4) {
				polygons.push(poly);
			}
		}

		if (polygons.length === 0) continue;

		let geometry: Polygon | MultiPolygon;
		if (config.mergeAdjacent && polygons.length > 1) {
			const merged = mergeGeometries(polygons);
			if (!merged) continue;
			geometry = merged;
		} else if (polygons.length === 1) {
			geometry = polygons[0]!;
		} else {
			geometry = { type: 'MultiPolygon', coordinates: polygons.map((p) => p.coordinates) };
		}

		features.push({
			type: 'Feature',
			properties: {
				id: region.id,
				regionId: region.id,
				label: region.label ?? region.id,
				source: 'mapimport',
				...(region.side ? { side: region.side } : {}),
				...(region.targetColor ? { fillColor: region.targetColor } : {})
			},
			geometry
		});
	}

	return { type: 'FeatureCollection', features };
}
