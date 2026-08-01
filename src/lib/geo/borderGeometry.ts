import type { Feature, MultiPolygon, Polygon, Position } from 'geojson';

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
	return name
		.trim()
		.toLowerCase()
		.replace(/\./g, '')
		.replace(/\s+/g, ' ');
}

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

function featureKey(feature: Feature): string | null {
	const props = feature.properties ?? {};
	const countryCode =
		typeof props.countryCode === 'string' ? props.countryCode.toUpperCase() : undefined;
	if (countryCode) return `code:${countryCode}`;

	const rawName = String(props.name ?? props.polity ?? '').trim();
	const normalized = normalizePolityName(rawName);
	const inferredCode = NAME_TO_CODE[normalized];
	if (inferredCode) return `code:${inferredCode}`;

	if (normalized) return `name:${normalized}`;

	return null;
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

		const existingPriority = sourcePriority(existing.properties?.source);
		const incomingPriority = sourcePriority(feature.properties?.source);
		if (incomingPriority > existingPriority) {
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
	const sanitized = dedupeBorderFeatures(sanitizeBorderFeatures(features));
	if (!options.excludeAmericasSlivers) return sanitized;
	return sanitized.filter((feature) => !isExcludedAmericasPolity(feature));
}
