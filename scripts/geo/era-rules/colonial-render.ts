import { area, type Feature } from '@turf/turf';
import {
	CLIOPATRIA_REGIONAL_COLONIAL,
	isColonialEraYear,
	shouldExcludeCliopatriaByName
} from './colonial.js';
import {
	filterEarlyModernAreaThreshold,
	filterEarlyModernRenderFeatures,
	isEarlyModernYear
} from './overlaps.js';

/** ISO codes that may legitimately show multiple contemporaneous polities. */
export const CODES_WITH_DISTINCT_POLITIES = new Set(['CN', 'DE', 'GB', 'IN', 'IT']);

/** Uncoded Cliopatria polities worth drawing in the colonial-era world view. */
export const COLONIAL_UNCODED_CLIOPATRIA_WHITELIST = new Set<string>([
	...CLIOPATRIA_REGIONAL_COLONIAL,
	'Jesuit Reducciones'
]);

const ETHNOGRAPHIC_NAME_PATTERN =
	/hunter[- ]?gatherer|shellfish|marine mammal|aboriginal|pampas cultures|papous|city-states$/i;

const HISTORICAL_BASEMAPS_SOURCE = 'aourednik/historical-basemaps';
const CLIOPATRIA_SOURCE = 'seshat/cliopatria-v0.2.0';

function readPolityLabel(feature: Feature): string {
	return String(feature.properties?.polity ?? feature.properties?.name ?? '').trim();
}

function isBasemapFeature(feature: Feature): boolean {
	const source = String(feature.properties?.source ?? '');
	return source.includes('historical-basemaps');
}

function isCliopatriaFeature(feature: Feature): boolean {
	const source = String(feature.properties?.source ?? '');
	return source.includes('cliopatria');
}

/**
 * Drop uncoded ethnographic basemap fragments and redundant Cliopatria overlays.
 * Applies for the full early-modern window (1600–1800); prior behaviour stopped
 * at 1783, which let uncoded basemap tribal slivers flood 1784–1800 snapshots.
 */
export function filterColonialEraRenderFeatures(features: Feature[], year: number): Feature[] {
	if (!isEarlyModernYear(year)) return features;

	return features.filter((feature) => {
		const name = readPolityLabel(feature);
		if (!name) return false;
		if (shouldExcludeCliopatriaByName(name)) return false;
		if (ETHNOGRAPHIC_NAME_PATTERN.test(name)) return false;

		const countryCode =
			typeof feature.properties?.countryCode === 'string'
				? feature.properties.countryCode.toUpperCase()
				: undefined;

		if (!countryCode && isBasemapFeature(feature)) {
			return false;
		}

		if (!countryCode && isCliopatriaFeature(feature)) {
			return COLONIAL_UNCODED_CLIOPATRIA_WHITELIST.has(name);
		}

		return true;
	});
}

/** Drop tiny uncoded slivers that add visual noise without historical signal. */
export function filterColonialEraAreaThreshold(
	features: Feature[],
	year: number,
	minAreaKm2 = 25_000
): Feature[] {
	if (!isEarlyModernYear(year)) return features;

	return features.filter((feature) => {
		if (feature.properties?.curated) return true;
		const name = readPolityLabel(feature);
		if (COLONIAL_UNCODED_CLIOPATRIA_WHITELIST.has(name)) return true;
		return area(feature) / 1e6 >= minAreaKm2;
	});
}

export { filterEarlyModernAreaThreshold, filterEarlyModernRenderFeatures };
