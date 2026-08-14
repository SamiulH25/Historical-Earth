import { getPixelRgb, type DecodedImage } from '../image.js';
import type { PaletteFile, PaletteRegion } from './types.js';

export interface SegmentResult {
	labels: Uint16Array;
	width: number;
	height: number;
	regionByLabel: Map<number, PaletteRegion>;
}

function hexToRgb(hex: string): [number, number, number] {
	const n = parseInt(hex.slice(1), 16);
	return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function srgbToLinear(c: number): number {
	const s = c / 255;
	return s <= 0.04045 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
}

/** sRGB 0–255 → CIE Lab D65. */
export function rgbToLab(r: number, g: number, b: number): [number, number, number] {
	const rl = srgbToLinear(r);
	const gl = srgbToLinear(g);
	const bl = srgbToLinear(b);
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

export function deltaE(a: [number, number, number], b: [number, number, number]): number {
	const dL = a[0] - b[0];
	const da = a[1] - b[1];
	const db = a[2] - b[2];
	return Math.sqrt(dL * dL + da * da + db * db);
}

const DEFAULT_MAX_DIST_SQ = 55 * 55;

function colorDist(
	r: number,
	g: number,
	b: number,
	rgb: [number, number, number]
): number {
	const dr = r - rgb[0];
	const dg = g - rgb[1];
	const db = b - rgb[2];
	return dr * dr + dg * dg + db * db;
}

function isIgnored(
	r: number,
	g: number,
	b: number,
	ignore: [number, number, number][]
): boolean {
	if (r > 248 && g > 248 && b > 248) return true;
	for (const [ir, ig, ib] of ignore) {
		if (colorDist(r, g, b, [ir, ig, ib]) < 120) return true;
	}
	return false;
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

export function segmentByPalette(
	image: DecodedImage,
	crop: { x: number; y: number; width: number; height: number },
	palette: PaletteFile,
	opts: {
		cleanup?: boolean;
		colorSpace?: 'rgb' | 'lab';
		morphOpenRadius?: number;
		morphCloseRadius?: number;
	} = {}
): SegmentResult {
	const { width, height } = crop;
	const labels = new Uint16Array(width * height);
	const regionByLabel = new Map<number, PaletteRegion>();
	const ignore = palette.ignore.map(hexToRgb);
	const maxDistByIndex = palette.regions.map((r) => r.maxDistSq ?? DEFAULT_MAX_DIST_SQ);
	const labByIndex = palette.regions.map((r) => rgbToLab(...r.rgb));

	for (let i = 0; i < palette.regions.length; i++) {
		regionByLabel.set(i + 1, palette.regions[i]!);
	}

	for (let ly = 0; ly < height; ly++) {
		for (let lx = 0; lx < width; lx++) {
			const x = crop.x + lx;
			const y = crop.y + ly;
			const [r, g, b] = getPixelRgb(image, x, y);
			const idx = ly * width + lx;

			if (isIgnored(r, g, b, ignore)) {
				labels[idx] = 0;
				continue;
			}

			if (opts.colorSpace === 'lab') {
				const lab = rgbToLab(r, g, b);
				let best = 0;
				let bestDist = Infinity;
				for (let i = 0; i < palette.regions.length; i++) {
					const d = deltaE(lab, labByIndex[i]!);
					if (d < bestDist) {
						bestDist = d;
						best = i + 1;
					}
				}
				const threshold = best > 0 ? (palette.regions[best - 1]!.maxLabDist ?? 18) : 18;
				labels[idx] = bestDist <= threshold ? best : 0;
			} else {
				let best = 0;
				let bestDist = Infinity;
				for (let i = 0; i < palette.regions.length; i++) {
					const d = colorDist(r, g, b, palette.regions[i]!.rgb);
					if (d < bestDist) {
						bestDist = d;
						best = i + 1;
					}
				}
				const threshold = best > 0 ? maxDistByIndex[best - 1]! : DEFAULT_MAX_DIST_SQ;
				labels[idx] = bestDist <= threshold ? best : 0;
			}
		}
	}

	const opened = morphOpenClose(
		labels,
		width,
		height,
		opts.morphOpenRadius ?? 0,
		opts.morphCloseRadius ?? 0
	);
	const finalLabels = opts.cleanup !== false ? cleanupSegmentLabels(opened, width, height) : opened;

	return { labels: finalLabels, width, height, regionByLabel };
}
