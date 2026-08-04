import { area, pointOnFeature, type Feature, type Polygon } from '@turf/turf';
import { shouldUseCountryLabelAnchor } from './polity-label-identity.js';
import { loadMergedRegionalData } from './regions/merge.js';

/** Manual label anchors [lon, lat] for polities where geometry-based placement is misleading. */
export const BASE_LABEL_ANCHOR_OVERRIDES: Record<string, [number, number]> = {
	US: [-98.5, 39.8],
	Canada: [-98, 60],
	Mexico: [-102.5, 23.5],
	Cuba: [-79.5, 21.5],
	Greenland: [-42, 72],
	GL: [-42, 72],
	PM: [-56.18, 46.78],
	RU: [95, 62],
	CN: [104, 35],
	BR: [-52, -12],
	AU: [134, -25],
	IN: [78, 22],
	DE: [10.5, 51],
	FR: [2.5, 46.5],
	GB: [-2, 54],
	EG: [30, 27],
	ZA: [25, -29],
	NG: [8, 10],
	JP: [138, 36],
	ID: [118, -2]
};

let labelAnchorsPromise: Promise<Record<string, [number, number]>> | null = null;

export async function loadLabelAnchors(
	extra?: Record<string, [number, number]>
): Promise<Record<string, [number, number]>> {
	if (!labelAnchorsPromise) {
		labelAnchorsPromise = loadMergedRegionalData().then((merged) => ({
			...BASE_LABEL_ANCHOR_OVERRIDES,
			...merged.labelAnchors
		}));
	}

	const base = await labelAnchorsPromise;
	return extra ? { ...base, ...extra } : base;
}

function pointOnLargestPolygon(feature: Feature): Feature {
	const geometry = feature.geometry;
	if (!geometry) return feature;

	if (geometry.type === 'MultiPolygon') {
		let largest: Feature<Polygon> | null = null;
		let maxArea = 0;

		for (const polygonCoords of geometry.coordinates) {
			const part: Feature<Polygon> = {
				type: 'Feature',
				properties: {},
				geometry: { type: 'Polygon', coordinates: polygonCoords }
			};
			const partArea = area(part);
			if (partArea > maxArea) {
				maxArea = partArea;
				largest = part;
			}
		}

		if (largest) return largest;
	}

	return feature;
}

export function resolveLabelCentroid(
	feature: Feature,
	countryCode: string | undefined,
	rawName: string,
	labelAnchors: Record<string, [number, number]>
): { lon: number; lat: number } | undefined {
	if (labelAnchors[rawName]) {
		const [lon, lat] = labelAnchors[rawName];
		return { lon, lat };
	}

	if (
		countryCode &&
		labelAnchors[countryCode] &&
		shouldUseCountryLabelAnchor(rawName, countryCode)
	) {
		const [lon, lat] = labelAnchors[countryCode];
		return { lon, lat };
	}

	try {
		const anchor = pointOnFeature(pointOnLargestPolygon(feature));
		return {
			lon: anchor.geometry.coordinates[0],
			lat: anchor.geometry.coordinates[1]
		};
	} catch {
		return undefined;
	}
}
