import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, it, expect, beforeAll } from 'vitest';
import { parseWarTheaterArtifact } from '$lib/schemas/warTheater';
import type { WarTheaterArtifact } from './model';
import { activeBorderPatchV2, findKeyframeBracketV2, resolveControlSurfaceFromArtifactV2 } from './v2Interpolation';

const WW2_ARTIFACT_PATH = join(
	dirname(fileURLToPath(import.meta.url)),
	'../../../static/data/war-theaters/v2/war-ww2.json'
);

describe('v2Interpolation', () => {
	let artifact: WarTheaterArtifact;

	beforeAll(() => {
		artifact = parseWarTheaterArtifact(JSON.parse(readFileSync(WW2_ARTIFACT_PATH, 'utf8')));
	});

	it('findKeyframeBracketV2 brackets mid-range dates', () => {
		const bracket = findKeyframeBracketV2(artifact.keyframes, '1939-10-14');
		expect(bracket.indexB).not.toBeNull();
		expect(bracket.t).toBeGreaterThan(0);
		expect(bracket.t).toBeLessThan(1);
	});

	it('resolveControlSurfaceFromArtifactV2 snaps to terminal keyframe', () => {
		const last = artifact.keyframes[artifact.keyframes.length - 1]!;
		const state = resolveControlSurfaceFromArtifactV2(artifact, last.date);
		expect(state.keyframeB).toBeNull();
		expect(state.control.length).toBeGreaterThan(0);
	});

	it('activeBorderPatchV2 returns patch from bracket keyframe', () => {
		const keyframeWithPatch = artifact.keyframes.find((kf) => kf.borderPatch);
		expect(keyframeWithPatch).toBeDefined();
		const patch = activeBorderPatchV2(artifact, keyframeWithPatch!.date);
		expect(patch?.mode).toBe('supersede');
		expect(patch?.snapshotDates.length).toBeGreaterThan(0);
	});
});
