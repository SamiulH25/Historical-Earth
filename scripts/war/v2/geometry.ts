import type { MultiPolygon, Polygon, Position } from 'geojson';
import type { LonLat } from '../../../src/lib/war/model.js';

export const FRONT_RESAMPLE_COUNT = 128;
export const RING_RESAMPLE_COUNT = 256;

export interface ResampledRing {
	outer: LonLat[];
	holes: LonLat[][];
}

export function haversineKm(a: LonLat, b: LonLat): number {
	const toRad = (deg: number) => (deg * Math.PI) / 180;
	const [lon1, lat1] = a;
	const [lon2, lat2] = b;
	const dLat = toRad(lat2 - lat1);
	const dLon = toRad(lon2 - lon1);
	const s1 = Math.sin(dLat / 2);
	const s2 = Math.sin(dLon / 2);
	const h = s1 * s1 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * s2 * s2;
	return 6371 * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

export function ringArcLengthKm(ring: LonLat[]): number {
	let total = 0;
	for (let i = 0; i < ring.length - 1; i++) {
		total += haversineKm(ring[i]!, ring[i + 1]!);
	}
	return total;
}

export function lineArcLengthKm(line: LonLat[]): number {
	let total = 0;
	for (let i = 0; i < line.length - 1; i++) {
		total += haversineKm(line[i]!, line[i + 1]!);
	}
	return total;
}

/** Northernmost, then westernmost vertex — rotation anchor for closed rings. */
export function canonicalStartIndex(ring: LonLat[]): number {
	let best = 0;
	for (let i = 1; i < ring.length; i++) {
		const [lon, lat] = ring[i]!;
		const [bestLon, bestLat] = ring[best]!;
		if (lat > bestLat + 1e-9) {
			best = i;
			continue;
		}
		if (Math.abs(lat - bestLat) <= 1e-9 && lon < bestLon) {
			best = i;
		}
	}
	return best;
}

export function rotateRing<T>(ring: T[], startIndex: number): T[] {
	if (ring.length === 0) return [];
	const normalized = ((startIndex % ring.length) + ring.length) % ring.length;
	return [...ring.slice(normalized), ...ring.slice(0, normalized)];
}

function interpolateAlongLine(line: LonLat[], targetKm: number): LonLat {
	if (line.length === 0) return [0, 0];
	if (line.length === 1) return [...line[0]!];
	let walked = 0;
	for (let i = 0; i < line.length - 1; i++) {
		const a = line[i]!;
		const b = line[i + 1]!;
		const seg = haversineKm(a, b);
		if (walked + seg >= targetKm || i === line.length - 2) {
			const remain = targetKm - walked;
			const t = seg > 0 ? remain / seg : 0;
			return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
		}
		walked += seg;
	}
	return [...line[line.length - 1]!];
}

/** Even arc-length resampling; first == last for closed rings. */
export function resampleRing(ring: LonLat[], count: number): LonLat[] {
	if (count < 4) throw new Error('Ring resample count must be >= 4');
	if (ring.length < 3) {
		const fill = ring[0] ?? [0, 0];
		return Array.from({ length: count }, () => [...fill] as LonLat);
	}

	const closed =
		ring[0]![0] === ring[ring.length - 1]![0] && ring[0]![1] === ring[ring.length - 1]![1]
			? ring
			: [...ring, ring[0]!];

	const open = closed.slice(0, -1);
	const total = ringArcLengthKm([...open, open[0]!]);
	const step = total / count;
	const samples: LonLat[] = [];
	for (let i = 0; i < count; i++) {
		samples.push(interpolateAlongLine([...open, open[0]!], i * step));
	}
	samples.push([...samples[0]!]);
	return samples;
}

/** Even arc-length resampling for open polylines. */
export function resampleLine(line: LonLat[], count: number): LonLat[] {
	if (count < 2) throw new Error('Line resample count must be >= 2');
	if (line.length < 2) {
		const fill = line[0] ?? [0, 0];
		return Array.from({ length: count }, () => [...fill] as LonLat);
	}
	const total = lineArcLengthKm(line);
	if (total === 0) {
		const fill = line[0]!;
		return Array.from({ length: count }, () => [...fill] as LonLat);
	}
	const step = total / (count - 1);
	const samples: LonLat[] = [];
	for (let i = 0; i < count; i++) {
		samples.push(interpolateAlongLine(line, i * step));
	}
	return samples;
}

export function canonicalLineStartIndex(line: LonLat[], bboxNw: LonLat): number {
	let best = 0;
	let bestDist = Number.POSITIVE_INFINITY;
	for (let i = 0; i < line.length; i++) {
		const d = haversineKm(line[i]!, bboxNw);
		if (d < bestDist) {
			bestDist = d;
			best = i;
		}
	}
	return best;
}

export function sumSquaredDistance(a: LonLat[], b: LonLat[]): number {
	const len = Math.min(a.length, b.length);
	let sum = 0;
	for (let i = 0; i < len; i++) {
		const dx = a[i]![0] - b[i]![0];
		const dy = a[i]![1] - b[i]![1];
		sum += dx * dx + dy * dy;
	}
	return sum;
}

/** Rotate `b` to minimize summed squared vertex distance against fixed `a`. */
export function alignVertexCorrespondence(a: LonLat[], b: LonLat[]): LonLat[] {
	if (a.length === 0 || b.length === 0) return b;
	if (a.length !== b.length) return b;
	let bestOffset = 0;
	let bestScore = Number.POSITIVE_INFINITY;
	for (let offset = 0; offset < b.length; offset++) {
		const rotated = rotateRing(b, offset);
		const score = sumSquaredDistance(a, rotated);
		if (score < bestScore) {
			bestScore = score;
			bestOffset = offset;
		}
	}
	return rotateRing(b, bestOffset);
}

export function positionsToLonLat(ring: Position[]): LonLat[] {
	return ring.map((p) => [p[0]!, p[1]!] as LonLat);
}

export function lonLatToPositions(ring: LonLat[]): Position[] {
	return ring.map(([lon, lat]) => [lon, lat]);
}

export function extractRings(geometry: Polygon | MultiPolygon): { outer: LonLat[]; holes: LonLat[][] }[] {
	if (geometry.type === 'Polygon') {
		const [outer, ...holes] = geometry.coordinates;
		if (!outer || outer.length < 4) return [];
		return [{ outer: positionsToLonLat(outer), holes: holes.filter(Boolean).map(positionsToLonLat) }];
	}
	const result: { outer: LonLat[]; holes: LonLat[][] }[] = [];
	for (const poly of geometry.coordinates) {
		const [outer, ...holes] = poly;
		if (!outer || outer.length < 4) continue;
		result.push({ outer: positionsToLonLat(outer), holes: holes.filter(Boolean).map(positionsToLonLat) });
	}
	return result;
}

export function resamplePolygonRings(
	geometry: Polygon | MultiPolygon,
	count: number,
	bboxNw: LonLat
): ResampledRing[] {
	return extractRings(geometry).map(({ outer, holes }) => {
		const rotated = rotateRing(outer, canonicalStartIndex(outer));
		const resampledOuter = resampleRing(rotated, count);
		const resampledHoles = holes.map((hole) => {
			const rotatedHole = rotateRing(hole, canonicalStartIndex(hole));
			return resampleRing(rotatedHole, count);
		});
		return { outer: resampledOuter, holes: resampledHoles };
	});
}

export function resampleFrontLine(line: LonLat[], count: number, bboxNw: LonLat): LonLat[] {
	const start = canonicalLineStartIndex(line, bboxNw);
	const oriented = rotateRing(line, start);
	const forward = resampleLine(oriented, count);
	const reversed = resampleLine([...oriented].reverse(), count);
	return sumSquaredDistance(forward, reversed) <= sumSquaredDistance(forward, forward)
		? forward
		: reversed;
}
