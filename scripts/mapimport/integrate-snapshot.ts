#!/usr/bin/env node
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { borderSnapshotSchema } from '../../src/lib/schemas/data.js';
import {
	bordersPathForFixture,
	bordersPathsForFixtures,
	buildMapimportWw2BorderSnapshot,
	summarizeMapimportCoverage,
	WW2_1942_FIXTURES,
	WW2_1942_REQUIRED_CODES
} from './build-ww2-snapshot.js';
import { parseCliArgs, requireArg } from './cli.js';
import { validateSnapshotFeatures } from './geometry-repair.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = resolve(__dirname, '../..');
const MANIFEST_PATH = join(REPO_ROOT, 'static/data/manifest.json');
const BORDERS_DIR = join(REPO_ROOT, 'static/data/borders');

function patchManifest(date: string, relativePath: string): void {
	const manifest = JSON.parse(readFileSync(MANIFEST_PATH, 'utf8')) as {
		borders?: { date: string; path: string }[];
		generatedAt?: string;
	};
	const borders = manifest.borders ?? [];
	const entry = { date, path: relativePath };
	const index = borders.findIndex((b) => b.date === date);
	if (index >= 0) {
		borders[index] = entry;
	} else {
		borders.push(entry);
		borders.sort((a, b) => a.date.localeCompare(b.date));
	}
	manifest.borders = borders;
	manifest.generatedAt = new Date().toISOString();
	writeFileSync(MANIFEST_PATH, `${JSON.stringify(manifest, null, 2)}\n`, 'utf8');
}

export interface IntegrateSnapshotOptions {
	fixture?: string;
	fixtures?: string | string[];
	date: string;
	war?: string;
	force?: boolean;
}

function resolveFixtureList(opts: IntegrateSnapshotOptions): string[] {
	if (opts.fixtures) {
		const raw = Array.isArray(opts.fixtures) ? opts.fixtures : opts.fixtures.split(',');
		return raw.map((s) => s.trim()).filter(Boolean);
	}
	if (opts.fixture) return [opts.fixture];
	return [...WW2_1942_FIXTURES];
}

function resolveExtractedPaths(fixtureNames: string[]): string[] {
	const paths: string[] = [];
	for (const fixture of fixtureNames) {
		const fixtureDir = join(__dirname, 'fixtures', fixture);
		if (!existsSync(fixtureDir)) {
			throw new Error(`Fixture directory not found: ${fixtureDir}`);
		}
		const bordersPath = bordersPathForFixture(fixture);
		if (!existsSync(bordersPath)) {
			throw new Error(
				`No borders-v2.geojson in ${fixtureDir}. Run: npm run map:import -- --fixture ${fixture} --force-georef`
			);
		}
		paths.push(bordersPath);
	}
	return paths;
}

export function integrateSnapshot(opts: IntegrateSnapshotOptions): {
	snapshotPath: string;
	featureCount: number;
	codes: string[];
	fixtures: string[];
	coverage: { mapimport: string[]; scenario: string[] };
	validation: { ok: boolean; errors: string[] };
} {
	const fixtures = resolveFixtureList(opts);
	const bordersPaths = resolveExtractedPaths(fixtures);
	const snapshot = buildMapimportWw2BorderSnapshot(opts.date, bordersPaths);
	const coverage = summarizeMapimportCoverage(snapshot.geojson.features);

	const validation = validateSnapshotFeatures(snapshot.geojson.features, {
		requiredCodes: [...WW2_1942_REQUIRED_CODES],
		maxEdgeKm: 500,
		minFeatureCount: 15
	});
	if (!validation.ok) {
		throw new Error(`Snapshot validation failed:\n${validation.errors.join('\n')}`);
	}

	const parsed = borderSnapshotSchema.parse(snapshot);
	const outPath = join(BORDERS_DIR, `${opts.date}.json`);
	const relativePath = `borders/${opts.date}.json`;
	writeFileSync(outPath, `${JSON.stringify(parsed, null, 2)}\n`, 'utf8');
	patchManifest(opts.date, relativePath);

	const codes = parsed.geojson.features
		.map((f) => String(f.properties?.countryCode ?? '').toUpperCase())
		.filter(Boolean)
		.sort();

	return {
		snapshotPath: outPath,
		featureCount: parsed.geojson.features.length,
		codes,
		fixtures,
		coverage,
		validation
	};
}

function main(): void {
	const args = parseCliArgs(process.argv.slice(2));
	const date = typeof args.date === 'string' ? args.date : requireArg(args, 'date');
	const fixtures =
		typeof args.fixtures === 'string'
			? args.fixtures
			: typeof args.fixture === 'string'
				? args.fixture
				: WW2_1942_FIXTURES.join(',');

	const result = integrateSnapshot({ fixtures, date, force: Boolean(args.force) });

	console.log('\n=== Mapimport integration summary ===');
	console.log(`Date:       ${date}`);
	console.log(`Fixtures:   ${result.fixtures.join(' + ')}`);
	console.log(`Features:   ${result.featureCount}`);
	console.log(`Map scan:   ${result.coverage.mapimport.join(', ') || '(none)'}`);
	console.log(`Scenario:   ${result.coverage.scenario.join(', ') || '(none)'}`);
	console.log(`Validation: ${result.validation.ok ? 'OK' : 'FAILED'}`);
	console.log(`Output:     ${result.snapshotPath}`);
}

if (process.argv[1] && resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url))) {
	main();
}
