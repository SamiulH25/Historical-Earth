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

export function segmentByPalette(
	image: DecodedImage,
	crop: { x: number; y: number; width: number; height: number },
	palette: PaletteFile
): SegmentResult {
	const { width, height } = crop;
	const labels = new Uint16Array(width * height);
	const regionByLabel = new Map<number, PaletteRegion>();
	const ignore = palette.ignore.map(hexToRgb);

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

			let best = 0;
			let bestDist = Infinity;
			for (let i = 0; i < palette.regions.length; i++) {
				const d = colorDist(r, g, b, palette.regions[i]!.rgb);
				if (d < bestDist) {
					bestDist = d;
					best = i + 1;
				}
			}
			labels[idx] = best;
		}
	}

	return { labels, width, height, regionByLabel };
}
