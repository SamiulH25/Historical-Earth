import type { Feature, MultiPolygon, Polygon } from 'geojson';
import { simplifyPixelRing, stripPixelSpikes } from '../contour.js';
import { mergeGeometries } from '../../war/v2/overlap.js';
import type { PaletteRegion } from './types.js';
import { traceMaskComponents } from './crackTrace.js';

/** Projects crop-local pixel coordinates to lon/lat. */
export type Projector = (x: number, y: number) => [number, number];

export interface VectorizeOptions {
	minRegionPixels: number;
	mergeAdjacent: boolean;
	/** Douglas-Peucker tolerance in pixels (default 1.5). */
	simplifyPixelRadius?: number;
	spikeWidthPx?: number;
	keepHoles?: boolean;
	/** Minimum hole area in pixels when keepHoles is on (default max(16, minRegionPixels/8)). */
	minHolePixels?: number;
}

function closeRing(coords: [number, number][]): [number, number][] {
	if (coords.length === 0) return coords;
	const f = coords[0]!;
	const l = coords[coords.length - 1]!;
	if (f[0] !== l[0] || f[1] !== l[1]) coords.push(f);
	return coords;
}

function ringToGeoPolygon(ring: [number, number][], projector: Projector): Polygon {
	const coords = closeRing(ring.map(([x, y]) => projector(x, y)));
	return { type: 'Polygon', coordinates: [coords] };
}

function ringToPixelPolygon(ring: [number, number][]): Polygon {
	return { type: 'Polygon', coordinates: [closeRing(ring.map(([x, y]) => [x, y]))] };
}

/**
 * RFC 7946 winding: crack rings are interior-on-left in screen coords (+y down);
 * the y flip when projecting to lon/lat reverses orientation, so every ring is
 * reversed exactly once on the way out — exteriors CCW, holes CW.
 */
function orientForGeo(ring: [number, number][]): [number, number][] {
	return ring.slice().reverse();
}

function vectorizeInternal(
	labels: Uint16Array,
	width: number,
	height: number,
	crop: { x: number; y: number },
	regionByLabel: Map<number, PaletteRegion>,
	opts: VectorizeOptions,
	toPolygon: (ring: [number, number][]) => Polygon | null,
	source: string
): Feature[] {
	const features: Feature[] = [];
	const simplifyTolerance = opts.simplifyPixelRadius ?? 1.5;
	const minHolePixels = opts.keepHoles
		? Math.max(16, Math.floor(opts.minRegionPixels / 8))
		: Infinity;

	for (const [label, region] of regionByLabel) {
		const mask = new Uint8Array(width * height);
		let present = 0;
		for (let i = 0; i < labels.length; i++) {
			if (labels[i] === label) {
				mask[i] = 1;
				present++;
			}
		}
		if (present < opts.minRegionPixels) continue;

		const components = traceMaskComponents(mask, width, height, {
			minPixels: opts.minRegionPixels,
			minHolePixels
		});

		const polygons: Polygon[] = [];
		for (const component of components) {
			const outer = simplifyPixelRing(
				stripPixelSpikes(component.outer, opts.spikeWidthPx ?? 0),
				simplifyTolerance
			);
			if (outer.length < 4) continue;
			const offsetOuter = outer.map(
				([x, y]) => [x + crop.x, y + crop.y] as [number, number]
			);
			// No repairPolygon here: crack rings are lattice-simple by construction,
			// and turf unkink is quadratic — clipped fragments get repaired in the
			// assignment stage, where self-intersections can actually arise.
			let outerRing: [number, number][] | null = null;
			try {
				const outerPoly = toPolygon(offsetOuter);
				outerRing = outerPoly?.coordinates[0] ?? null;
			} catch {
				outerRing = null;
			}
			if (!outerRing || outerRing.length < 4) continue;

			const holeRings: [number, number][][] = [];
			for (const hole of component.holes) {
				const simplifiedHole = simplifyPixelRing(
					stripPixelSpikes(hole, opts.spikeWidthPx ?? 0),
					simplifyTolerance
				);
				if (simplifiedHole.length < 4) continue;
				const offsetHole = simplifiedHole.map(
					([x, y]) => [x + crop.x, y + crop.y] as [number, number]
				);
				try {
					const holePoly = toPolygon(offsetHole);
					const ring = holePoly?.coordinates[0];
					if (ring && ring.length >= 4) holeRings.push(ring);
				} catch {
					/* skip bad hole */
				}
			}
			polygons.push({ type: 'Polygon', coordinates: [outerRing, ...holeRings] });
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
		for (const poly of polygons) emit(poly);
	}

	return features;
}

/** Vectorize a label field into georeferenced features with topology-shared borders. */
export function vectorizeLabels(
	labels: Uint16Array,
	width: number,
	height: number,
	crop: { x: number; y: number },
	projector: Projector,
	regionByLabel: Map<number, PaletteRegion>,
	opts: VectorizeOptions
): Feature[] {
	return vectorizeInternal(
		labels,
		width,
		height,
		crop,
		regionByLabel,
		opts,
		(ring) => ringToGeoPolygon(orientForGeo(ring), projector),
		'mapimport-v2'
	);
}

/** Vectorize a label field into crop-pixel-space features (QA overlay). */
export function vectorizeLabelsPixel(
	labels: Uint16Array,
	width: number,
	height: number,
	crop: { x: number; y: number },
	regionByLabel: Map<number, PaletteRegion>,
	opts: VectorizeOptions
): Feature[] {
	return vectorizeInternal(
		labels,
		width,
		height,
		crop,
		regionByLabel,
		opts,
		(ring) => ringToPixelPolygon(orientForGeo(ring)),
		'mapimport-v2-pixel'
	);
}
