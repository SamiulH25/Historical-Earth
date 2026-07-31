import type { FeatureCollection } from 'geojson';
import { buildCivilWarBorderGeoJSON, isCivilWarYear } from './civil-war.js';
import {
	buildMexicanAmericanWarBorderGeoJSON,
	isMexicanAmericanWarYear
} from './mexican-american-war.js';

export const CIVIL_WAR_SCENARIO_SOURCE = 'historical-earth/civil-war-1861-1865';
export const MEXICAN_AMERICAN_WAR_SCENARIO_SOURCE = 'historical-earth/mexican-american-war-1846-1848';

export async function buildScenarioBorderGeoJSON(
	year: number,
	baseNaFeatures: import('geojson').Feature[]
): Promise<FeatureCollection | null> {
	if (isCivilWarYear(year)) {
		return buildCivilWarBorderGeoJSON(year, baseNaFeatures);
	}
	if (isMexicanAmericanWarYear(year)) {
		return buildMexicanAmericanWarBorderGeoJSON(year, baseNaFeatures);
	}
	return null;
}
