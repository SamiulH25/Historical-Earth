#!/usr/bin/env tsx
/**
 * One-off: sample dominant map colors from map.png for palette.json.
 * Run from repo root: npx tsx scripts/mapimport/fixtures/ww2-europe-1942-political/sample-palette.ts
 */
import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { decodeImageFile, getPixelRgb } from '../../image.js';

const FIXTURE = dirname(fileURLToPath(import.meta.url));
const image = decodeImageFile(join(FIXTURE, 'map.png'));

/** Median RGB in a square window around (cx, cy). */
function medianRgb(cx: number, cy: number, radius = 8): [number, number, number] {
	const rs: number[] = [];
	const gs: number[] = [];
	const bs: number[] = [];
	for (let dy = -radius; dy <= radius; dy++) {
		for (let dx = -radius; dx <= radius; dx++) {
			const x = cx + dx;
			const y = cy + dy;
			if (x < 0 || y < 0 || x >= image.width || y >= image.height) continue;
			const [r, g, b] = getPixelRgb(image, x, y);
			if (r > 248 && g > 248 && b > 248) continue;
			rs.push(r);
			gs.push(g);
			bs.push(b);
		}
	}
	const med = (arr: number[]) => {
		arr.sort((a, b) => a - b);
		return arr[Math.floor(arr.length / 2)] ?? 0;
	};
	return [med(rs), med(gs), med(bs)];
}

// Rough pixel seeds scaled from ww2-europe-1942-colored (3000×3400 → 3840×3615)
const sx = 3840 / 3000;
const sy = 3615 / 3400;
const scale = (px: number, py: number): [number, number] => [
	Math.round(px * sx),
	Math.round(py * sy)
];

const samples: { id: string; pixel: [number, number]; label: string; side: string; countryCode?: string }[] = [
	{ id: 'germany-reich', pixel: scale(1068, 1826), label: 'Germany', side: 'axis', countryCode: 'DE' },
	{ id: 'uk-allies', pixel: scale(357, 1751), label: 'UK / Allies', side: 'allies', countryCode: 'GB' },
	{ id: 'ussr', pixel: scale(2421, 1801), label: 'USSR', side: 'allies', countryCode: 'RU' },
	{ id: 'neutral', pixel: scale(1285, 1241), label: 'Neutral', side: 'neutral' },
	{ id: 'axis-occupied', pixel: scale(900, 2100), label: 'Axis occupied', side: 'axis' },
	{ id: 'axis-allies', pixel: scale(1500, 1100), label: 'Axis allies', side: 'axis' },
	{ id: 'vichy', pixel: scale(550, 2500), label: 'Vichy France', side: 'axis', countryCode: 'VFR' }
];

const regions = samples.map((s) => {
	const rgb = medianRgb(s.pixel[0], s.pixel[1]);
	console.log(`${s.id}: pixel [${s.pixel}] → rgb [${rgb.join(', ')}]`);
	const region: Record<string, unknown> = {
		id: s.id,
		rgb,
		label: s.label,
		side: s.side
	};
	if (s.countryCode) region.countryCode = s.countryCode;
	return region;
});

// Check for a darker axis-occupied variant near Poland/Belarus
const darkOccupied = medianRgb(...scale(1100, 2000), 12);
const occupiedRgb = (regions.find((r) => r.id === 'axis-occupied') as { rgb: number[] }).rgb;
const darkDist =
	(darkOccupied[0] - occupiedRgb[0]) ** 2 +
	(darkOccupied[1] - occupiedRgb[1]) ** 2 +
	(darkOccupied[2] - occupiedRgb[2]) ** 2;
if (darkDist > 40 * 40) {
	console.log(`axis-occupied-dark: rgb [${darkOccupied.join(', ')}]`);
	regions.splice(
		regions.findIndex((r) => r.id === 'axis-occupied') + 1,
		0,
		{
			id: 'axis-occupied-dark',
			rgb: darkOccupied,
			label: 'Axis occupied (dark)',
			side: 'axis'
		}
	);
}

const palette = {
	ignore: ['#ffffff', '#f0f0f0'],
	regions
};

writeFileSync(join(FIXTURE, 'palette.json'), `${JSON.stringify(palette, null, '\t')}\n`);
console.log('Wrote palette.json');
