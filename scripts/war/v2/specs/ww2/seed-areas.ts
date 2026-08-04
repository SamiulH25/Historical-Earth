import type { Feature, Polygon, MultiPolygon } from 'geojson';
import { bbox, bboxPolygon, intersect, simplify } from '@turf/turf';
import type { LonLat } from '../../../../src/lib/war/model.js';
import { halfPlaneMask } from '../../../../geo/scenarios/polygon-split.js';
import { CURATED_WW2_FRONTS } from '../../../ww2-fronts.js';
import { loadBorderFeaturesForDate } from '../../land-mask.js';
import { mergeGeometries } from '../../overlap.js';
import type { ControlAreaAuthoring } from '../../adapters.js';
import { clipToTheater as clipToTheaterBbox } from '../../theater.js';
import { WW2_THEATER_BBOX } from './sides.js';

const AXIS_CODES = new Set([
	'DE',
	'VFR',
	'RSI',
	'HR',
	'SK',
	'CZ',
	'HU',
	'RO',
	'BG',
	'FI',
	'GOF',
	'GOP'
]);

const NEUTRAL_CODES = new Set(['ES', 'PT', 'CH', 'SE', 'GB', 'IE', 'IS']);

const LIBERATED_WESTERN_CODES = new Set(['FR', 'BE', 'NL', 'LU', 'DK', 'NO']);

function isPolygonFeature(feature: Feature): feature is Feature<Polygon | MultiPolygon> {
	const t = feature.geometry?.type;
	return t === 'Polygon' || t === 'MultiPolygon';
}

function inTheater(feature: Feature, theaterBbox: readonly [number, number, number, number]): boolean {
	const [w, s, e, n] = theaterBbox;
	const fb = bbox(feature);
	const cLon = (fb[0] + fb[2]) / 2;
	const cLat = (fb[1] + fb[3]) / 2;
	return cLon >= w && cLon <= e && cLat >= s && cLat <= n;
}

function classifyPolity(code: string, date: string): 'axis' | 'allies' | 'neutral' | null {
	const upper = code.toUpperCase();
	if (!upper) return null;
	if (NEUTRAL_CODES.has(upper)) return 'neutral';

	if (date >= '1944-08-01' && LIBERATED_WESTERN_CODES.has(upper)) return 'allies';
	if (date >= '1943-09-08' && upper === 'ITK') return 'allies';
	if (date >= '1943-09-08' && upper === 'RSI') return 'axis';

	if (AXIS_CODES.has(upper)) return 'axis';
	if (upper === 'RU' || upper === 'SOP') return 'allies';
	if (upper === 'IT' && date < '1943-09-08') return 'axis';
	if (upper === 'ITK') return 'allies';

	return 'neutral';
}

function simplifyGeometry(geometry: Polygon | MultiPolygon): Polygon | MultiPolygon {
	try {
		const simplified = simplify(
			{ type: 'Feature', properties: {}, geometry },
			{ tolerance: 0.02, highQuality: false }
		);
		if (simplified.geometry.type === 'Polygon' || simplified.geometry.type === 'MultiPolygon') {
			return simplified.geometry;
		}
	} catch {
		/* keep */
	}
	return geometry;
}

function activeFrontLines(date: string): Array<{ side: 'axis' | 'allies'; line: LonLat[] }> {
	return CURATED_WW2_FRONTS.filter((front) => {
		if (!front.validFrom || !front.validTo) return false;
		return date >= front.validFrom && date <= front.validTo;
	}).map((front) => ({
		side: (front.card.side as 'axis' | 'allies') ?? 'axis',
		line: (front.geometry?.type === 'LineString'
			? front.geometry.coordinates
			: []) as LonLat[]
	}));
}

function frontHolderMask(line: LonLat[], frontSide: 'axis' | 'allies', target: 'axis' | 'allies'): Polygon {
	const box = WW2_THEATER_BBOX;
	const turfBox: [number, number, number, number] = [box[0], box[1], box[2], box[3]];
	const west = halfPlaneMask(line, turfBox, 'west').geometry;
	const east = halfPlaneMask(line, turfBox, 'east').geometry;
	if (frontSide === target) return west;
	return east;
}

function safeIntersect(a: Polygon | MultiPolygon, b: Polygon | MultiPolygon): Polygon | MultiPolygon | null {
	try {
		const result = intersect({
			type: 'FeatureCollection',
			features: [
				{ type: 'Feature', properties: {}, geometry: a },
				{ type: 'Feature', properties: {}, geometry: b }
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

function isNorthAfricaFront(line: LonLat[]): boolean {
	return line.length > 0 && line.every(([lon, lat]) => lon >= -5 && lon <= 35 && lat >= 22 && lat <= 38);
}

function northAfricaLandMask(): Polygon {
	return bboxPolygon([-5, 22, 35, 38]).geometry;
}

function splitPolygonByFront(
	geometry: Polygon | MultiPolygon,
	line: LonLat[],
	frontSide: 'axis' | 'allies',
	holder: 'axis' | 'allies'
): Polygon | MultiPolygon | null {
	const mask = frontHolderMask(line, frontSide, holder);
	return safeIntersect(geometry, mask);
}

function frontLineBbox(line: LonLat[], margin = 3): [number, number, number, number] {
	let w = Infinity;
	let s = Infinity;
	let e = -Infinity;
	let n = -Infinity;
	for (const [lon, lat] of line) {
		w = Math.min(w, lon);
		s = Math.min(s, lat);
		e = Math.max(e, lon);
		n = Math.max(n, lat);
	}
	return [w - margin, s - margin, e + margin, n + margin];
}

function geometryIntersectsBbox(geometry: Polygon | MultiPolygon, box: [number, number, number, number]): boolean {
	const [w, s, e, n] = box;
	const fb = bbox({ type: 'Feature', properties: {}, geometry });
	const cLon = (fb[0] + fb[2]) / 2;
	const cLat = (fb[1] + fb[3]) / 2;
	return cLon >= w && cLon <= e && cLat >= s && cLat <= n;
}

function isEasternFront(line: LonLat[]): boolean {
	if (line.length === 0) return false;
	const avgLon = line.reduce((sum, [lon]) => sum + lon, 0) / line.length;
	return avgLon > 20;
}

function applyRegionalFrontSplit(
	sideGeometries: Map<string, (Polygon | MultiPolygon)[]>,
	line: LonLat[],
	frontSide: 'axis' | 'allies'
): void {
	const region = frontLineBbox(line);
	const holderSide = frontSide;
	const otherSide = frontSide === 'axis' ? 'allies' : 'axis';
	const holderParts = [...(sideGeometries.get(holderSide) ?? [])];
	const otherParts = [...(sideGeometries.get(otherSide) ?? [])];
	const keptHolder: (Polygon | MultiPolygon)[] = [];

	for (const part of holderParts) {
		if (!geometryIntersectsBbox(part, region)) {
			keptHolder.push(part);
			continue;
		}
		const holderSlice = splitPolygonByFront(part, line, frontSide, holderSide);
		const otherSlice = splitPolygonByFront(part, line, frontSide, otherSide);
		if (holderSlice) keptHolder.push(holderSlice);
		if (otherSlice) otherParts.push(otherSlice);
	}

	if (keptHolder.length > 0) sideGeometries.set(holderSide, keptHolder);
	sideGeometries.set(otherSide, otherParts);
}

function applyAllFrontSplits(
	collection: Feature[],
	sideGeometries: Map<string, (Polygon | MultiPolygon)[]>,
	date: string
): void {
	const fronts = activeFrontLines(date);
	for (const front of fronts) {
		if (isNorthAfricaFront(front.line)) continue;
		if (isEasternFront(front.line)) continue;
		applyRegionalFrontSplit(sideGeometries, front.line, front.side);
	}
	applyEasternFrontSplit(collection, sideGeometries, date);
	applyNorthAfricaFrontSplit(sideGeometries, date);
}

function applyEasternFrontSplit(
	collection: Feature[],
	sideGeometries: Map<string, (Polygon | MultiPolygon)[]>,
	date: string
): void {
	const easternFronts = activeFrontLines(date).filter((f) => !isNorthAfricaFront(f.line));
	if (easternFronts.length === 0) return;

	const sovietParts: (Polygon | MultiPolygon)[] = [];
	const otherAllies: (Polygon | MultiPolygon)[] = [];

	for (const feature of collection.features) {
		if (!isPolygonFeature(feature) || !inTheater(feature, WW2_THEATER_BBOX)) continue;
		const code = String(feature.properties?.countryCode ?? '').toUpperCase();
		if (code !== 'RU' && code !== 'SOP') continue;
		const side = classifyPolity(code, date);
		if (side !== 'allies') continue;
		sovietParts.push(simplifyGeometry(feature.geometry));
	}

	if (sovietParts.length === 0) return;
	const sovietMerged = mergeGeometries(sovietParts);
	if (!sovietMerged) return;

	for (const feature of collection.features) {
		if (!isPolygonFeature(feature) || !inTheater(feature, WW2_THEATER_BBOX)) continue;
		const code = String(feature.properties?.countryCode ?? '').toUpperCase();
		const side = classifyPolity(code, date);
		if (side !== 'allies' || code === 'RU' || code === 'SOP') continue;
		otherAllies.push(simplifyGeometry(feature.geometry));
	}

	const front = easternFronts.find((f) => f.line[0]![0] > 10) ?? easternFronts[0]!;
	const axisSlice = splitPolygonByFront(sovietMerged, front.line, front.side, 'axis');
	const alliesSlice = splitPolygonByFront(sovietMerged, front.line, front.side, 'allies');

	const axisParts = (sideGeometries.get('axis') ?? []).filter(Boolean);
	if (axisSlice) axisParts.push(axisSlice);
	sideGeometries.set('axis', axisParts);

	const alliesParts = [...otherAllies];
	if (alliesSlice) alliesParts.push(alliesSlice);
	sideGeometries.set('allies', alliesParts);
}

function applyNorthAfricaFrontSplit(
	sideGeometries: Map<string, (Polygon | MultiPolygon)[]>,
	date: string
): void {
	const naFronts = activeFrontLines(date).filter((f) => isNorthAfricaFront(f.line));
	if (naFronts.length === 0) return;

	const naLand = northAfricaLandMask();
	const front = naFronts[0]!;
	const axisSlice = splitPolygonByFront(naLand, front.line, front.side, 'axis');
	const alliesSlice = splitPolygonByFront(naLand, front.line, front.side, 'allies');

	const axisParts = sideGeometries.get('axis') ?? [];
	const alliesParts = sideGeometries.get('allies') ?? [];
	if (axisSlice) axisParts.push(safeIntersect(axisSlice, naLand) ?? axisSlice);
	if (alliesSlice) alliesParts.push(safeIntersect(alliesSlice, naLand) ?? alliesSlice);
	sideGeometries.set('axis', axisParts);
	sideGeometries.set('allies', alliesParts);
}

export function clipToTheater(geometry: Polygon | MultiPolygon): Polygon | MultiPolygon | null {
	return clipToTheaterBbox(geometry, [...WW2_THEATER_BBOX]);
}

export function buildWw2ControlAreas(date: string): ControlAreaAuthoring[] {
	const collection = loadBorderFeaturesForDate(date);
	const sideGeometries = new Map<string, (Polygon | MultiPolygon)[]>([
		['axis', []],
		['allies', []],
		['neutral', []]
	]);

	for (const feature of collection.features) {
		if (!isPolygonFeature(feature)) continue;
		if (!inTheater(feature, WW2_THEATER_BBOX)) continue;
		const code = String(feature.properties?.countryCode ?? '').toUpperCase();
		const side = classifyPolity(code, date);
		if (!side) continue;
		if (code === 'RU' || code === 'SOP') continue;
		sideGeometries.get(side)?.push(simplifyGeometry(feature.geometry));
	}

	applyAllFrontSplits(collection, sideGeometries, date);

	const areas: ControlAreaAuthoring[] = [];
	for (const [side, geometries] of sideGeometries) {
		if (side === 'neutral') continue;
		const merged = mergeGeometries(geometries);
		if (!merged) continue;
		areas.push({ side, geometry: clipToTheater(merged) });
	}
	return areas;
}
