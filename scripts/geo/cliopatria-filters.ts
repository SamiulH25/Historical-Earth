import { bboxClip, area, bboxPolygon, booleanIntersects, type Feature } from '@turf/turf';
import type { Polygon, MultiPolygon } from 'geojson';
import { AMERICAS_BBOX } from './americas-bbox.js';
import {
	isAnachronisticPolity,
	shouldClipToAmericas,
	shouldExcludeCliopatriaByName
} from './era-rules/colonial.js';

/** Russian America (Alaska) — clip global Russian Empire to this extent. */
export const RUSSIAN_AMERICA_BBOX: [number, number, number, number] = [-180, 51, -129, 72];

type PolyFeature = Feature<Polygon | MultiPolygon>;

/** Non-colonial global overlays — exclude in all eras. */
const GLOBAL_OVERLAY_EXCLUSIONS = new Set([
	'French Empire',
	'Second French Empire',
	'Ottoman Empire',
	'Qing Empire',
	'Manchu Empire'
]);

/** Mother-country overlays replaced by Natural Earth Caribbean supplements (1900+). */
const MODERN_OVERLAY_EXCLUSIONS = new Set([
	'Denmark',
	'French Fifth Republic',
	'British Overseas Territories',
	'(Commonwealth of Nations)',
	'Netherlands Antilles'
]);

/** Cliopatria labels superseded by Natural Earth admin-0 for modern snapshots. */
const MODERN_NE_DUPLICATE_NAMES = new Set([
	'Commonwealth of The Bahamas',
	'Commonwealth of Dominica',
	'Saint Lucia',
	'Saint Vincent',
	'Saint Kitts',
	'Republic of Trinidad and Tobago'
]);

const MODERN_ERA_START = 1900;

/** Mexico regime labels — only one should display per year (first match wins). */
const MEXICO_REGIME_PRIORITY = [
	'Centralist Mexico',
	'Federated Republic of Mexico',
	'Republic of Mexico',
	'United Mexican States',
	'Mexico',
	'New Spain',
	'Viceroyalty of New Spain'
];

const MEXICO_WIKIDATA_IDS = new Set(['Q96', 'Q5062192', 'Q1109279']);

function isMexicoPolity(name: string, wikidataId?: string): boolean {
	if (wikidataId && MEXICO_WIKIDATA_IDS.has(wikidataId)) return true;
	const lower = name.toLowerCase();
	return lower.includes('mexico') || lower === 'new spain' || lower.includes('viceroyalty of new spain');
}

function shouldExcludeByName(name: string, year: number): boolean {
	if (shouldExcludeCliopatriaByName(name)) return true;
	if (GLOBAL_OVERLAY_EXCLUSIONS.has(name)) return true;

	// Post-independence Americas: drop continental Spanish/French empire clips.
	if (year >= 1821 && (name === 'Spanish Empire' || name === 'Kingdom of France')) {
		return true;
	}

	// British Colonial Empire clip overlaps NE British North America / Canada supplements.
	if (year > 1783 && year < 1867 && name === 'British Colonial Empire') {
		return true;
	}

	// British Colonial Empire clip overlaps independent nations; Canada uses NE from 1867+.
	if (year >= 1867 && name === 'British Colonial Empire') {
		return true;
	}

	return false;
}

function clipToBbox(feature: PolyFeature, bbox: [number, number, number, number]): PolyFeature | null {
	try {
		const box = bboxPolygon(bbox);
		if (!booleanIntersects(feature, box)) return null;
		const clipped = bboxClip(feature, bbox) as PolyFeature | null;
		if (!clipped?.geometry) return null;
		const a = area(clipped);
		if (!Number.isFinite(a) || a < 1e-8) return null;
		return clipped;
	} catch {
		return null;
	}
}

function clipToAmericas(feature: PolyFeature): PolyFeature | null {
	return clipToBbox(feature, AMERICAS_BBOX);
}

function clipRussianAmerica(feature: PolyFeature): PolyFeature | null {
	return clipToBbox(feature, RUSSIAN_AMERICA_BBOX);
}

function applyRegionalClip(name: string, feature: PolyFeature): PolyFeature | null {
	if (name === 'Russian Empire') {
		return clipRussianAmerica(feature);
	}
	if (shouldClipToAmericas(name)) {
		return clipToAmericas(feature);
	}
	// Trim European tails on regional polities (e.g. New France includes metropolitan France).
	return clipToAmericas(feature);
}

function excludeAnachronisticPolities(features: Feature[], year: number): Feature[] {
	return features.filter((f) => !isAnachronisticPolity(String(f.properties?.name ?? ''), year));
}

function readPolityLabel(feature: Feature): string {
	return String(feature.properties?.polity ?? feature.properties?.name ?? '');
}

function pickMexicoRegime(features: Feature[]): Feature[] {
	const mexico = features.filter((f) => {
		const props = f.properties ?? {};
		return isMexicoPolity(readPolityLabel(f), props.wikidataId as string | undefined);
	});

	if (mexico.length <= 1) return features;

	const rankedByArea = [...mexico].sort((a, b) => area(b) - area(a));
	const largest = rankedByArea[0];
	let keep = largest;

	for (const preferred of MEXICO_REGIME_PRIORITY) {
		const match = mexico.find((f) => readPolityLabel(f) === preferred);
		if (!match) continue;
		// Cliopatria often pairs a tiny regime label with a separate full-territory polygon.
		keep = area(match) < area(largest) * 0.2 ? largest : match;
		break;
	}

	const drop = new Set(mexico.filter((f) => f !== keep));
	return features.filter((f) => !drop.has(f));
}

/** Bear Flag Republic — brief June–July 1846; scenario layer absorbs it into Mexico. */
function excludeCaliforniaRepublic(features: Feature[]): Feature[] {
	return features.filter((f) => readPolityLabel(f) !== 'California Republic');
}

export { excludeCaliforniaRepublic };

function dedupeByCountryCode(features: Feature[]): Feature[] {
	const byCode = new Map<string, Feature>();
	const unkeyed: Feature[] = [];

	for (const feature of features) {
		const code =
			typeof feature.properties?.countryCode === 'string'
				? feature.properties.countryCode.toUpperCase()
				: undefined;
		if (!code) {
			unkeyed.push(feature);
			continue;
		}

		const existing = byCode.get(code);
		if (!existing) {
			byCode.set(code, feature);
			continue;
		}

		const existingPolity = String(existing.properties?.polity ?? existing.properties?.name ?? '');
		const polity = String(feature.properties?.polity ?? feature.properties?.name ?? '');
		const preferIncoming =
			polity.length < existingPolity.length ||
			(existingPolity.startsWith('(') && !polity.startsWith('('));
		if (preferIncoming) {
			byCode.set(code, feature);
		}
	}

	return [...byCode.values(), ...unkeyed];
}

function filterModernEra(features: Feature[], year: number): Feature[] {
	if (year < MODERN_ERA_START) return features;

	let result = features.filter((feature) => {
		const rawName = String(feature.properties?.polity ?? feature.properties?.name ?? '');
		if (MODERN_OVERLAY_EXCLUSIONS.has(rawName)) return false;
		if (MODERN_NE_DUPLICATE_NAMES.has(rawName)) return false;
		return true;
	});

	result = dedupeByCountryCode(result);
	return result;
}

/**
 * Filter and clip Cliopatria features for historically legible Americas snapshots.
 */
export function filterCliopatriaFeatures(features: Feature[], year: number): Feature[] {
	let result: Feature[] = [];

	for (const feature of features) {
		const name = String(feature.properties?.name ?? '');
		if (shouldExcludeByName(name, year)) continue;

		const poly = feature as PolyFeature;
		if (!poly.geometry) continue;

		const clipped = applyRegionalClip(name, poly);
		if (!clipped) continue;

		result.push({
			...feature,
			geometry: clipped.geometry,
			bbox: undefined
		});
	}

	result = excludeAnachronisticPolities(result, year);
	result = pickMexicoRegime(result);
	result = filterModernEra(result, year);

	return result;
}

/** Final pass on merged/scenario features — drop invalid empire overlays. */
export function filterDisplayedPolities(features: Feature[], year: number): Feature[] {
	return features.filter((f) => {
		const name = String(f.properties?.polity ?? f.properties?.name ?? '');
		return !shouldExcludeByName(name, year);
	});
}

/** Stable signature for deduplicating snapshot years with identical polity sets. */
export function politySetSignature(features: Feature[]): string {
	return features
		.map((f) => String(f.properties?.name ?? ''))
		.sort()
		.join('|');
}
