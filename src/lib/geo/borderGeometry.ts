import type { Feature, MultiPolygon, Polygon, Position } from 'geojson';
import { area } from '@turf/turf';

const MIN_RING_POINTS = 4;

function isFinitePosition(coord: Position): boolean {
	return (
		Array.isArray(coord) &&
		coord.length >= 2 &&
		Number.isFinite(coord[0]) &&
		Number.isFinite(coord[1])
	);
}

function isValidRing(ring: Position[] | undefined): ring is Position[] {
	return Boolean(ring && ring.length >= MIN_RING_POINTS && ring.every(isFinitePosition));
}

function sanitizePolygonCoordinates(coordinates: Position[][]): Position[][] {
	return coordinates.filter(isValidRing);
}

function sanitizeMultiPolygonCoordinates(coordinates: Position[][][]): Position[][][] {
	const polygons: Position[][][] = [];

	for (const polygon of coordinates) {
		if (!Array.isArray(polygon)) continue;
		const rings = sanitizePolygonCoordinates(polygon);
		if (rings.length > 0) polygons.push(rings);
	}

	return polygons;
}

export function sanitizeFeatureGeometry(feature: Feature): Feature | null {
	const geometry = feature.geometry;
	if (!geometry) return null;

	if (geometry.type === 'Polygon') {
		const coordinates = sanitizePolygonCoordinates(geometry.coordinates);
		if (coordinates.length === 0) return null;
		return {
			...feature,
			geometry: { type: 'Polygon', coordinates }
		};
	}

	if (geometry.type === 'MultiPolygon') {
		const coordinates = sanitizeMultiPolygonCoordinates(geometry.coordinates);
		if (coordinates.length === 0) return null;
		return {
			...feature,
			geometry: { type: 'MultiPolygon', coordinates }
		};
	}

	return feature;
}

export function sanitizeBorderFeatures(features: Feature[]): Feature[] {
	const sanitized: Feature[] = [];

	for (const feature of features) {
		const cleaned = sanitizeFeatureGeometry(feature);
		if (cleaned) sanitized.push(cleaned);
	}

	return sanitized;
}

/** Combine disjoint territories with the same country code and polity label. */
export function mergeTerritoriesByCountryCode(features: Feature[]): Feature[] {
	const byKey = new Map<string, Feature[]>();
	const unkeyed: Feature[] = [];

	for (const feature of features) {
		const key = borderFeatureIdentityKey(feature);
		if (!key) {
			unkeyed.push(feature);
			continue;
		}
		const group = byKey.get(key) ?? [];
		group.push(feature);
		byKey.set(key, group);
	}

	const merged: Feature[] = [];
	for (const group of byKey.values()) {
		if (group.length === 1) {
			merged.push(group[0]);
			continue;
		}

		const coordinates: Position[][][] = [];
		for (const feature of group) {
			const geometry = feature.geometry;
			if (!geometry) continue;
			if (geometry.type === 'Polygon') {
				coordinates.push(geometry.coordinates);
			} else if (geometry.type === 'MultiPolygon') {
				coordinates.push(...geometry.coordinates);
			}
		}

		if (coordinates.length === 0) continue;

		merged.push({
			...group[0],
			geometry:
				coordinates.length === 1
					? { type: 'Polygon', coordinates: coordinates[0] }
					: { type: 'MultiPolygon', coordinates }
		});
	}

	return [...merged, ...unkeyed];
}

const SOURCE_PRIORITY: Record<string, number> = {
	'natural-earth/ne_50m_admin_0_countries': 100,
	'historical-earth/civil-war-states': 95,
	'historical-earth/mexican-american-war-1846-1848': 95,
	'aourednik/historical-basemaps': 20,
	'seshat/cliopatria-v0.2.0': 15
};

function sourcePriority(source: unknown): number {
	if (typeof source !== 'string') return 0;
	if (SOURCE_PRIORITY[source] !== undefined) return SOURCE_PRIORITY[source];
	if (source.includes('natural-earth')) return 100;
	if (source.includes('historical-earth')) return 90;
	if (source.includes('historical-basemaps')) return 20;
	return 10;
}

function normalizePolityName(name: string): string {
	const normalized = name
		.trim()
		.toLowerCase()
		.replace(/\./g, '')
		.replace(/\s+/g, ' ');

	return POLITY_NAME_ALIASES[normalized] ?? normalized;
}

const POLITY_NAME_ALIASES: Record<string, string> = {
	'kingdom of scotland': 'scotland',
	'kingdom of england': 'england',
	'ayutthaya kingdom': 'ayutthaya',
	'sultanate of malacca': 'malacca',
	'republic of the seven zenden': 'swiss confederation',
	'ethiopian empire': 'ethiopia'
};

/** ISO codes that may show multiple non-overlapping contemporaneous polities. */
const CODES_WITH_DISTINCT_POLITIES = new Set(['CN', 'DE', 'GB', 'IN', 'IT']);

const NAME_TO_CODE: Record<string, string> = {
	colombia: 'CO',
	venezuela: 'VE',
	guyana: 'GY',
	haiti: 'HT',
	'dominican republic': 'DO',
	'dominican rep': 'DO',
	jamaica: 'JM',
	nicaragua: 'NI',
	'costa rica': 'CR',
	panama: 'PA',
	belize: 'BZ',
	guatemala: 'GT',
	honduras: 'HN',
	'el salvador': 'SV',
	trinidad: 'TT',
	'trinidad and tobago': 'TT',
	bahamas: 'BS',
	'antigua and barbuda': 'AG',
	dominica: 'DM',
	'saint lucia': 'LC',
	guadeloupe: 'GP',
	martinique: 'MQ',
	'puerto rico': 'PR',
	greenland: 'GL',
	cuba: 'CU',
	mexico: 'MX',
	canada: 'CA',
	'united states': 'US',
	'united states of america': 'US'
};

function borderFeatureIdentityKey(feature: Feature): string | null {
	const props = feature.properties ?? {};
	const countryCode =
		typeof props.countryCode === 'string' ? props.countryCode.toUpperCase() : undefined;
	const rawName = String(props.polity ?? props.name ?? '').trim();
	const polity = normalizePolityName(rawName);
	const code = countryCode ?? (polity ? NAME_TO_CODE[polity] : undefined);

	if (code && CODES_WITH_DISTINCT_POLITIES.has(code) && polity) {
		return `code:${code}:${polity}`;
	}
	if (code) return `code:${code}`;
	if (polity) return `name:${polity}`;

	return null;
}

function featureKey(feature: Feature): string | null {
	return borderFeatureIdentityKey(feature);
}

function featureArea(feature: Feature): number {
	try {
		return area(feature);
	} catch {
		return 0;
	}
}

function polityRank(name: string): number {
	const lower = name.toLowerCase();
	if (lower.includes('empire') || lower.includes('ottoman') || lower.includes('mughal')) return 3;
	if (lower.includes('kingdom') || lower.includes('tsardom') || lower.includes('confederation')) {
		return 2;
	}
	return 1;
}

function preferIncomingFeature(existing: Feature, incoming: Feature): boolean {
	const existingPriority = sourcePriority(existing.properties?.source);
	const incomingPriority = sourcePriority(incoming.properties?.source);
	if (incomingPriority !== existingPriority) {
		return incomingPriority > existingPriority;
	}

	const existingName = String(existing.properties?.polity ?? existing.properties?.name ?? '');
	const incomingName = String(incoming.properties?.polity ?? incoming.properties?.name ?? '');
	const existingRank = polityRank(existingName);
	const incomingRank = polityRank(incomingName);
	if (incomingRank !== existingRank) {
		return incomingRank > existingRank;
	}

	return featureArea(incoming) > featureArea(existing);
}

/** Prefer Natural Earth / scenario geometry over coarse historical-basemap duplicates. */
export function dedupeBorderFeatures(features: Feature[]): Feature[] {
	const byKey = new Map<string, Feature>();

	for (const feature of features) {
		const key = featureKey(feature);
		if (!key) continue;

		const existing = byKey.get(key);
		if (!existing) {
			byKey.set(key, feature);
			continue;
		}

		if (preferIncomingFeature(existing, feature)) {
			byKey.set(key, feature);
		}
	}

	const keyed = new Set(byKey.values());
	const unkeyed = features.filter((feature) => !featureKey(feature));
	return [...keyed, ...unkeyed];
}

/** Slivers from global empire layers that clip into Alaska but aren't Americas polities. */
const EXCLUDED_POLITY_CODES = new Set(['RU']);
const EXCLUDED_POLITY_NAMES = new Set(['russia']);

export function isExcludedAmericasPolity(feature: Feature): boolean {
	const props = feature.properties ?? {};
	const countryCode =
		typeof props.countryCode === 'string' ? props.countryCode.toUpperCase() : undefined;
	if (countryCode && EXCLUDED_POLITY_CODES.has(countryCode)) return true;

	const name = String(props.name ?? props.polity ?? '').trim().toLowerCase();
	return EXCLUDED_POLITY_NAMES.has(name);
}

export interface PrepareBorderFeaturesOptions {
	/** Strip Russia/Alaska slivers from historical-basemap empire layers (Americas bundle only). */
	excludeAmericasSlivers?: boolean;
}

export function prepareBorderFeatures(
	features: Feature[],
	options: PrepareBorderFeaturesOptions = {}
): Feature[] {
	const merged = mergeTerritoriesByCountryCode(sanitizeBorderFeatures(features));
	const sanitized = dedupeBorderFeatures(merged);
	if (!options.excludeAmericasSlivers) return sanitized;
	return sanitized.filter((feature) => !isExcludedAmericasPolity(feature));
}
