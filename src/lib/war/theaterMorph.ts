import type { LonLat } from './theaterTypes';

/** Linear interpolation between two resampled coordinate arrays (runtime morph helper). */
export function lerpSamples(a: LonLat[], b: LonLat[], t: number): LonLat[] {
	if (a.length !== b.length) {
		throw new Error(`Sample length mismatch: ${a.length} vs ${b.length}`);
	}
	const clamped = Math.min(1, Math.max(0, t));
	return a.map(([lonA, latA], index) => {
		const [lonB, latB] = b[index]!;
		return [lonA + (lonB - lonA) * clamped, latA + (latB - latA) * clamped] as LonLat;
	});
}
