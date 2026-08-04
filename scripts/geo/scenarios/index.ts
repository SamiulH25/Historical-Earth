import type { FeatureCollection } from 'geojson';
import { buildCivilWarBorderGeoJSON, isCivilWarDate } from './civil-war.js';
import {
	buildMexicanAmericanWarBorderGeoJSON,
	isMexicanAmericanWarYear
} from './mexican-american-war.js';

export const CIVIL_WAR_SCENARIO_SOURCE = 'historical-earth/civil-war-1861-1865';
export const MEXICAN_AMERICAN_WAR_SCENARIO_SOURCE = 'historical-earth/mexican-american-war-1846-1848';
export const WW2_SCENARIO_SOURCE = 'historical-earth/ww2-occupied-europe-1939-1945';

export async function buildScenarioBorderGeoJSON(
	date: string,
	baseNaFeatures: import('geojson').Feature[]
): Promise<FeatureCollection | null> {
	if (isCivilWarDate(date)) {
		return buildCivilWarBorderGeoJSON(date, baseNaFeatures);
	}
	const year = Number.parseInt(date.slice(0, 4), 10) || 0;
	if (isMexicanAmericanWarYear(year)) {
		return buildMexicanAmericanWarBorderGeoJSON(year, baseNaFeatures);
	}
	return null;
}
