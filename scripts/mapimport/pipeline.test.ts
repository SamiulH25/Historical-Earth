import { mkdirSync, writeFileSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { describe, it, expect } from 'vitest';
import { PNG } from 'pngjs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname } from 'node:path';
import { createSyntheticFrontImage, syntheticControlPoints } from './synthetic.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const TSX = join(ROOT, 'node_modules/.bin/tsx');
const GEOREF_CLI = join(ROOT, 'scripts/mapimport/georeference.ts');
const EXTRACT_CLI = join(ROOT, 'scripts/mapimport/extract.ts');
const EMIT_CLI = join(ROOT, 'scripts/mapimport/emit-theater.ts');

/** Small image keeps CLI e2e fast under parallel vitest load. */
const E2E_SIZE = 40;
const E2E_LINE_Y = 20;
const E2E_FROM_X = 4;
const E2E_TO_X = 36;

function runTsx(script: string, args: string[]): { status: number; stdout: string } {
	const result = spawnSync(TSX, [script, ...args], {
		cwd: ROOT,
		encoding: 'utf8',
		timeout: 30000
	});
	return { status: result.status ?? 1, stdout: `${result.stdout ?? ''}${result.stderr ?? ''}` };
}

describe('mapimport pipeline e2e', () => {
	it(
		'runs georef → extract → emit on synthetic data',
		() => {
			const workDir = join(tmpdir(), `mapimport-e2e-${Date.now()}`);
			mkdirSync(workDir, { recursive: true });

			const imagePath = join(workDir, 'synthetic.png');
			const pointsPath = join(workDir, 'points.json');
			const refPath = join(workDir, 'ref.json');
			const configPath = join(workDir, 'extract.json');
			const frontsPath = join(workDir, 'fronts.geojson');
			const keyframePath = join(workDir, 'keyframe.json');

			const png = createSyntheticFrontImage(E2E_LINE_Y, E2E_FROM_X, E2E_TO_X, E2E_SIZE);
			writeFileSync(imagePath, PNG.sync.write(png));

			writeFileSync(
				pointsPath,
				JSON.stringify({ points: syntheticControlPoints(0, 40, 10, 50, E2E_SIZE) })
			);

			writeFileSync(
				configPath,
				JSON.stringify({
					targetColor: '#ff0000',
					tolerance: 40,
					minComponentPixels: 4,
					crop: {
						x: E2E_FROM_X - 2,
						y: E2E_LINE_Y - 5,
						width: E2E_TO_X - E2E_FROM_X + 4,
						height: 10
					}
				})
			);

			const georef = runTsx(GEOREF_CLI, ['--image', imagePath, '--points', pointsPath, '--out', refPath]);
			expect(georef.status).toBe(0);

			const ref = JSON.parse(readFileSync(refPath, 'utf8'));
			ref.image = imagePath;
			writeFileSync(refPath, JSON.stringify(ref));

			const extract = runTsx(EXTRACT_CLI, ['--ref', refPath, '--config', configPath, '--out', frontsPath]);
			expect(extract.status).toBe(0);

			const emit = runTsx(EMIT_CLI, [
				'--fronts',
				frontsPath,
				'--date',
				'1942-01-01',
				'--sides',
				'axis,allies',
				'--out',
				keyframePath
			]);
			expect(emit.status).toBe(0);

			const keyframe = JSON.parse(readFileSync(keyframePath, 'utf8'));
			expect(keyframe.date).toBe('1942-01-01');
			expect(keyframe.frontOverrides.length).toBeGreaterThan(0);
		},
		15000
	);
});
