import { readFileSync, writeFileSync } from 'node:fs';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Feature, FeatureCollection } from 'geojson';
import { buildEuropeanScenarioPolities } from '../geo/scenarios/ww2.js';
import { assignMapBordersToCountries } from './assign-countries.js';
import { parseCliArgs } from './cli.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const FIXTURES_DIR = join(__dirname, 'fixtures');

export const WW2_1942_FIXTURES = [
	'ww2-europe-1942-colored',
	'ww2-eastern-1942',
	'ww2-europe-1942-political'
] as const;

const DEFAULT_FIXTURE = WW2_1942_FIXTURES[0];
const DEFAULT_EXTRACTED_GEOJSON = bordersPathForFixture(DEFAULT_FIXTURE);

/** European polities expected in the 1942-06-01 snapshot. */
export const WW2_1942_REQUIRED_CODES = [
	'DE',
	'VFR',
	'GB',
	'ES',
	'PT',
	'CH',
	'IT',
	'FI',
	'RO',
	'HU',
	'BG',
	'HR',
	'SK',
	'CZ',
	'RU',
	'SOP',
	'TR'
] as const;

export function bordersPathForFixture(fixture: string): string {
	return join(FIXTURES_DIR, fixture, 'borders-v2.geojson');
}

export function bordersPathsForFixtures(fixtures: readonly string[]): string[] {
	return fixtures.map(bordersPathForFixture);
}

function loadExtractedFeatures(bordersPath: string): Feature[] {
	const fixture = basename(dirname(bordersPath));
	const collection = JSON.parse(readFileSync(bordersPath, 'utf8')) as FeatureCollection;
	return collection.features
		.filter((f) => f.geometry)
		.map((f) => ({
			...f,
			properties: { ...f.properties, mapFixture: fixture }
		}));
}

/**
 * Build WW2 European border features from one or more map scans + scenario assignment.
 */
export function buildMapimportWw2BorderFeatures(
	date: string,
	bordersPaths: string | string[] = DEFAULT_EXTRACTED_GEOJSON
): Feature[] {
	const paths = Array.isArray(bordersPaths) ? bordersPaths : [bordersPaths];
	const extracted = paths.flatMap(loadExtractedFeatures);
	const scenarioPolities = buildEuropeanScenarioPolities(date);
	const fixtures = paths.map((p) => basename(dirname(p)));
	return assignMapBordersToCountries(extracted, scenarioPolities, {
		mapSource: `mapimport:${fixtures.join('+')}`,
		date
	});
}

export function buildMapimportWw2BorderSnapshot(
	date: string,
	bordersPaths: string | string[] = DEFAULT_EXTRACTED_GEOJSON
): { date: string; geojson: FeatureCollection; source: string } {
	const paths = Array.isArray(bordersPaths) ? bordersPaths : [bordersPaths];
	const fixtures = paths.map((p) => basename(dirname(p)));
	const features = buildMapimportWw2BorderFeatures(date, paths);
	return {
		date,
		geojson: { type: 'FeatureCollection', features },
		source: `mapimport:${fixtures.join('+')}`
	};
}

export function summarizeMapimportCoverage(features: Feature[]): {
	mapimport: string[];
	scenario: string[];
} {
	const mapimport: string[] = [];
	const scenario: string[] = [];
	for (const f of features) {
		const code = String(f.properties?.countryCode ?? '').toUpperCase();
		if (!code) continue;
		const src = String(f.properties?.source ?? '');
		if (src.includes('mapimport')) mapimport.push(code);
		else scenario.push(code);
	}
	return { mapimport, scenario };
}

function main(): void {
	const args = parseCliArgs(process.argv.slice(2));
	const date = typeof args.date === 'string' ? args.date : '1942-06-01';
	const bordersPath =
		typeof args.borders === 'string'
			? resolve(args.borders)
			: typeof args.fixtures === 'string'
				? bordersPathsForFixtures(args.fixtures.split(',').map((s) => s.trim()))
				: DEFAULT_EXTRACTED_GEOJSON;
	const snapshot = buildMapimportWw2BorderSnapshot(date, bordersPath);
	const json = `${JSON.stringify(snapshot)}\n`;

	if (typeof args.out === 'string') {
		writeFileSync(resolve(args.out), json, 'utf8');
		console.log(
			`WW2 mapimport snapshot ${date}: ${snapshot.geojson.features.length} features → ${args.out}`
		);
	} else {
		process.stdout.write(json);
	}
}

if (process.argv[1] && resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url))) {
	main();
}
