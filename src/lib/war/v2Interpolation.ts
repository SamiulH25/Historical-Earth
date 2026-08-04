import { parseISO } from 'date-fns';
import type {
	LonLat,
	WarControlArea,
	WarFront,
	WarKeyframe,
	WarTheaterArtifact
} from './model';
import { lerpSamples } from './theaterMorph';

export interface InterpolatedControlArea {
	id: string;
	side: string;
	rings: LonLat[][];
	holes?: LonLat[][];
	opacity: number;
}

export interface InterpolatedFront {
	id: string;
	sides: [string, string];
	samples: LonLat[];
	opacity: number;
}

export interface ControlSurfaceStateV2 {
	warId: string;
	date: string;
	keyframeA: string | null;
	keyframeB: string | null;
	t: number;
	control: InterpolatedControlArea[];
	fronts: InterpolatedFront[];
}

export interface KeyframeBracket {
	indexA: number;
	indexB: number | null;
	t: number;
}

function lerpScalar(a: number, b: number, t: number): number {
	return a + (b - a) * t;
}

function lerpLon(a: number, b: number, t: number): number {
	let delta = b - a;
	if (delta > 180) delta -= 360;
	if (delta < -180) delta += 360;
	return a + delta * t;
}

function lerpLonLat(a: LonLat, b: LonLat, t: number): LonLat {
	return [lerpLon(a[0], b[0], t), lerpScalar(a[1], b[1], t)];
}

function lerpSampleRing(a: LonLat[], b: LonLat[], t: number): LonLat[] {
	return lerpSamples(a, b, t);
}

function lerpRings(a: LonLat[][], b: LonLat[][], t: number): LonLat[][] {
	const count = Math.min(a.length, b.length);
	const out = new Array<LonLat[]>(count);
	for (let i = 0; i < count; i++) {
		out[i] = lerpSampleRing(a[i]!, b[i]!, t);
	}
	return out;
}

function lerpControlArea(
	a: WarControlArea,
	b: WarControlArea,
	t: number
): Pick<InterpolatedControlArea, 'rings' | 'holes'> {
	return {
		rings: lerpRings(a.rings, b.rings, t),
		holes:
			a.holes && b.holes && a.holes.length === b.holes.length
				? lerpRings(a.holes, b.holes, t)
				: undefined
	};
}

function lerpFront(a: WarFront, b: WarFront, t: number): LonLat[] {
	return lerpSampleRing(a.samples, b.samples, t);
}

/** Find bracketing keyframes and interpolation factor for a date. */
export function findKeyframeBracketV2(
	keyframes: WarKeyframe[],
	date: string
): KeyframeBracket {
	if (!keyframes.length) {
		return { indexA: 0, indexB: null, t: 0 };
	}

	if (date < keyframes[0]!.date) {
		return { indexA: 0, indexB: null, t: 0 };
	}

	const lastIndex = keyframes.length - 1;
	if (date >= keyframes[lastIndex]!.date) {
		return { indexA: lastIndex, indexB: null, t: 0 };
	}

	for (let i = 0; i < lastIndex; i++) {
		const aDate = keyframes[i]!.date;
		const bDate = keyframes[i + 1]!.date;
		if (date >= aDate && date < bDate) {
			const aMs = parseISO(aDate).getTime();
			const bMs = parseISO(bDate).getTime();
			const targetMs = parseISO(date).getTime();
			const span = bMs - aMs;
			const t = span > 0 ? (targetMs - aMs) / span : 0;
			return { indexA: i, indexB: i + 1, t };
		}
	}

	return { indexA: lastIndex, indexB: null, t: 0 };
}

function controlAreaToInterpolated(
	area: WarControlArea,
	opacity: number
): InterpolatedControlArea {
	return {
		id: area.id,
		side: area.side,
		rings: area.rings,
		holes: area.holes,
		opacity
	};
}

function frontToInterpolated(front: WarFront, opacity: number): InterpolatedFront {
	return {
		id: front.id,
		sides: front.sides,
		samples: front.samples,
		opacity
	};
}

/**
 * Resolve interpolated control surface from a v2 artifact at an arbitrary date.
 * Runtime layer should load the artifact and call this — no fetch logic here.
 */
export function resolveControlSurfaceFromArtifactV2(
	artifact: WarTheaterArtifact,
	date: string
): ControlSurfaceStateV2 {
	const { indexA, indexB, t } = findKeyframeBracketV2(artifact.keyframes, date);
	const keyframeA = artifact.keyframes[indexA]!;
	const keyframeADate = keyframeA.date;
	const keyframeBDate = indexB !== null ? artifact.keyframes[indexB]!.date : null;

	if (indexB === null) {
		return {
			warId: artifact.warId,
			date,
			keyframeA: keyframeADate,
			keyframeB: null,
			t: 0,
			control: keyframeA.control.map((area) => controlAreaToInterpolated(area, 1)),
			fronts: keyframeA.fronts.map((front) => frontToInterpolated(front, 1))
		};
	}

	const keyframeB = artifact.keyframes[indexB]!;
	const morphControl = keyframeA.morph?.control ?? {};
	const morphFronts = keyframeA.morph?.fronts ?? {};
	const morphTargetControlIds = new Set(Object.values(morphControl));
	const morphTargetFrontIds = new Set(Object.values(morphFronts));

	const controlByIdB = new Map(keyframeB.control.map((area) => [area.id, area]));
	const frontByIdB = new Map(keyframeB.fronts.map((front) => [front.id, front]));

	const control: InterpolatedControlArea[] = [];
	const fronts: InterpolatedFront[] = [];

	for (const areaA of keyframeA.control) {
		const targetId = morphControl[areaA.id];
		if (targetId) {
			const areaB = controlByIdB.get(targetId);
			if (areaB) {
				const geometry = lerpControlArea(areaA, areaB, t);
				control.push({
					id: areaA.id,
					side: areaA.side,
					...geometry,
					opacity: 1
				});
				continue;
			}
		}
		control.push(controlAreaToInterpolated(areaA, 1 - t));
	}

	for (const areaB of keyframeB.control) {
		if (morphTargetControlIds.has(areaB.id)) continue;
		control.push(controlAreaToInterpolated(areaB, t));
	}

	for (const frontA of keyframeA.fronts) {
		const targetId = morphFronts[frontA.id];
		if (targetId) {
			const frontB = frontByIdB.get(targetId);
			if (frontB) {
				fronts.push({
					id: frontA.id,
					sides: frontA.sides,
					samples: lerpFront(frontA, frontB, t),
					opacity: 1
				});
				continue;
			}
		}
		fronts.push(frontToInterpolated(frontA, 1 - t));
	}

	for (const frontB of keyframeB.fronts) {
		if (morphTargetFrontIds.has(frontB.id)) continue;
		fronts.push(frontToInterpolated(frontB, t));
	}

	return {
		warId: artifact.warId,
		date,
		keyframeA: keyframeADate,
		keyframeB: keyframeBDate,
		t,
		control,
		fronts
	};
}

/** Active border patch for a date, if any keyframe declares one at the bracket snap point. */
export function activeBorderPatchV2(
	artifact: WarTheaterArtifact,
	date: string
): WarKeyframe['borderPatch'] | undefined {
	const { indexA } = findKeyframeBracketV2(artifact.keyframes, date);
	return artifact.keyframes[indexA]?.borderPatch;
}
