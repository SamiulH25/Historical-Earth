#!/usr/bin/env node
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { borderSnapshotSchema } from '../../src/lib/schemas/data.js';
import { buildMapimportWw2BorderSnapshot, WW2_1942_REQUIRED_CODES } from './build-ww2-snapshot.js';
import { parseCliArgs, requireArg } from './cli.js';
import { validateSnapshotFeatures } from './geometry-repair.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = resolve(__dirname, '../..');
const MANIFEST_PATH = join(REPO_ROOT, 'static/data/manifest.json');
const BORDERS_DIR = join(REPO_ROOT, 'static/data/borders');

function runNpm(script: string, extraArgs: string[] = [], timeoutMs = 120_000): void {
	const result = spawnSync('npm', ['run', script, '--', ...extraArgs], {
		cwd: REPO_ROOT,
		stdio: 'inherit',
		timeout: timeoutMs,
		encoding: 'utf8'
	});
	if (result.error) throw result.error;
	if (result.status !== 0) {
		throw new Error(`npm run ${script} failed with exit code ${result.status}`);
	}
}

function runExtractBoundaries(fixtureDir: string, force: boolean): string {
	const bordersPath = join(fixtureDir, 'borders.geojson');
	if (!force && existsSync(bordersPath)) return bordersPath;

	const refPath = join(fixtureDir, 'ref.json');
	const configPath = join(fixtureDir, 'boundaries.json');
	if (!existsSync(refPath) || !existsSync(configPath)) {
		throw new Error(`Missing ref.json or boundaries.json in ${fixtureDir}`);
	}

	runNpm('map:extract-boundaries', [
		'--ref',
		refPath,
		'--config',
		configPath,
		'--out',
		bordersPath
	]);
	return bordersPath;
}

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
	fixture: string;
	date: string;
	war?: string;
	force?: boolean;
}

export function integrateSnapshot(opts: IntegrateSnapshotOptions): {
	snapshotPath: string;
	featureCount: number;
	codes: string[];
	validation: { ok: boolean; errors: string[] };
} {
	const fixtureDir = join(__dirname, 'fixtures', opts.fixture);
	if (!existsSync(fixtureDir)) {
		throw new Error(`Fixture directory not found: ${fixtureDir}`);
	}

	const bordersPath = runExtractBoundaries(fixtureDir, Boolean(opts.force));
	const snapshot = buildMapimportWw2BorderSnapshot(opts.date, bordersPath);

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

	if (opts.war) {
		runNpm('data:wars:build', [], 120_000);
	}

	const codes = parsed.geojson.features
		.map((f) => String(f.properties?.countryCode ?? '').toUpperCase())
		.filter(Boolean)
		.sort();

	return {
		snapshotPath: outPath,
		featureCount: parsed.geojson.features.length,
		codes,
		validation
	};
}

function main(): void {
	const args = parseCliArgs(process.argv.slice(2));
	const fixture = requireArg(args, 'fixture');
	const date = requireArg(args, 'date');
	const war = typeof args.war === 'string' ? args.war : undefined;
	const force = Boolean(args.force);

	const result = integrateSnapshot({ fixture, date, war, force });

	console.log('\n=== Mapimport integration summary ===');
	console.log(`Date:       ${date}`);
	console.log(`Fixture:    ${fixture}`);
	console.log(`Features:   ${result.featureCount}`);
	console.log(`Countries:  ${result.codes.join(', ')}`);
	console.log(`Validation: ${result.validation.ok ? 'OK' : 'FAILED'}`);
	console.log(`Output:     ${result.snapshotPath}`);
	if (war) console.log(`War build:  ${war}`);
}

if (process.argv[1] && resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url))) {
	main();
}
