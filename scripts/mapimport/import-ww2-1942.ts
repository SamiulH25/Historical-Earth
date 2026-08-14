#!/usr/bin/env tsx
import { spawnSync } from 'node:child_process';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { WW2_1942_FIXTURES } from './build-ww2-snapshot.js';
import { integrateSnapshot } from './integrate-snapshot.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, '../..');
const RUN = join(ROOT, 'node_modules/.bin/tsx');
const PIPELINE = join(__dirname, 'v2/run-pipeline.ts');
const DATE = '1942-06-01';

for (const fixture of WW2_1942_FIXTURES) {
	console.log(`\n>>> Importing ${fixture}...`);
	const result = spawnSync(RUN, [PIPELINE, '--fixture', fixture, '--force-georef'], {
		cwd: ROOT,
		stdio: 'inherit',
		timeout: 180_000
	});
	if (result.status !== 0) {
		console.error(`Failed: ${fixture}`);
		process.exit(result.status ?? 1);
	}
}

const merged = integrateSnapshot({ fixtures: [...WW2_1942_FIXTURES], date: DATE });
console.log('\n=== Merged 1942-06-01 snapshot ===');
console.log(`Fixtures: ${merged.fixtures.join(' + ')}`);
console.log(`Map scan: ${merged.coverage.mapimport.join(', ')}`);
console.log(`Scenario: ${merged.coverage.scenario.join(', ')}`);
console.log(`Output: ${merged.snapshotPath}`);
