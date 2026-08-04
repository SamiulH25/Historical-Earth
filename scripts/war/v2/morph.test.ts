import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, it, expect, beforeAll } from 'vitest';
import { resolveControlSurfaceFromArtifactV2 } from '../../../src/lib/war/v2Interpolation.js';
import type { WarTheaterArtifact } from '../../../src/lib/war/model.js';
import { lerpSamples } from '../../../src/lib/war/theaterMorph.js';
import { parseWarTheaterArtifact } from '../../../src/lib/schemas/warTheater.js';

const WW2_ARTIFACT_PATH = join(
	dirname(fileURLToPath(import.meta.url)),
	'../../../static/data/war-theaters/v2/war-ww2.json'
);

describe('v2 morph interpolation', () => {
	let artifact: WarTheaterArtifact;

	beforeAll(() => {
		artifact = parseWarTheaterArtifact(JSON.parse(readFileSync(WW2_ARTIFACT_PATH, 'utf8')));
	});

	it('lerpSamples interpolates midpoints', () => {
		const a = [
			[0, 0],
			[10, 0]
		] as const;
		const b = [
			[10, 10],
			[20, 10]
		] as const;
		const mid = lerpSamples([...a], [...b], 0.5);
		expect(mid[0]![0]).toBeCloseTo(5, 5);
		expect(mid[0]![1]).toBeCloseTo(5, 5);
	});

	it('resolveControlSurfaceFromArtifactV2 snaps to keyframe at t=0', () => {
		const lastKeyframe = artifact.keyframes[artifact.keyframes.length - 1]!;
		const state = resolveControlSurfaceFromArtifactV2(artifact, lastKeyframe.date);
		expect(state.keyframeA).toBe(lastKeyframe.date);
		expect(state.keyframeB).toBeNull();
		expect(state.t).toBe(0);
	});

	it('resolveControlSurfaceFromArtifactV2 interpolates between bracketing keyframes', () => {
		const a = artifact.keyframes[0]!;
		const b = artifact.keyframes[1]!;
		const midDate = '1939-10-14';
		const state = resolveControlSurfaceFromArtifactV2(artifact, midDate);
		expect(state.keyframeA).toBe(a.date);
		expect(state.keyframeB).toBe(b.date);
		expect(state.t).toBeGreaterThan(0);
		expect(state.t).toBeLessThan(1);
		expect(state.control.length).toBeGreaterThan(0);
	});
});
