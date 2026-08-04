#!/usr/bin/env node
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { WarTheaterArtifact } from '../../../src/lib/war/model.js';
import { resolveControlAreas, resolveControlAreasAsync, type WarSpec } from './adapters.js';
import { buildWarTheaterArtifact } from './derive.js';
import { artifactToJson } from './serialize.js';
import { buildWw2WarSpec } from './specs/ww2/index.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, '..', '..', '..');
const OUTPUT_DIR = join(ROOT, 'static', 'data', 'war-theaters', 'v2');

export interface WarTheaterV2BuildResult {
	warId: string;
	path: string;
	keyframeCount: number;
}

function writeArtifact(path: string, artifact: WarTheaterArtifact): void {
	mkdirSync(dirname(path), { recursive: true });
	writeFileSync(path, `${artifactToJson(artifact)}\n`, 'utf8');
}

export function buildWarTheaterFromSpec(spec: WarSpec): WarTheaterArtifact {
	const ctxBase = {
		theaterBbox: spec.theater.bbox,
		sides: spec.sides
	};

	const keyframes = spec.keyframes.map((keyframe) => ({
		date: keyframe.date,
		label: keyframe.label,
		areas: resolveControlAreas(keyframe.control, { ...ctxBase, date: keyframe.date }),
		frontOverrides: keyframe.frontOverrides,
		borderPatch: keyframe.borderPatch
	}));

	return buildWarTheaterArtifact({
		warId: spec.warId,
		name: spec.name,
		dateRange: spec.dateRange,
		theater: spec.theater,
		sides: spec.sides,
		phases: spec.phases,
		stepDays: spec.stepDays,
		battleEntityIds: spec.battleEntityIds,
		keyframes,
		sidePriority: spec.sidePriority
	});
}

export async function buildWarTheaterFromSpecAsync(spec: WarSpec): Promise<WarTheaterArtifact> {
	const ctxBase = {
		theaterBbox: spec.theater.bbox,
		sides: spec.sides
	};

	const keyframes = await Promise.all(
		spec.keyframes.map(async (keyframe) => ({
			date: keyframe.date,
			label: keyframe.label,
			areas: await resolveControlAreasAsync(keyframe.control, { ...ctxBase, date: keyframe.date }),
			frontOverrides: keyframe.frontOverrides,
			borderPatch: keyframe.borderPatch
		}))
	);

	return buildWarTheaterArtifact({
		warId: spec.warId,
		name: spec.name,
		dateRange: spec.dateRange,
		theater: spec.theater,
		sides: spec.sides,
		phases: spec.phases,
		stepDays: spec.stepDays,
		battleEntityIds: spec.battleEntityIds,
		keyframes,
		sidePriority: spec.sidePriority
	});
}

export function buildAllWarTheatersV2(): WarTheaterV2BuildResult[] {
	const results: WarTheaterV2BuildResult[] = [];

	const ww2 = buildWarTheaterFromSpec(buildWw2WarSpec());
	const ww2Path = join(OUTPUT_DIR, 'war-ww2.json');
	writeArtifact(ww2Path, ww2);
	results.push({
		warId: ww2.warId,
		path: 'war-theaters/v2/war-ww2.json',
		keyframeCount: ww2.keyframes.length
	});

	return results;
}

function main(): void {
	const results = buildAllWarTheatersV2();
	for (const result of results) {
		console.log(`Wrote ${result.path} (${result.keyframeCount} keyframes).`);
	}
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
	main();
}
