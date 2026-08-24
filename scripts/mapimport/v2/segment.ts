import { getPixelRgb, type DecodedImage } from '../image.js';
import type { PaletteFile, PaletteRegion } from './types.js';

export interface SegmentStats {
	/** Pixels left unlabeled (borders, text, margins, hatches). */
	unlabeled: number;
	/** Total pixels in crop. */
	total: number;
	/** Large unmapped fill colors discovered far from every palette entry. */
	unmappedFills: { rgb: [number, number, number]; pixels: number }[];
}

export interface SegmentResult {
	labels: Uint16Array;
	width: number;
	height: number;
	regionByLabel: Map<number, PaletteRegion>;
	stats: SegmentStats;
}

function hexToRgb(hex: string): [number, number, number] {
	const n = parseInt(hex.slice(1), 16);
	return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function srgbToLinear(c: number): number {
	const s = c / 255;
	return s <= 0.04045 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
}

const SRGB_LINEAR = new Float64Array(256);
for (let i = 0; i < 256; i++) {
	SRGB_LINEAR[i] = srgbToLinear(i);
}

/** sRGB 0–255 → CIE Lab D65. Integer byte inputs hit a precomputed LUT. */
export function rgbToLab(r: number, g: number, b: number): [number, number, number] {
	const rl = Number.isInteger(r) && r >= 0 && r <= 255 ? SRGB_LINEAR[r]! : srgbToLinear(r);
	const gl = Number.isInteger(g) && g >= 0 && g <= 255 ? SRGB_LINEAR[g]! : srgbToLinear(g);
	const bl = Number.isInteger(b) && b >= 0 && b <= 255 ? SRGB_LINEAR[b]! : srgbToLinear(b);
	const x = rl * 0.4124564 + gl * 0.3575761 + bl * 0.1804375;
	const y = rl * 0.2126729 + gl * 0.7151522 + bl * 0.072175;
	const z = rl * 0.0193339 + gl * 0.119192 + bl * 0.9503041;
	const xn = x / 0.95047;
	const yn = y / 1;
	const zn = z / 1.08883;
	const f = (t: number) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
	const fx = f(xn);
	const fy = f(yn);
	const fz = f(zn);
	return [116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz)];
}

function fLab(t: number): number {
	return t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116;
}

function labIntoRep(out: Float64Array, o: number, r: number, g: number, b: number): void {
	const rl = SRGB_LINEAR[r]!;
	const gl = SRGB_LINEAR[g]!;
	const bl = SRGB_LINEAR[b]!;
	const x = rl * 0.4124564 + gl * 0.3575761 + bl * 0.1804375;
	const y = rl * 0.2126729 + gl * 0.7151522 + bl * 0.072175;
	const z = rl * 0.0193339 + gl * 0.119192 + bl * 0.9503041;
	const fy = fLab(y);
	out[o] = 116 * fy - 16;
	out[o + 1] = 500 * (fLab(x / 0.95047) - fy);
	out[o + 2] = 200 * (fy - fLab(z / 1.08883));
}

export function deltaE(a: [number, number, number], b: [number, number, number]): number {
	return Math.sqrt(distSq3(a[0], a[1], a[2], b[0], b[1], b[2]));
}

function distSq3(
	a1: number,
	a2: number,
	a3: number,
	b1: number,
	b2: number,
	b3: number
): number {
	const d1 = a1 - b1;
	const d2 = a2 - b2;
	const d3 = a3 - b3;
	return d1 * d1 + d2 * d2 + d3 * d3;
}

/** 3×3 majority filter — removes salt-and-pepper noise from palette segmentation. */
export function cleanupSegmentLabels(
	labels: Uint16Array,
	width: number,
	height: number,
	minVotes = 5
): Uint16Array {
	const out = new Uint16Array(labels.length);
	for (let y = 0; y < height; y++) {
		for (let x = 0; x < width; x++) {
			const idx = y * width + x;
			const center = labels[idx]!;
			if (center === 0 || x === 0 || y === 0 || x === width - 1 || y === height - 1) {
				out[idx] = center;
				continue;
			}

			const counts = new Map<number, number>();
			for (let dy = -1; dy <= 1; dy++) {
				for (let dx = -1; dx <= 1; dx++) {
					const v = labels[(y + dy) * width + (x + dx)]!;
					if (v > 0) counts.set(v, (counts.get(v) ?? 0) + 1);
				}
			}

			let best = center;
			let bestCount = 0;
			for (const [label, count] of counts) {
				if (count > bestCount) {
					bestCount = count;
					best = label;
				}
			}
			out[idx] = bestCount >= minVotes ? best : center;
		}
	}
	return out;
}

function erodeLabels(labels: Uint16Array, width: number, height: number, radius: number): Uint16Array {
	if (radius <= 0) return labels;
	const out = new Uint16Array(labels.length);
	for (let y = 0; y < height; y++) {
		for (let x = 0; x < width; x++) {
			const idx = y * width + x;
			const center = labels[idx]!;
			if (center === 0) continue;
			let keep = true;
			for (let dy = -radius; dy <= radius && keep; dy++) {
				for (let dx = -radius; dx <= radius; dx++) {
					const nx = x + dx;
					const ny = y + dy;
					if (nx < 0 || ny < 0 || nx >= width || ny >= height) {
						keep = false;
						break;
					}
					if (labels[ny * width + nx] !== center) {
						keep = false;
						break;
					}
				}
			}
			if (keep) out[idx] = center;
		}
	}
	return out;
}

function dilateLabels(labels: Uint16Array, width: number, height: number, radius: number): Uint16Array {
	if (radius <= 0) return labels;
	const out = labels.slice();
	for (let y = 0; y < height; y++) {
		for (let x = 0; x < width; x++) {
			const center = labels[y * width + x]!;
			if (center === 0) continue;
			for (let dy = -radius; dy <= radius; dy++) {
				for (let dx = -radius; dx <= radius; dx++) {
					const nx = x + dx;
					const ny = y + dy;
					if (nx < 0 || ny < 0 || nx >= width || ny >= height) continue;
					const nidx = ny * width + nx;
					if (out[nidx] === 0) out[nidx] = center;
				}
			}
		}
	}
	return out;
}

export function morphOpenClose(
	labels: Uint16Array,
	width: number,
	height: number,
	openRadius: number,
	closeRadius: number
): Uint16Array {
	let out = labels;
	if (openRadius > 0) {
		out = dilateLabels(erodeLabels(out, width, height, openRadius), width, height, openRadius);
	}
	if (closeRadius > 0) {
		out = erodeLabels(dilateLabels(out, width, height, closeRadius), width, height, closeRadius);
	}
	return out;
}

/**
 * Segmentation by seeded region growing.
 *
 * Pixels matching a palette entry within its seed radius seed their label; labels
 * then flood outward as a simultaneous wavefront through locally-smooth color.
 * White/black border strokes and text are steep gradients and are never crossed,
 * so internal borders survive as unlabeled separators. Running per-region means
 * tolerate slow shade drift across large fills. All thresholds operate uniformly
 * in the chosen color space (Euclidean RGB distance, or CIE Lab Delta E).
 */
export function segmentByPalette(
	image: DecodedImage,
	crop: { x: number; y: number; width: number; height: number },
	palette: PaletteFile,
	opts: {
		cleanup?: boolean;
		colorSpace?: 'rgb' | 'lab';
		morphOpenRadius?: number;
		morphCloseRadius?: number;
		/** Max color-space distance for a pixel to seed its palette label (default 12). */
		seedDist?: number;
		/** Max distance from the region's running mean to absorb a pixel (default 26). */
		growDist?: number;
		/** Max neighbor-to-neighbor color step for flood expansion (default 14). */
		flowDist?: number;
	} = {}
): SegmentResult {
	const { width, height } = crop;
	const labels = new Uint16Array(width * height);
	const regionByLabel = new Map<number, PaletteRegion>();
	for (let i = 0; i < palette.regions.length; i++) {
		regionByLabel.set(i + 1, palette.regions[i]!);
	}
	const useLab = opts.colorSpace !== 'rgb';
	const seedDist = opts.seedDist ?? 12;
	const growDist = opts.growDist ?? 26;
	const flowDist = opts.flowDist ?? 14;

	const ignoreColors = palette.ignore.map(hexToRgb);

	const total = width * height;
	// Every pixel lives once in `reps` — raw bytes or Lab, per color space — so all
	// distance checks below are plain Euclidean without repeated conversion.
	const reps = new Float64Array(total * 3);
	for (let ly = 0; ly < height; ly++) {
		for (let lx = 0; lx < width; lx++) {
			const [r, g, b] = getPixelRgb(image, crop.x + lx, crop.y + ly);
			const o = (ly * width + lx) * 3;
			if (useLab) {
				labIntoRep(reps, o, r, g, b);
			} else {
				reps[o] = r;
				reps[o + 1] = g;
				reps[o + 2] = b;
			}
		}
	}


	const whiteRep = useLab ? rgbToLab(255, 255, 255) : ([255, 255, 255] as [number, number, number]);
	const blackRep = useLab ? rgbToLab(10, 10, 10) : ([10, 10, 10] as [number, number, number]);
	const hasBlackRegion = palette.regions.some(
		(region) => region.rgb[0] <= 40 && region.rgb[1] <= 40 && region.rgb[2] <= 40
	);

	// One barrier sweep up front: near-white margins, black strokes/text (when no
	// palette region claims black), and palette ignore colors. Squared thresholds,
	// no per-pixel allocation.
	const ignoreReps = ignoreColors.map(([ir, ig, ib]) => (useLab ? rgbToLab(ir, ig, ib) : [ir, ig, ib]));
	const whiteR = useLab ? rgbToLab(255, 255, 255) : [255, 255, 255];
	const blackR = useLab ? rgbToLab(10, 10, 10) : [10, 10, 10];
	const WHITE_DIST_SQ = 36;
	const BLACK_DIST_SQ = 144;
	const IGNORE_DIST_SQ = 121;
	const barriers = new Uint8Array(total);
	for (let idx = 0; idx < total; idx++) {
		const o = idx * 3;
		const r0 = reps[o]!;
		const r1 = reps[o + 1]!;
		const r2 = reps[o + 2]!;
		if (distSq3(r0, r1, r2, whiteR[0]!, whiteR[1]!, whiteR[2]!) < WHITE_DIST_SQ) {
			barriers[idx] = 1;
			continue;
		}
		if (!hasBlackRegion && distSq3(r0, r1, r2, blackR[0]!, blackR[1]!, blackR[2]!) < BLACK_DIST_SQ) {
			barriers[idx] = 1;
			continue;
		}
		for (const rep of ignoreReps) {
			if (distSq3(r0, r1, r2, rep[0]!, rep[1]!, rep[2]!) < IGNORE_DIST_SQ) {
				barriers[idx] = 1;
				break;
			}
		}
	}

	// Explicit palette thresholds are a region's full acceptance radius and
	// override the default; unset entries fall back to the tight seedDist.
	const seedCapSq = palette.regions.map((region) => {
		if (!useLab && region.maxDistSq != null) return region.maxDistSq;
		if (useLab && region.maxLabDist != null) return region.maxLabDist * region.maxLabDist;
		return seedDist * seedDist;
	});
	const paletteReps = palette.regions.map((region) =>
		useLab ? rgbToLab(region.rgb[0], region.rgb[1], region.rgb[2]) : ([...region.rgb] as [number, number, number])
	);

	// Pass 1 — seed pixels that closely match a palette entry.
	const sums = new Float64Array(palette.regions.length * 3);
	const counts = new Float64Array(palette.regions.length);
	const queue: number[] = [];
	let head = 0;
	for (let idx = 0; idx < total; idx++) {
		if (barriers[idx] === 1) continue;
		const o = idx * 3;
		let best = 0;
		let bestDistSq = Infinity;
		for (let i = 0; i < paletteReps.length; i++) {
			const p = paletteReps[i]!;
			const dSq = distSq3(reps[o]!, reps[o + 1]!, reps[o + 2]!, p[0], p[1], p[2]);
			if (dSq < bestDistSq) {
				bestDistSq = dSq;
				best = i + 1;
			}
		}
		if (best === 0 || bestDistSq > seedCapSq[best - 1]!) continue;
		labels[idx] = best;
		const bi = (best - 1) * 3;
		sums[bi] += reps[o]!;
		sums[bi + 1] += reps[o + 1]!;
		sums[bi + 2] += reps[o + 2]!;
		counts[best - 1]! += 1;
		queue.push(idx);
	}

	// Pass 2 — simultaneous wavefront flood through locally-smooth color.
	const means = new Float64Array(palette.regions.length * 3);
	for (let i = 0; i < palette.regions.length; i++) {
		const n = Math.max(counts[i]!, 1);
		means[i * 3] = sums[i * 3]! / n;
		means[i * 3 + 1] = sums[i * 3 + 1]! / n;
		means[i * 3 + 2] = sums[i * 3 + 2]! / n;
	}
	const growDistSq = growDist * growDist;
	const flowDistSq = flowDist * flowDist;
	const neigh: number[] = [];
	while (head < queue.length) {
		const idx = queue[head++]!;
		const label = labels[idx]!;
		const x = idx % width;
		const y = (idx / width) | 0;
		neigh.length = 0;
		if (x > 0) neigh.push(idx - 1);
		if (x < width - 1) neigh.push(idx + 1);
		if (y > 0) neigh.push(idx - width);
		if (y < height - 1) neigh.push(idx + width);
		const io = idx * 3;
		const bi = (label - 1) * 3;
		for (const nIdx of neigh) {
			if (labels[nIdx] !== 0) continue;
			if (barriers[nIdx] === 1) continue;
			const no = nIdx * 3;
			if (distSq3(reps[no]!, reps[no + 1]!, reps[no + 2]!, means[bi]!, means[bi + 1]!, means[bi + 2]!) > growDistSq) {
				continue;
			}
			if (distSq3(reps[no]!, reps[no + 1]!, reps[no + 2]!, reps[io]!, reps[io + 1]!, reps[io + 2]!) > flowDistSq) {
				continue;
			}
			labels[nIdx] = label;
			means[bi]! += reps[no]!;
			means[bi + 1]! += reps[no + 1]!;
			means[bi + 2]! += reps[no + 2]!;
			counts[label - 1]! += 1;
			queue.push(nIdx);
		}
	}
	let finalLabels: Uint16Array = labels;
	let unlabeled = 0;
	for (let i = 0; i < total; i++) {
		if (labels[i] === 0) unlabeled++;
	}

	if ((opts.morphOpenRadius ?? 0) > 0 || (opts.morphCloseRadius ?? 0) > 0) {
		finalLabels = morphOpenClose(
			finalLabels,
			width,
			height,
			opts.morphOpenRadius ?? 0,
			opts.morphCloseRadius ?? 0
		);
	}
	if (opts.cleanup === true) {
		finalLabels = cleanupSegmentLabels(finalLabels, width, height);
	}

	return {
		labels: finalLabels,
		width,
		height,
		regionByLabel,
		stats: {
			unlabeled,
			total,
			unmappedFills: discoverUnmappedFills(labels, reps, total, useLab, paletteReps)
		}
	};
}

/**
 * Histogram unlabeled pixels in coarse buckets of the active color space; report
 * bucket peaks lying far from every palette entry so curators can extend palettes
 * with evidence instead of guesswork.
 */
function discoverUnmappedFills(
	labels: Uint16Array,
	reps: Float64Array,
	total: number,
	useLab: boolean,
	paletteReps: [number, number, number][]
): { rgb: [number, number, number]; pixels: number }[] {
	const BUCKETS = 8;
	const bucketCount = BUCKETS * BUCKETS * BUCKETS;
	const hist = new Float64Array(bucketCount);
	const sums = new Float64Array(bucketCount * 3);
	for (let idx = 0; idx < total; idx++) {
		if (labels[idx] !== 0) continue;
		const o = idx * 3;
		let b1: number;
		let b2: number;
		let b3: number;
		if (useLab) {
			b1 = Math.min(BUCKETS - 1, Math.max(0, Math.floor((reps[o]! / 100) * BUCKETS)));
			b2 = Math.min(BUCKETS - 1, Math.max(0, Math.floor(((reps[o + 1]! + 128) / 256) * BUCKETS)));
			b3 = Math.min(BUCKETS - 1, Math.max(0, Math.floor(((reps[o + 2]! + 128) / 256) * BUCKETS)));
		} else {
			b1 = Math.min(BUCKETS - 1, Math.floor((reps[o]! / 256) * BUCKETS));
			b2 = Math.min(BUCKETS - 1, Math.floor((reps[o + 1]! / 256) * BUCKETS));
			b3 = Math.min(BUCKETS - 1, Math.floor((reps[o + 2]! / 256) * BUCKETS));
		}
		const key = (b1 * BUCKETS + b2) * BUCKETS + b3;
		hist[key]! += 1;
		sums[key * 3]! += reps[o]!;
		sums[key * 3 + 1]! += reps[o + 1]!;
		sums[key * 3 + 2]! += reps[o + 2]!;
	}

	const threshold = total * 0.005;
	const found: { rgb: [number, number, number]; pixels: number }[] = [];
	for (let key = 0; key < bucketCount; key++) {
		if (hist[key]! < threshold) continue;
		let rgb: [number, number, number];
		if (useLab) {
			const L = (sums[key * 3]! / hist[key]!);
			const a = (sums[key * 3 + 1]! / hist[key]!);
			const bb = (sums[key * 3 + 2]! / hist[key]!);
			rgb = labToRgbApprox(L, a, bb);
		} else {
			rgb = [
				Math.round(sums[key * 3]! / hist[key]!),
				Math.round(sums[key * 3 + 1]! / hist[key]!),
				Math.round(sums[key * 3 + 2]! / hist[key]!)
			];
		}
		const rep = useLab ? rgbToLab(rgb[0], rgb[1], rgb[2]) : rgb;
		const nearPalette = paletteReps.some((p) => distSq3(rep[0], rep[1], rep[2], p[0], p[1], p[2]) < 30 * 30);
		if (!nearPalette) found.push({ rgb, pixels: hist[key]! });
	}
	found.sort((a, b) => b.pixels - a.pixels);
	return found.slice(0, 8);
}

/** Inverse Lab (D65) → sRGB, clamped; good enough for reporting swatches. */
function labToRgbApprox(L: number, a: number, b: number): [number, number, number] {
	const fy = (L + 16) / 116;
	const fx = fy + a / 500;
	const fz = fy - b / 200;
	const inv = (t: number) => (t > 0.206893 ? t * t * t : (t - 16 / 116) / 7.787);
	const xn = inv(fx);
	const yn = inv(fy);
	const zn = inv(fz);
	const rl = 3.2404542 * xn - 1.5371385 * yn - 0.4985314 * zn;
	const gl = -0.969266 * xn + 1.8760108 * yn + 0.041556 * zn;
	const bl = 0.0556434 * xn - 0.2040259 * yn + 1.0572252 * zn;
	const toSrgb = (c: number) => {
		const v = c <= 0.0031308 ? 12.92 * c : 1.055 * Math.pow(c, 1 / 2.4) - 0.055;
		return Math.max(0, Math.min(255, Math.round(v * 255)));
	};
	return [toSrgb(rl), toSrgb(gl), toSrgb(bl)];
}
