import { union, featureCollection, type Feature, type Polygon, type MultiPolygon } from '@turf/turf';
import type { FeatureCollection } from 'geojson';
import { loadNaturalEarthAdmin1 } from '../fetch-natural-earth-admin1.js';
import { getLeaderForYear } from '../polity-leaders.js';
import { getPolityMetadata } from '../government-types.js';

const PICK_ID_PREFIX = 'polity:';

/** Confederate states that seceded before Lincoln's inauguration (11 states). */
const CSA_STATE_CODES = new Set([
	'US-SC',
	'US-MS',
	'US-FL',
	'US-AL',
	'US-GA',
	'US-LA',
	'US-TX',
	'US-VA',
	'US-AR',
	'US-NC',
	'US-TN'
]);

const UNION_LABEL: [number, number] = [-98.5, 39.8];
const CSA_LABEL: [number, number] = [-86.5, 33.5];

type PolyFeature = Feature<Polygon | MultiPolygon>;

function readStateCode(properties: Record<string, unknown> | null): string {
	if (!properties) return '';
	const raw = properties.iso_3166_2 ?? properties.postal;
	return String(raw).trim().toUpperCase();
}

function mergePolygons(features: PolyFeature[]): PolyFeature | null {
	if (features.length === 0) return null;
	if (features.length === 1) return features[0];
	const merged = union(featureCollection(features));
	return merged as PolyFeature | null;
}

function annotatePolity(
	feature: PolyFeature,
	{
		name,
		countryCode,
		year,
		labelLon,
		labelLat
	}: {
		name: string;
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
			polity: name,
			countryCode,
			governmentType: metadata.governmentType,
			polityType: metadata.polityType,
			historicalEarthId: pickId,
			flagId: countryCode === 'CSA' ? 'csa' : countryCode.toLowerCase(),
			snapshotYear: year,
			leaderName: leader?.leaderName,
			leaderTitle: leader?.leaderTitle,
			labelCentroidLon: labelLon,
			labelCentroidLat: labelLat,
			source: 'historical-earth/civil-war-states'
		}
	};
}

/**
 * Build Union + Confederate polities from US state polygons (Natural Earth admin-1).
 */
export async function buildCivilWarBorderGeoJSON(
	year: number,
	otherNaFeatures: Feature[]
): Promise<FeatureCollection> {
	const admin1 = await loadNaturalEarthAdmin1();
	const usStates = admin1.features.filter((feature) => {
		const props = feature.properties as Record<string, unknown> | null;
		const adm0 = String(props?.adm0_a3 ?? props?.ADM0_A3 ?? '').toUpperCase();
		return adm0 === 'USA' || adm0 === 'US1';
	});

	const csaStates: PolyFeature[] = [];
	const unionStates: PolyFeature[] = [];

	for (const feature of usStates) {
		const code = readStateCode(feature.properties as Record<string, unknown> | null);
		if (!feature.geometry) continue;
		const poly = feature as PolyFeature;
		if (CSA_STATE_CODES.has(code)) {
			csaStates.push(poly);
		} else {
			unionStates.push(poly);
		}
	}

	const unionMerged = mergePolygons(unionStates);
	const csaMerged = mergePolygons(csaStates);

	if (!unionMerged || !csaMerged) {
		throw new Error('Failed to merge Civil War state geometries');
	}

	const unionLabel = UNION_LABEL;
	const csaLabel = CSA_LABEL;

	const features: Feature[] = [
		annotatePolity(unionMerged, {
			name: 'United States (Union)',
			countryCode: 'US',
			year,
			labelLon: unionLabel[0],
			labelLat: unionLabel[1]
		}),
		annotatePolity(csaMerged, {
			name: 'Confederate States of America',
			countryCode: 'CSA',
			year,
			labelLon: csaLabel[0],
			labelLat: csaLabel[1]
		}),
		...otherNaFeatures.filter((f) => {
			const code = String(
				(f.properties as Record<string, unknown> | undefined)?.countryCode ?? ''
			).toUpperCase();
			return code !== 'US' && code !== 'CSA';
		})
	];

	console.log(
		`Civil War borders: Union (${unionStates.length} states) + CSA (${csaStates.length} states) + ${features.length - 2} other polities`
	);

	return { type: 'FeatureCollection', features };
}

export function isCivilWarYear(year: number): boolean {
	return year >= 1861 && year <= 1865;
}
