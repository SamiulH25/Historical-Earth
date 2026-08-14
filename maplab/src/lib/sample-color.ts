export interface PaletteSwatch {
	id: string;
	rgb: [number, number, number];
}

export function rgbToHex(r: number, g: number, b: number): string {
	return `#${[r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('')}`;
}

export function nearestPaletteRegion(
	r: number,
	g: number,
	b: number,
	regions: PaletteSwatch[]
): { id: string; distSq: number } | null {
	if (regions.length === 0) return null;
	let bestId = regions[0]!.id;
	let best = Infinity;
	for (const region of regions) {
		const dr = r - region.rgb[0];
		const dg = g - region.rgb[1];
		const db = b - region.rgb[2];
		const distSq = dr * dr + dg * dg + db * db;
		if (distSq < best) {
			best = distSq;
			bestId = region.id;
		}
	}
	return { id: bestId, distSq: best };
}

export function formatSampleLine(hex: string, regionId: string | null): string {
	return regionId ? `Sample: ${hex} → ${regionId}` : `Sample: ${hex}`;
}

export function paletteSnippet(id: string, rgb: [number, number, number]): string {
	return JSON.stringify({ id, rgb, label: id }, null, 2);
}
