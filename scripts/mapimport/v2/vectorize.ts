import type { Feature, MultiPolygon, Polygon } from 'geojson';
import { extractComponentRings, findInteriorHoles, pointInRing } from '../contour.js';
import { repairPolygon } from '../geometry-repair.js';
import { pixelToLonLatProjected, type MapProjection } from '../projection.js';
import { mergeGeometries } from '../../war/v2/overlap.js';
import type { AffineTransform } from '../types.js';
import type { PaletteRegion } from './types.js';

function ringToGeoPolygon(
	ring: [number, number][],
	transform: AffineTransform,
	projection: MapProjection
): Polygon {
	const coords: [number, number][] = ring.map(([x, y]) =>
		pixelToLonLatProjected(transform, projection, x, y)
	);
	if (coords.length > 0) {
		const f = coords[0]!;
		const l = coords[coords.length - 1]!;
		if (f[0] !== l[0] || f[1] !== l[1]) coords.push(f);
	}
	return { type: 'Polygon', coordinates: [coords] };
}

function ringToPixelPolygon(ring: [number, number][]): Polygon {
	const coords: [number, number][] = ring.map(([x, y]) => [x, y]);
	if (coords.length > 0) {
		const f = coords[0]!;
		const l = coords[coords.length - 1]!;
		if (f[0] !== l[0] || f[1] !== l[1]) coords.push(f);
	}
	return { type: 'Polygon', coordinates: [coords] };
}

function vectorizeInternal(
	labels: Uint16Array,
	width: number,
	height: number,
	crop: { x: number; y: number },
	regionByLabel: Map<number, PaletteRegion>,
	opts: {
		minRegionPixels: number;
		simplifyToleranceDeg: number;
		mergeAdjacent: boolean;
		simplifyPixelRadius?: number;
		spikeWidthPx?: number;
		keepHoles?: boolean;
	},
	toPolygon: (ring: [number, number][]) => Polygon | null,
	source: string
): Feature[] {
	const features: Feature[] = [];

	for (const [label, region] of regionByLabel) {
		const mask = new Uint8Array(width * height);
		for (let i = 0; i < labels.length; i++) {
			if (labels[i] === label) mask[i] = 1;
		}

		const outers = extractComponentRings(
			mask, width, height, opts.minRegionPixels, true,
			opts.simplifyPixelRadius ?? 0, opts.spikeWidthPx ?? 0
		);
		const holes = opts.keepHoles
			? findInteriorHoles(mask, width, height, Math.max(16, Math.floor(opts.minRegionPixels / 8)))
			: [];

		const polygons: Polygon[] = [];
		for (const ring of outers) {
			if (ring.length < 4) continue;
			const offsetOuter = ring.map(([x, y]) => [x + crop.x, y + crop.y] as [number, number]);
			let poly: Polygon | null;
			try {
				poly = toPolygon(offsetOuter);
			} catch {
				continue;
			}
			if (!poly) continue;
			if (opts.keepHoles && poly.type === 'Polygon') {
				const holeRings: [number, number][][] = [];
				for (const hole of holes) {
					const sample = hole[0]!;
					if (!pointInRing(sample, ring)) continue;
					const offsetHole = hole.map(([x, y]) => [x + crop.x, y + crop.y] as [number, number]);
					const holePoly = toPolygon(offsetHole);
					if (holePoly?.type === 'Polygon' && holePoly.coordinates[0]) {
						holeRings.push(holePoly.coordinates[0] as [number, number][]);
					}
				}
				if (holeRings.length > 0) {
					poly = { type: 'Polygon', coordinates: [poly.coordinates[0]!, ...holeRings] };
				}
			}

			if (source === 'mapimport-v2') {
				const repaired = repairPolygon(poly, {
					maxEdgeThresholdKm: 120,
					simplifyToleranceDeg: opts.simplifyToleranceDeg
				});
				if (repaired?.type === 'Polygon') polygons.push(repaired);
				else if (repaired?.type === 'MultiPolygon') {
					for (const c of repaired.coordinates) {
						polygons.push({ type: 'Polygon', coordinates: c });
					}
				}
			} else {
				polygons.push(poly);
			}
		}

		if (polygons.length === 0) continue;

		const emit = (geometry: Polygon | MultiPolygon) => {
			features.push({
				type: 'Feature',
				properties: {
					id: region.id,
					regionId: region.id,
					label: region.label ?? region.id,
					side: region.side,
					...(region.countryCode ? { countryCode: region.countryCode } : {}),
					source,
					fillColor: `#${region.rgb.map((v) => v.toString(16).padStart(2, '0')).join('')}`
				},
				geometry
			});
		};

		if (opts.mergeAdjacent && polygons.length > 1) {
			const merged = mergeGeometries(polygons);
			if (merged) emit(merged);
			continue;
		}

		for (const poly of polygons) {
			emit(poly);
		}
	}

	return features;
}

export function vectorizeLabels(
	labels: Uint16Array,
	width: number,
	height: number,
	crop: { x: number; y: number },
	transform: AffineTransform,
	projection: MapProjection,
	regionByLabel: Map<number, PaletteRegion>,
	opts: {
		minRegionPixels: number;
		simplifyToleranceDeg: number;
		mergeAdjacent: boolean;
		simplifyPixelRadius?: number;
		spikeWidthPx?: number;
		keepHoles?: boolean;
	}
): Feature[] {
	return vectorizeInternal(labels, width, height, crop, regionByLabel, opts, (ring) => {
		try {
			return ringToGeoPolygon(ring, transform, projection);
		} catch {
			return null;
		}
	}, 'mapimport-v2');
}

export function vectorizeLabelsPixel(
	labels: Uint16Array,
	width: number,
	height: number,
	crop: { x: number; y: number },
	regionByLabel: Map<number, PaletteRegion>,
	opts: {
		minRegionPixels: number;
		mergeAdjacent: boolean;
	}
): Feature[] {
	return vectorizeInternal(
		labels,
		width,
		height,
		crop,
		regionByLabel,
		{ ...opts, simplifyToleranceDeg: 0 },
		(ring) => ringToPixelPolygon(ring),
		'mapimport-v2-pixel'
	);
}
