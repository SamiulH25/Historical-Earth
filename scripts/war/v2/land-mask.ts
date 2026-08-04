import { readFileSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Feature, FeatureCollection, Polygon, MultiPolygon } from 'geojson';
import { bbox, bboxPolygon, booleanWithin, intersect } from '@turf/turf';
import type { TheaterBBox } from '../../../src/lib/war/model.js';
import { mergeGeometries } from './overlap.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, '..', '..', '..');
const BORDERS_DIR = join(ROOT, 'static', 'data', 'borders');

function readBorderSnapshot(date: string): FeatureCollection {
	const path = join(BORDERS_DIR, `${date}.json`);
	const raw = JSON.parse(readFileSync(path, 'utf8')) as { geojson: FeatureCollection };
	return raw.geojson;
}

export function nearestBorderSnapshotDate(targetDate: string): string {
	const files = readdirSync(BORDERS_DIR)
		.filter((f) => f.endsWith('.json'))
		.map((f) => f.replace('.json', ''))
		.sort();
	let best = files[0]!;
	let bestDelta = Number.POSITIVE_INFINITY;
	for (const date of files) {
		const delta = Math.abs(Date.parse(date) - Date.parse(targetDate));
		if (delta < bestDelta) {
			bestDelta = delta;
			best = date;
		}
	}
	return best;
}

function isLandFeature(feature: Feature): feature is Feature<Polygon | MultiPolygon> {
	const type = feature.geometry?.type;
	return type === 'Polygon' || type === 'MultiPolygon';
}

export function buildTheaterLandMask(theaterBbox: TheaterBBox, date: string): Polygon | MultiPolygon {
	const snapshotDate = nearestBorderSnapshotDate(date);
	const collection = readBorderSnapshot(snapshotDate);
	const [w, s, e, n] = theaterBbox;
	const box = bboxPolygon([w, s, e, n]);
	const landParts: (Polygon | MultiPolygon)[] = [];

	for (const feature of collection.features) {
		if (!isLandFeature(feature)) continue;
		try {
			const fb = bbox(feature);
			if (fb[2] < w || fb[0] > e || fb[3] < s || fb[1] > n) continue;
			if (booleanWithin(feature, box)) {
				landParts.push(feature.geometry);
				continue;
			}
			const cLon = (fb[0] + fb[2]) / 2;
			const cLat = (fb[1] + fb[3]) / 2;
			if (cLon >= w && cLon <= e && cLat >= s && cLat <= n) {
				landParts.push(feature.geometry);
			}
		} catch {
			/* skip invalid */
		}
	}

	const merged = mergeGeometries(landParts);
	if (merged) return merged;
	return bboxPolygon(theaterBbox).geometry;
}

export function clipToMask(
	geometry: Polygon | MultiPolygon,
	mask: Polygon | MultiPolygon
): Polygon | MultiPolygon | null {
	try {
		const result = intersect({
			type: 'FeatureCollection',
			features: [
				{ type: 'Feature', properties: {}, geometry },
				{ type: 'Feature', properties: {}, geometry: mask }
			]
		});
		if (!result?.geometry) return null;
		if (result.geometry.type === 'Polygon' || result.geometry.type === 'MultiPolygon') {
			return result.geometry;
		}
	} catch {
		return null;
	}
	return null;
}

export function unionLandFeaturesInBbox(
	collection: FeatureCollection,
	theaterBbox: TheaterBBox
): Polygon | MultiPolygon {
	const [w, s, e, n] = theaterBbox;
	const parts: (Polygon | MultiPolygon)[] = [];
	for (const feature of collection.features) {
		if (!isLandFeature(feature)) continue;
		const fb = bbox(feature);
		const cLon = (fb[0] + fb[2]) / 2;
		const cLat = (fb[1] + fb[3]) / 2;
		if (cLon >= w && cLon <= e && cLat >= s && cLat <= n) {
			parts.push(feature.geometry);
		}
	}
	return mergeGeometries(parts) ?? bboxPolygon(theaterBbox).geometry;
}

export function loadBorderFeaturesForDate(date: string): FeatureCollection {
	const snapshotDate = nearestBorderSnapshotDate(date);
	return readBorderSnapshot(snapshotDate);
}
