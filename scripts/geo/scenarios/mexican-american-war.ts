import { featureCollection, union, type Feature, type MultiPolygon, type Polygon } from '@turf/turf';
import type { FeatureCollection } from 'geojson';
import { flagIdForPolity } from '../../../src/lib/polity/flags.js';
import { excludeCaliforniaRepublic } from '../cliopatria-filters.js';
import { getPolityMetadata } from '../government-types.js';
import { getLeaderForYear } from '../polity-leaders.js';

const PICK_ID_PREFIX = 'polity:';
export const MEXICAN_AMERICAN_WAR_SOURCE = 'historical-earth/mexican-american-war-1846-1848';

/** Treaty of Guadalupe Hidalgo (Feb 1848) — US southwest cession takes effect. */
const POST_CESSION_START_YEAR = 1848;

/** Texas annexed Dec 1845; Republic of Texas should not appear from 1846 onward. */
const TEXAS_ANNEXATION_YEAR = 1846;

export const MEXICAN_AMERICAN_WAR_YEARS = [1845, 1846, 1847, 1848] as const;

type PolyFeature = Feature<Polygon | MultiPolygon>;

function readPolityLabel(feature: Feature): string {
	return String(feature.properties?.polity ?? feature.properties?.name ?? '');
}

function isMexicoFeature(feature: Feature): boolean {
	const code = String(feature.properties?.countryCode ?? '').toUpperCase();
	if (code === 'MX') return true;
	return readPolityLabel(feature).toLowerCase().includes('mexico');
}

function asPolyFeature(feature: Feature): PolyFeature | null {
	if (!feature.geometry) return null;
	const type = feature.geometry.type;
	if (type !== 'Polygon' && type !== 'MultiPolygon') return null;
	return feature as PolyFeature;
}

function annotatePolity(
	feature: PolyFeature,
	{
		name,
		polity,
		countryCode,
		year,
		labelLon,
		labelLat
	}: {
		name: string;
		polity: string;
		countryCode: string;
		year: number;
		labelLon: number;
		labelLat: number;
	}
): Feature {
	const metadata = getPolityMetadata(countryCode);
	const leader = getLeaderForYear(countryCode, year);
	const pickId = `${PICK_ID_PREFIX}${countryCode}`;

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
			labelCentroidLon: labelLon,
			labelCentroidLat: labelLat,
			source: MEXICAN_AMERICAN_WAR_SOURCE
		}
	};
}

function findPolity(features: Feature[], countryCode: string): PolyFeature | null {
	const code = countryCode.toUpperCase();
	const match = features.find((f) => String(f.properties?.countryCode ?? '').toUpperCase() === code);
	return match ? asPolyFeature(match) : null;
}

function findMexico(features: Feature[]): PolyFeature | null {
	const match = features.find(isMexicoFeature);
	return match ? asPolyFeature(match) : null;
}

function mergeTexasIntoUs(us: PolyFeature, texas: PolyFeature): PolyFeature {
	return safeUnion([us, texas]) ?? us;
}

function safeUnion(features: PolyFeature[]): PolyFeature | null {
	if (features.length === 0) return null;
	if (features.length === 1) return features[0];
	try {
		const result = union(featureCollection(features));
		return result ? (result as PolyFeature) : null;
	} catch {
		return null;
	}
}

function dedupeCountryCode(features: Feature[], countryCode: string): Feature[] {
	const code = countryCode.toUpperCase();
	const matches = features.filter(
		(f) => String(f.properties?.countryCode ?? '').toUpperCase() === code
	);
	if (matches.length <= 1) return features;

	const keep =
		matches.find((f) => String(f.properties?.source ?? '').includes('historical-earth')) ??
		matches.find((f) => String(f.properties?.source ?? '').includes('cliopatria')) ??
		matches[0];
	const drop = new Set(matches.filter((f) => f !== keep));
	return features.filter((f) => !drop.has(f));
}

/**
 * Mexican–American War era (1845–1853): clean US/Mexico borders, absorb Texas,
 * drop Bear Flag Republic from Jan 1 snapshots, and split overlapping claims.
 */
export function isMexicanAmericanWarYear(year: number): boolean {
	return year >= 1845 && year <= 1853;
}

export function buildMexicanAmericanWarBorderGeoJSON(
	year: number,
	baseNaFeatures: Feature[]
): FeatureCollection {
	let features = baseNaFeatures.filter((f) => readPolityLabel(f) !== 'California Republic');

	const us = findPolity(features, 'US');
	const mexico = findMexico(features);
	const texas = findPolity(features, 'TX');

	if (!us || !mexico) {
		console.warn(
			`Mexican–American War scenario (${year}): missing US or Mexico geometry — passing through filtered base`
		);
		return { type: 'FeatureCollection', features };
	}

	let usGeom = us;
	if (texas && year >= TEXAS_ANNEXATION_YEAR) {
		usGeom = mergeTexasIntoUs(usGeom, texas);
		features = features.filter((f) => String(f.properties?.countryCode ?? '').toUpperCase() !== 'TX');
	}

	const usLabel: [number, number] = [-98.5, 39.8];
	const mexicoLabel: [number, number] = [-102.5, 23.5];

	const withoutUsMexico = features.filter(
		(f) =>
			String(f.properties?.countryCode ?? '').toUpperCase() !== 'US' &&
			!isMexicoFeature(f)
	);

	const reconciled: Feature[] = [
		annotatePolity(usGeom, {
			name: 'United States',
			polity: 'United States of America',
			countryCode: 'US',
			year,
			labelLon: usLabel[0],
			labelLat: usLabel[1]
		}),
		annotatePolity(mexico, {
			name: 'Mexico',
			polity: readPolityLabel(mexico),
			countryCode: 'MX',
			year,
			labelLon: mexicoLabel[0],
			labelLat: mexicoLabel[1]
		}),
		...withoutUsMexico
	];

	let result = dedupeCountryCode(reconciled, 'MX');
	result = dedupeCountryCode(result, 'US');
	result = excludeCaliforniaRepublic(result);

	console.log(
		`Mexican–American War borders (${year}): reconciled US/Mexico${year < POST_CESSION_START_YEAR ? ' (pre-cession)' : ' (post-Guadalupe Hidalgo)'}`
	);

	return { type: 'FeatureCollection', features: result };
}

export function validateMexicanAmericanWarSnapshot(
	year: number,
	geojson: FeatureCollection
): string[] {
	if (!isMexicanAmericanWarYear(year)) return [];

	const names = geojson.features.map((f) => String(f.properties?.name ?? ''));
	const polities = geojson.features.map((f) => readPolityLabel(f));
	const issues: string[] = [];

	if (!names.includes('United States')) {
		issues.push('missing United States');
	}

	const mexicoCount = names.filter((n) => n.toLowerCase() === 'mexico').length;
	if (mexicoCount === 0) {
		issues.push('missing Mexico polity');
	}
	if (mexicoCount > 1) {
		issues.push(`multiple Mexico polities (${mexicoCount})`);
	}

	if (polities.some((p) => p === 'California Republic')) {
		issues.push('California Republic should not appear in annual snapshots');
	}

	if (polities.some((p) => p === '(British Empire)')) {
		issues.push('global British empire overlay present');
	}

	if (year >= TEXAS_ANNEXATION_YEAR && polities.some((p) => p === 'Republic of Texas')) {
		issues.push('Republic of Texas should be annexed into the United States');
	}

	const mexicoRegimes = polities.filter((p) => /mexico/i.test(p) && p !== 'Mexico');
	if (mexicoRegimes.length > 1) {
		issues.push(`duplicate Mexico regimes (${mexicoRegimes.join(', ')})`);
	}

	return issues;
}
