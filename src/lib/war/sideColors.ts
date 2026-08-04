import type { MapEntity } from '$lib/layers/types';
import type { WarTheaterArtifact } from './model';

const FALLBACK_SIDE_COLOR = '#8a8f98';

/** Build a side-id → color map from artifact sides, then war belligerents. */
export function buildSideColorLookup(
	warId: string,
	artifact?: WarTheaterArtifact | null,
	war?: MapEntity | null
): Map<string, string> {
	const colors = new Map<string, string>();

	if (artifact) {
		for (const side of artifact.sides) {
			colors.set(`${warId}:${side.id}`, side.color);
		}
	}

	const belligerents = war?.card.war?.belligerents ?? [];
	for (const belligerent of belligerents) {
		const key = `${warId}:${belligerent.side}`;
		if (!colors.has(key)) {
			colors.set(key, belligerent.color);
		}
	}

	return colors;
}

export function resolveSideColor(
	sideColors: Map<string, string>,
	warId: string,
	side: string
): string {
	return sideColors.get(`${warId}:${side}`) ?? FALLBACK_SIDE_COLOR;
}

export function resolveFrontColor(
	sideColors: Map<string, string>,
	warId: string,
	sides: [string, string]
): string {
	const [sideA, sideB] = sides;
	const colorA = sideColors.get(`${warId}:${sideA}`);
	const colorB = sideColors.get(`${warId}:${sideB}`);
	if (colorA && colorB) return colorA;
	return colorA ?? colorB ?? FALLBACK_SIDE_COLOR;
}
