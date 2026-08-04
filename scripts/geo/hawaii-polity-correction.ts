import { bbox, type Feature } from '@turf/turf';

/** Cliopatria typo and canonical spellings for the Hawaiian kingdom polity name. */
const HAWAII_POLITY_NAME = /kingdom of hawai|kongldom of hawai/i;

export const MAINLAND_US_POLITY_NAME = 'United States of America';

export type FeatureBbox = [number, number, number, number];

/** Bbox confined to the Hawaiian archipelago (~154°W–161°W, 19°N–23°N). */
export function isHawaiiIslandsBbox([minLon, minLat, maxLon, maxLat]: FeatureBbox): boolean {
	return maxLon < -150 && minLon > -165 && minLat > 18 && maxLat < 24;
}

/**
 * Mainland US coverage: spans the eastern interior while reaching the Pacific coast.
 * Cliopatria's mislabeled "Kongldom of Hawaii" continental geometry is roughly
 * (-158.5, 18.9, -66.9, 49.5).
 */
export function isMainlandUsMislabeledHawaiiBbox([minLon, minLat, maxLon, maxLat]: FeatureBbox): boolean {
	return minLon < -115 && maxLon > -85 && maxLat > 40 && minLat < 35;
}

export function isMislabeledMainlandHawaiiPolity(name: string, featureBbox: FeatureBbox): boolean {
	if (!HAWAII_POLITY_NAME.test(name)) return false;
	if (isHawaiiIslandsBbox(featureBbox)) return false;
	return isMainlandUsMislabeledHawaiiBbox(featureBbox);
}

/** Rename mislabeled mainland-US Hawaii polities; preserve true island geometries. */
export function correctMislabeledHawaiiPolityName(name: string, feature: Feature): string {
	if (!HAWAII_POLITY_NAME.test(name)) return name;

	const featureBbox = bbox(feature) as FeatureBbox;
	if (isMislabeledMainlandHawaiiPolity(name, featureBbox)) {
		return MAINLAND_US_POLITY_NAME;
	}

	return name;
}
