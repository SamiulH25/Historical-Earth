import type { WarTheaterArtifact } from '../../../src/lib/war/model.js';

/** Round coordinates to reduce artifact size (~11 m precision at equator). */
export const COORD_PRECISION = 4;

export function roundCoord(value: number): number {
	const factor = 10 ** COORD_PRECISION;
	return Math.round(value * factor) / factor;
}

export function roundLonLat(coord: [number, number]): [number, number] {
	return [roundCoord(coord[0]), roundCoord(coord[1])];
}

function roundDeep(value: unknown): unknown {
	if (Array.isArray(value)) {
		if (value.length === 2 && typeof value[0] === 'number' && typeof value[1] === 'number') {
			return roundLonLat(value as [number, number]);
		}
		return value.map(roundDeep);
	}
	if (value && typeof value === 'object') {
		const out: Record<string, unknown> = {};
		for (const [key, child] of Object.entries(value)) {
			out[key] = roundDeep(child);
		}
		return out;
	}
	return value;
}

/** Compact, coordinate-rounded artifact suitable for JSON serialization. */
export function serializeWarTheaterArtifact(artifact: WarTheaterArtifact): WarTheaterArtifact {
	return roundDeep(artifact) as WarTheaterArtifact;
}

export function artifactToJson(artifact: WarTheaterArtifact): string {
	return JSON.stringify(serializeWarTheaterArtifact(artifact));
}
