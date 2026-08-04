import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { area, featureCollection, intersect } from '@turf/turf';
import type { Feature, FeatureCollection, MultiPolygon, Polygon } from 'geojson';
import { buildEuropeanScenarioPolities } from '../geo/scenarios/ww2.js';
import { isEmptyGeometry, mergeGeometries } from '../war/v2/overlap.js';
import { parseCliArgs } from './cli.js';
import { maxGeometryEdgeKm, repairPolygon, sanitizeGeometry } from './geometry-repair.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const FIXTURE_DIR = join(__dirname, 'fixtures', 'ww2-europe-1942-colored');
const DEFAULT_BORDERS_GEOJSON = join(FIXTURE_DIR, 'borders.geojson');
const MAPIMPORT_SOURCE = 'mapimport:ww2-europe-1942-colored';

/** European polities expected in the 1942-06-01 snapshot. */
export const WW2_1942_REQUIRED_CODES = [
	'DE',
	'VFR',
	'GB',
	'ES',
	'PT',
	'CH',
	'IT',
	'FI',
	'RO',
	'HU',
	'BG',
	'HR',
	'SK',
	'CZ',
	'RU',
	'SOP',
	'TR'
] as const;

const RU_MIN_AREA_KM2 = 2_000_000;
const RU_MAX_EDGE_KM = 400;

function isPolyGeometry(geometry: unknown): geometry is Polygon | MultiPolygon {
	if (!geometry || typeof geometry !== 'object') return false;
	const type = (geometry as { type?: string }).type;
	return type === 'Polygon' || type === 'MultiPolygon';
}

function toPolygons(geometry: Polygon | MultiPolygon): Polygon[] {
	if (geometry.type === 'Polygon') return [geometry];
	return geometry.coordinates.map((coordinates) => ({ type: 'Polygon', coordinates }));
}

function safeIntersectPair(
	a: Polygon | MultiPolygon,
	b: Polygon | MultiPolygon
): Polygon | MultiPolygon | null {
	const parts: (Polygon | MultiPolygon)[] = [];
	for (const pa of toPolygons(a)) {
		for (const pb of toPolygons(b)) {
			try {
				const result = intersect(
					featureCollection([
						{ type: 'Feature', properties: {}, geometry: pa },
						{ type: 'Feature', properties: {}, geometry: pb }
					])
				);
				if (result?.geometry && isPolyGeometry(result.geometry) && !isEmptyGeometry(result.geometry)) {
					parts.push(result.geometry);
				}
			} catch {
				/* skip bad pair */
			}
		}
	}
	return mergeGeometries(parts);
}

function loadRepairedRegionGeometries(bordersPath: string): Map<string, Polygon | MultiPolygon> {
	const collection = JSON.parse(readFileSync(bordersPath, 'utf8')) as FeatureCollection;
	const map = new Map<string, Polygon | MultiPolygon>();
	for (const feature of collection.features) {
		const id = String(feature.properties?.regionId ?? feature.properties?.id ?? '');
		if (!id || !isPolyGeometry(feature.geometry)) continue;
		const repaired = repairPolygon(feature.geometry);
		if (repaired) map.set(id, repaired);
	}
	return map;
}

function isValidRuOverride(geometry: Polygon | MultiPolygon): boolean {
	const areaKm2 = area({ type: 'Feature', properties: {}, geometry }) / 1e6;
	const maxEdge = maxGeometryEdgeKm(geometry);
	return areaKm2 > RU_MIN_AREA_KM2 && maxEdge < RU_MAX_EDGE_KM;
}

/**
 * Build WW2 European border features using scenario geometry as the base,
 * with selective mapimport overrides for USSR and SOP clipping only.
 */
export function buildMapimportWw2BorderFeatures(
	date: string,
	bordersPath = DEFAULT_BORDERS_GEOJSON
): Feature[] {
	const regionMap = loadRepairedRegionGeometries(bordersPath);
	const ussrRegion = regionMap.get('ussr') ?? null;
	const polities = buildEuropeanScenarioPolities(date);
	const results: Feature[] = [];

	for (const polity of polities) {
		const code = String(polity.properties?.countryCode ?? '').toUpperCase();
		if (!code || !isPolyGeometry(polity.geometry)) continue;

		let geometry: Polygon | MultiPolygon = polity.geometry;

		if (code === 'RU' && ussrRegion && isValidRuOverride(ussrRegion)) {
			geometry = ussrRegion;
		} else if (code === 'SOP' && ussrRegion) {
			const clipped = safeIntersectPair(polity.geometry, ussrRegion);
			if (clipped) geometry = clipped;
		}

		geometry = sanitizeGeometry(geometry, 500);

		results.push({
			...polity,
			geometry,
			properties: {
				...polity.properties,
				source: MAPIMPORT_SOURCE
			}
		});
	}

	return results;
}

export function buildMapimportWw2BorderSnapshot(
	date: string,
	bordersPath = DEFAULT_BORDERS_GEOJSON
): { date: string; geojson: FeatureCollection; source: string } {
	const features = buildMapimportWw2BorderFeatures(date, bordersPath);
	return {
		date,
		geojson: { type: 'FeatureCollection', features },
		source: MAPIMPORT_SOURCE
	};
}

function main(): void {
	const args = parseCliArgs(process.argv.slice(2));
	const date = typeof args.date === 'string' ? args.date : '1942-06-01';
	const bordersPath =
		typeof args.borders === 'string' ? resolve(args.borders) : DEFAULT_BORDERS_GEOJSON;
	const snapshot = buildMapimportWw2BorderSnapshot(date, bordersPath);
	const json = `${JSON.stringify(snapshot)}\n`;

	if (typeof args.out === 'string') {
		writeFileSync(resolve(args.out), json, 'utf8');
		console.log(
			`WW2 mapimport snapshot ${date}: ${snapshot.geojson.features.length} features → ${args.out}`
		);
	} else {
		process.stdout.write(json);
	}
}

if (process.argv[1] && resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url))) {
	main();
}
