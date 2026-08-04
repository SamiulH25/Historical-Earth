/**
 * WW2 occupied-Europe border scenario (1939–1945).
 *
 * Geometry conventions:
 * - Occupation splits use hand-authored polylines on 1938 basemap polygons (see polygon-split.ts).
 * - Poland partition follows the Molotov–Ribbentrop demarcation (simplified Narew–Vistula–San line).
 *   Warsaw and Danzig are in the German zone; SOP is eastern Poland only (not merged with USSR).
 * - France/Vichy split follows the approximate 1940 line of demarcation (Geneva → Tours → Hendaye).
 * - Benelux, Denmark, Norway, and northern/western France are merged into the German Reich (DE) polygon
 *   rather than separate "occupied X" polities — keeps the map readable at continental zoom.
 * - 1941 Balkans: Independent State of Croatia (west Yugoslavia) as HR; Serbia remainder + Greece
 *   merged into DE occupation zone.
 * - 1943 Italy: RSI north / Kingdom of Italy (ITK) south along ~Gustav Line.
 * - 1944-08-01: Western Europe liberated (France, Benelux, Scandinavia restored).
 * - 1945-05-08: no scenario overrides — CShapes post-war geometry (Poland at Curzon-shifted borders).
 */
import { booleanPointInPolygon, centroid, point, type Feature } from '@turf/turf';
import type { FeatureCollection } from 'geojson';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { flagIdForPolity } from '../../../src/lib/polity/flags.js';
import { EUROPE_BBOX } from '../europe-bbox.js';
import { getPolityMetadata } from '../government-types.js';
import { getLeaderForYear } from '../polity-leaders.js';
import {
	CROATIA_EAST_LINE,
	FRANCE_DEMARCATION_LINE,
	ITALY_ARMISTICE_LINE,
	POLAND_PARTITION_LINE,
	SLOVAKIA_WEST_LINE,
	clipWestOfLon,
	mergePolygons,
	splitByPolyline,
	type PolyFeature
} from './polygon-split.js';

export const WW2_SCENARIO_SOURCE = 'historical-earth/ww2-occupied-europe-1939-1945';

const __dirname = dirname(fileURLToPath(import.meta.url));
const BASEMAP_CACHE = join(__dirname, '..', 'cache', 'historical-basemaps');

/** Warsaw — must lie in German-occupied western Poland (Sep 1939). */
export const WARSAW_POINT: [number, number] = [21.0122, 52.2297];

const PICK_ID_PREFIX = 'polity:';

/** Scenario snapshot dates where European occupation geometry changes. */
export const WW2_SNAPSHOT_DATES: string[] = [
	'1939-09-01',
	'1940-06-22',
	'1941-06-22',
	'1941-07-01',
	'1942-06-01',
	'1943-09-08',
	'1944-08-01',
	'1945-05-08'
];

/** Country codes replaced by the scenario (European theater). */
const EUROPEAN_SCENARIO_CODES = new Set([
	'PL',
	'DE',
	'FR',
	'BE',
	'NL',
	'LU',
	'DK',
	'NO',
	'CZ',
	'SK',
	'CS',
	'AT',
	'HU',
	'YU',
	'HR',
	'GR',
	'RO',
	'BG',
	'AL',
	'IT',
	'EE',
	'LV',
	'LT',
	'FI',
	'GOF',
	'VFR',
	'GOP',
	'SOP',
	'RSI',
	'ITK'
]);

function loadBasemapYear(year: number): Feature[] {
	const path = join(BASEMAP_CACHE, `world_${year}.geojson`);
	const collection = JSON.parse(readFileSync(path, 'utf8')) as FeatureCollection;
	return collection.features.filter((f) => f.geometry);
}

function findBasemapFeature(features: Feature[], ...names: string[]): PolyFeature | null {
	const normalized = new Set(names.map((n) => n.toLowerCase()));
	for (const feature of features) {
		const name = String(feature.properties?.NAME ?? feature.properties?.name ?? '').toLowerCase();
		if (normalized.has(name)) {
			const type = feature.geometry?.type;
			if (type === 'Polygon' || type === 'MultiPolygon') return feature as PolyFeature;
		}
	}
	return null;
}

function asPolyFeature(feature: Feature | null | undefined): PolyFeature | null {
	if (!feature?.geometry) return null;
	const type = feature.geometry.type;
	if (type !== 'Polygon' && type !== 'MultiPolygon') return null;
	return feature as PolyFeature;
}

function labelInside(feature: PolyFeature, fallbackLon: number, fallbackLat: number): [number, number] {
	const c = centroid(feature);
	const [lon, lat] = c.geometry.coordinates as [number, number];
	if (booleanPointInPolygon(point([lon, lat]), feature)) return [lon, lat];
	return [fallbackLon, fallbackLat];
}

function annotatePolity(
	feature: PolyFeature,
	{
		name,
		polity,
		countryCode,
		year,
		labelLon,
		labelLat,
		occupationAnnotations
	}: {
		name: string;
		polity: string;
		countryCode: string;
		year: number;
		labelLon: number;
		labelLat: number;
		occupationAnnotations?: Array<{
			name: string;
			lon: number;
			lat: number;
			flagId?: string;
			countryCode?: string;
			subtext?: string;
		}>;
	}
): Feature {
	const metadata = getPolityMetadata(countryCode, year);
	const leader = getLeaderForYear(countryCode, year);
	const pickId = `${PICK_ID_PREFIX}${countryCode}`;
	const [lon, lat] = labelInside(feature, labelLon, labelLat);

	return {
		type: 'Feature',
		id: countryCode,
		geometry: feature.geometry,
		properties: {
			name,
			polity,
			countryCode,
			curated: true,
			governmentType: metadata.governmentType,
			polityType: metadata.polityType,
			historicalEarthId: pickId,
			flagId: flagIdForPolity({ countryCode, name: polity, year }),
			snapshotYear: year,
			leaderName: leader?.leaderName,
			leaderTitle: leader?.leaderTitle,
			labelCentroidLon: lon,
			labelCentroidLat: lat,
			source: WW2_SCENARIO_SOURCE,
			...(occupationAnnotations?.length ? { occupationAnnotations } : {})
		}
	};
}

function keepNeutralEurope(basemap1938: Feature[]): Feature[] {
	const neutralNames = [
		'Spain',
		'Portugal',
		'Switzerland',
		'Sweden',
		'United Kingdom',
		'Ireland',
		'Iceland'
	];
	const year = 1940;
	const features: Feature[] = [];
	for (const name of neutralNames) {
		const poly = findBasemapFeature(basemap1938, name);
		if (!poly) continue;
		const [lon, lat] = labelInside(poly, 0, 55);
		const code =
			name === 'Spain'
				? 'ES'
				: name === 'Portugal'
					? 'PT'
					: name === 'Switzerland'
						? 'CH'
						: name === 'Sweden'
							? 'SE'
							: name === 'United Kingdom'
								? 'GB'
								: name === 'Ireland'
									? 'IE'
									: 'IS';
		features.push(
			annotatePolity(poly, {
				name,
				polity: name,
				countryCode: code,
				year,
				labelLon: lon,
				labelLat: lat
			})
		);
	}
	return features;
}

function splitPoland(poland: PolyFeature): { west: PolyFeature | null; east: PolyFeature | null } {
	const west = splitByPolyline(poland, POLAND_PARTITION_LINE, 'west');
	const east = splitByPolyline(poland, POLAND_PARTITION_LINE, 'east');
	return { west, east };
}

function splitCzechoslovakia(czech: PolyFeature): {
	protectorate: PolyFeature | null;
	slovakia: PolyFeature | null;
} {
	const slovakia = splitByPolyline(czech, SLOVAKIA_WEST_LINE, 'east');
	const protectorate = splitByPolyline(czech, SLOVAKIA_WEST_LINE, 'west');
	return { protectorate, slovakia };
}

function buildPolandPartition(basemap1938: Feature[], year: number): Feature[] {
	const poland = findBasemapFeature(basemap1938, 'Poland');
	const germany = findBasemapFeature(basemap1938, 'Germany');
	const czech = findBasemapFeature(basemap1938, 'Czechoslovakia');
	if (!poland || !germany) return [];

	const { west: polandWest, east: polandEast } = splitPoland(poland);
	const germanOccupied = mergePolygons([germany, polandWest].filter(Boolean) as PolyFeature[]);
	const features: Feature[] = [];

	if (germanOccupied) {
		features.push(
			annotatePolity(germanOccupied, {
				name: 'German Reich',
				polity: 'German Reich',
				countryCode: 'DE',
				year,
				labelLon: 10.5,
				labelLat: 51.0,
				occupationAnnotations: [
					{
						name: 'Occupied Poland (General Government)',
						lon: 21.0,
						lat: 51.5,
						flagId: 'pl',
						countryCode: 'GOP',
						subtext: 'German occupation'
					}
				]
			})
		);
	}
	if (polandEast) {
		features.push(
			annotatePolity(polandEast, {
				name: 'Soviet-occupied Poland',
				polity: 'Soviet-occupied Poland',
				countryCode: 'SOP',
				year,
				labelLon: 23.5,
				labelLat: 52.0
			})
		);
	}
	if (czech) {
		const { protectorate, slovakia } = splitCzechoslovakia(czech);
		if (slovakia) {
			features.push(
				annotatePolity(slovakia, {
					name: 'Slovakia',
					polity: 'Slovak Republic',
					countryCode: 'SK',
					year,
					labelLon: 19.5,
					labelLat: 48.7
				})
			);
		}
		if (protectorate) {
			features.push(
				annotatePolity(protectorate, {
					name: 'Bohemia and Moravia',
					polity: 'Protectorate of Bohemia and Moravia',
					countryCode: 'CZ',
					year,
					labelLon: 15.0,
					labelLat: 49.8
				})
			);
		}
	}
	return features;
}

function buildFallOfFrance(basemap1938: Feature[], year: number): Feature[] {
	const features = buildPolandPartition(basemap1938, year);
	const france = findBasemapFeature(basemap1938, 'France');
	const belgium = findBasemapFeature(basemap1938, 'Belgium');
	const netherlands = findBasemapFeature(basemap1938, 'Netherlands');
	const lux = findBasemapFeature(basemap1938, 'Luxembourg');
	const denmark = findBasemapFeature(basemap1938, 'Denmark');
	const norway = findBasemapFeature(basemap1938, 'Norway');
	const germany = findBasemapFeature(basemap1938, 'Germany');

	if (!france || !germany) return features;

	const occupiedFrance = splitByPolyline(france, FRANCE_DEMARCATION_LINE, 'north');
	const vichyFrance = splitByPolyline(france, FRANCE_DEMARCATION_LINE, 'south');
	const occupiedParts = [belgium, netherlands, lux, denmark, norway, occupiedFrance, germany].filter(
		Boolean
	) as PolyFeature[];

	const deFromPartition = features.find((f) => f.properties?.countryCode === 'DE');
	const partitionWest = deFromPartition ? asPolyFeature(deFromPartition) : null;
	const occupiedLowCountries = mergePolygons(
		partitionWest ? [partitionWest, ...occupiedParts.filter((p) => p !== germany)] : occupiedParts
	) ?? partitionWest;

	const withoutDe = features.filter((f) => f.properties?.countryCode !== 'DE');
	if (occupiedLowCountries) {
		withoutDe.push(
			annotatePolity(occupiedLowCountries, {
				name: 'German Reich',
				polity: 'German Reich',
				countryCode: 'DE',
				year,
				labelLon: 10.5,
				labelLat: 51.0,
				occupationAnnotations: [
					{
						name: 'Occupied Poland (General Government)',
						lon: 21.0,
						lat: 51.5,
						flagId: 'pl',
						countryCode: 'GOP',
						subtext: 'German occupation'
					},
					{
						name: 'Occupied Western Europe',
						lon: 4.5,
						lat: 50.5,
						flagId: 'de-ww2',
						countryCode: 'DE',
						subtext: 'German occupation'
					}
				]
			})
		);
	}
	if (vichyFrance) {
		withoutDe.push(
			annotatePolity(vichyFrance, {
				name: 'Vichy France',
				polity: 'Vichy France',
				countryCode: 'VFR',
				year,
				labelLon: 44.5,
				labelLat: 46.2
			})
		);
	}
	return withoutDe;
}

function buildAxisHighTide(basemap1938: Feature[], year: number): Feature[] {
	const features = buildFallOfFrance(basemap1938, year);
	const yugoslavia = findBasemapFeature(basemap1938, 'Yugoslavia');
	const greece = findBasemapFeature(basemap1938, 'Greece');
	const romania = findBasemapFeature(basemap1938, 'Romania');
	const hungary = findBasemapFeature(basemap1938, 'Hungary');
	const bulgaria = findBasemapFeature(basemap1938, 'Bulgaria');
	const finland = findBasemapFeature(basemap1938, 'Finland');

	const deFeature = features.find((f) => f.properties?.countryCode === 'DE');
	const dePoly = deFeature ? asPolyFeature(deFeature) : null;

	const croatia = yugoslavia ? splitByPolyline(yugoslavia, CROATIA_EAST_LINE, 'west') : null;
	const serbiaRemainder = yugoslavia ? splitByPolyline(yugoslavia, CROATIA_EAST_LINE, 'east') : null;

	const easternParts = [dePoly, serbiaRemainder, greece].filter(Boolean) as PolyFeature[];
	const easternOccupation = mergePolygons(easternParts) ?? dePoly;

	const withoutDe = features.filter((f) => f.properties?.countryCode !== 'DE');
	if (easternOccupation) {
		withoutDe.push(
			annotatePolity(easternOccupation, {
				name: 'German Reich',
				polity: 'German Reich',
				countryCode: 'DE',
				year,
				labelLon: 10.5,
				labelLat: 51.0,
				occupationAnnotations: [
					{
						name: 'Occupied Poland (General Government)',
						lon: 21.0,
						lat: 51.5,
						flagId: 'pl',
						countryCode: 'GOP',
						subtext: 'German occupation'
					},
					{
						name: 'Occupied Western Europe',
						lon: 4.5,
						lat: 50.5,
						flagId: 'de-ww2',
						countryCode: 'DE',
						subtext: 'German occupation'
					},
					{
						name: 'Occupied Balkans',
						lon: 22.0,
						lat: 44.5,
						flagId: 'de-ww2',
						countryCode: 'DE',
						subtext: 'German occupation'
					}
				]
			})
		);
	}
	if (croatia) {
		withoutDe.push(
			annotatePolity(croatia, {
				name: 'Independent State of Croatia',
				polity: 'Independent State of Croatia',
				countryCode: 'HR',
				year,
				labelLon: 17.0,
				labelLat: 45.5
			})
		);
	}
	for (const [poly, name, code, lon, lat] of [
		[romania, 'Romania', 'RO', 25.0, 45.5],
		[hungary, 'Hungary', 'HU', 19.5, 47.0],
		[bulgaria, 'Bulgaria', 'BG', 25.0, 43.0],
		[finland, 'Finland', 'FI', 26.0, 64.0]
	] as const) {
		if (!poly) continue;
		withoutDe.push(
			annotatePolity(poly, {
				name,
				polity: name,
				countryCode: code,
				year,
				labelLon: lon,
				labelLat: lat
			})
		);
	}
	return withoutDe;
}

function buildItalianArmistice(basemap1938: Feature[], year: number): Feature[] {
	const features = buildAxisHighTide(basemap1938, year);
	const italy = findBasemapFeature(basemap1938, 'Italy');
	if (!italy) return features;

	const rsi = splitByPolyline(italy, ITALY_ARMISTICE_LINE, 'north');
	const kingdom = splitByPolyline(italy, ITALY_ARMISTICE_LINE, 'south');
	const withoutIt = features.filter((f) => f.properties?.countryCode !== 'IT');

	if (rsi) {
		withoutIt.push(
			annotatePolity(rsi, {
				name: 'Italian Social Republic',
				polity: 'Italian Social Republic',
				countryCode: 'RSI',
				year,
				labelLon: 11.5,
				labelLat: 43.5
			})
		);
	}
	if (kingdom) {
		withoutIt.push(
			annotatePolity(kingdom, {
				name: 'Kingdom of Italy',
				polity: 'Kingdom of Italy',
				countryCode: 'ITK',
				year,
				labelLon: 12.5,
				labelLat: 40.5
			})
		);
	}
	return withoutIt;
}

function buildLiberation(basemap1938: Feature[], year: number): Feature[] {
	const features = buildItalianArmistice(basemap1938, year);
	const france = findBasemapFeature(basemap1938, 'France');
	const belgium = findBasemapFeature(basemap1938, 'Belgium');
	const netherlands = findBasemapFeature(basemap1938, 'Netherlands');
	const lux = findBasemapFeature(basemap1938, 'Luxembourg');
	const denmark = findBasemapFeature(basemap1938, 'Denmark');
	const norway = findBasemapFeature(basemap1938, 'Norway');

	const withoutOccupied = features.filter(
		(f) =>
			!['VFR', 'GOF', 'FR', 'BE', 'NL', 'LU', 'DK', 'NO'].includes(
				String(f.properties?.countryCode)
			)
	);

	for (const [poly, name, code, lon, lat] of [
		[france, 'France', 'FR', 2.5, 47.0],
		[belgium, 'Belgium', 'BE', 4.5, 50.5],
		[netherlands, 'Netherlands', 'NL', 5.5, 52.5],
		[lux, 'Luxembourg', 'LU', 6.1, 49.8],
		[denmark, 'Denmark', 'DK', 9.5, 56.0],
		[norway, 'Norway', 'NO', 10.0, 62.0]
	] as const) {
		if (!poly) continue;
		withoutOccupied.push(
			annotatePolity(poly, {
				name,
				polity: name,
				countryCode: code,
				year,
				labelLon: lon,
				labelLat: lat
			})
		);
	}
	return withoutOccupied;
}

function buildScenarioFeatures(date: string): Feature[] {
	const year = Number.parseInt(date.slice(0, 4), 10);
	const basemap1938 = loadBasemapYear(1938);
	const neutrals = keepNeutralEurope(basemap1938);

	if (date >= '1945-05-08') {
		return [];
	}

	let theater: Feature[];
	if (date < '1940-06-22') {
		theater = buildPolandPartition(basemap1938, year);
	} else if (date < '1941-06-22') {
		theater = buildFallOfFrance(basemap1938, year);
	} else if (date < '1943-09-08') {
		theater = buildAxisHighTide(basemap1938, year);
	} else if (date < '1944-08-01') {
		theater = buildItalianArmistice(basemap1938, year);
	} else {
		theater = buildLiberation(basemap1938, year);
	}

	return [...theater, ...neutrals];
}

/**
 * European scenario polities for mapimport clipping — includes basemap fills for codes
 * missing from hand-authored theater geometry (Italy, USSR, Turkey).
 */
export function buildEuropeanScenarioPolities(date: string): Feature[] {
	const features = buildScenarioFeatures(date);
	const codes = new Set(
		features.map((f) => String(f.properties?.countryCode ?? '').toUpperCase()).filter(Boolean)
	);
	const year = Number.parseInt(date.slice(0, 4), 10);
	const basemap1938 = loadBasemapYear(1938);

	if (!codes.has('IT')) {
		const italy = findBasemapFeature(basemap1938, 'Italy');
		if (italy) {
			features.push(
				annotatePolity(italy, {
					name: 'Italy',
					polity: 'Italy',
					countryCode: 'IT',
					year,
					labelLon: 12.5,
					labelLat: 42.5
				})
			);
		}
	}

	if (!codes.has('RU')) {
		const russia = findBasemapFeature(basemap1938, 'USSR', 'Russia', 'Soviet Union');
		if (russia) {
			features.push(
				annotatePolity(russia, {
					name: 'Soviet Union',
					polity: 'Soviet Union',
					countryCode: 'RU',
					year,
					labelLon: 55.0,
					labelLat: 55.0
				})
			);
		}
	}

	if (!codes.has('TR')) {
		const turkey = findBasemapFeature(basemap1938, 'Turkey');
		if (turkey) {
			features.push(
				annotatePolity(turkey, {
					name: 'Turkey',
					polity: 'Turkey',
					countryCode: 'TR',
					year,
					labelLon: 35.0,
					labelLat: 39.0
				})
			);
		}
	}

	return features;
}

/** Whether the WW2 occupation scenario applies on the given ISO date. */
export function isWw2Date(date: string): boolean {
	return date >= '1939-09-01' && date < '1945-05-08';
}

export function isEuropeanScenarioCode(code: string): boolean {
	return EUROPEAN_SCENARIO_CODES.has(code.toUpperCase());
}

/**
 * Build WW2 occupation-era European polities from historical-basemap geometry.
 * Non-European features from the base snapshot are preserved by the caller.
 */
export async function buildWw2BorderGeoJSON(
	date: string,
	baseFeatures: Feature[]
): Promise<FeatureCollection> {
	if (!isWw2Date(date)) {
		return { type: 'FeatureCollection', features: [] };
	}

	let scenarioFeatures: Feature[];
	if (date === '1942-06-01') {
		const { buildMapimportWw2BorderFeatures } = await import('../../mapimport/build-ww2-snapshot.js');
		scenarioFeatures = buildMapimportWw2BorderFeatures(date);
	} else {
		scenarioFeatures = buildScenarioFeatures(date);
	}
	const overrideCodes = new Set(
		scenarioFeatures
			.map((f) => String(f.properties?.countryCode ?? '').toUpperCase())
			.filter(Boolean)
	);

	const preserved = baseFeatures.filter((f) => {
		const code = String(f.properties?.countryCode ?? '').toUpperCase();
		if (overrideCodes.has(code)) return false;
		if (EUROPEAN_SCENARIO_CODES.has(code)) return false;
		if (!code && f.geometry) {
			try {
				const c = centroid(f as PolyFeature);
				const [lon, lat] = c.geometry.coordinates;
				const [w, s, e, n] = EUROPE_BBOX;
				if (lon >= w && lon <= e && lat >= s && lat <= n) return false;
			} catch {
				/* keep */
			}
		}
		return true;
	});

	const merged = dedupeScenarioBorderFeatures([...preserved, ...scenarioFeatures]);

	console.log(
		`WW2 borders (${date}): ${scenarioFeatures.length} scenario polities + ${preserved.length} preserved`
	);

	return { type: 'FeatureCollection', features: merged };
}

function isScenarioOverrideFeature(feature: Feature): boolean {
	const source = String(feature.properties?.source ?? '');
	return source === WW2_SCENARIO_SOURCE || source.startsWith('mapimport:');
}

/** Prefer hand-authored / mapimport scenario polities over base-era duplicates. */
function dedupeScenarioBorderFeatures(features: Feature[]): Feature[] {
	const byCode = new Map<string, Feature>();
	const unkeyed: Feature[] = [];

	for (const feature of features) {
		const code = String(feature.properties?.countryCode ?? '').toUpperCase();
		if (!code) {
			unkeyed.push(feature);
			continue;
		}

		const existing = byCode.get(code);
		if (!existing || (isScenarioOverrideFeature(feature) && !isScenarioOverrideFeature(existing))) {
			byCode.set(code, feature);
		}
	}

	return [...byCode.values(), ...unkeyed];
}
