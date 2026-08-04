import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, it, expect, beforeAll } from 'vitest';
import { warTheaterArtifactSchema, parseWarTheaterArtifact } from '../../../src/lib/schemas/warTheater.js';
import type { WarTheaterArtifact } from '../../../src/lib/war/model.js';
import { WW2_KEYFRAME_SPECS } from './specs/ww2/index.js';

const WW2_ARTIFACT_PATH = join(
	dirname(fileURLToPath(import.meta.url)),
	'../../../static/data/war-theaters/v2/war-ww2.json'
);

describe('WW2 v2 build', () => {
	let artifact: WarTheaterArtifact;

	beforeAll(() => {
		artifact = parseWarTheaterArtifact(JSON.parse(readFileSync(WW2_ARTIFACT_PATH, 'utf8')));
	});

	it('produces 16 keyframes matching the reference spec', () => {
		expect(artifact.keyframes).toHaveLength(WW2_KEYFRAME_SPECS.length);
		expect(artifact.keyframes.map((kf) => kf.date)).toEqual(
			WW2_KEYFRAME_SPECS.map((spec) => spec.date)
		);
	});

	it('validates against warTheaterArtifactSchema', () => {
		expect(() => warTheaterArtifactSchema.parse(artifact)).not.toThrow();
	});

	it('includes border patch refs on every keyframe', () => {
		for (const keyframe of artifact.keyframes) {
			expect(keyframe.borderPatch?.snapshotDates.length).toBeGreaterThan(0);
			expect(keyframe.borderPatch?.mode).toBe('supersede');
		}
	});

	it('carries war metadata on the artifact', () => {
		expect(artifact.name).toBe('World War II');
		expect(artifact.phases.length).toBeGreaterThanOrEqual(2);
		expect(artifact.stepDays).toBe(7);
	});
});
