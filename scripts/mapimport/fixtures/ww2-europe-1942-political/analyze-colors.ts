#!/usr/bin/env tsx
/**
 * Cluster dominant non-background colors from map.png.
 */
import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { decodeImageFile } from '../../image.js';

const FIXTURE = dirname(fileURLToPath(import.meta.url));
const image = decodeImageFile(join(FIXTURE, 'map.png'));

// Count quantized colors (bucket by 4)
const counts = new Map<string, { rgb: [number, number, number]; n: number }>();
for (let y = 0; y < image.height; y++) {
	for (let x = 0; x < image.width; x++) {
		const idx = (y * image.width + x) * 4;
		const r = image.data[idx]!;
		const g = image.data[idx + 1]!;
		const b = image.data[idx + 2]!;
		if (r > 248 && g > 248 && b > 248) continue;
		if (r > 240 && g > 240 && b > 240) continue; // near-white
		const qr = Math.round(r / 4) * 4;
		const qg = Math.round(g / 4) * 4;
		const qb = Math.round(b / 4) * 4;
		const key = `${qr},${qg},${qb}`;
		const e = counts.get(key);
		if (e) e.n++;
		else counts.set(key, { rgb: [qr, qg, qb], n: 1 });
	}
}

const sorted = [...counts.values()].sort((a, b) => b.n - a.n);
console.log('Top 30 colors by pixel count:');
for (const c of sorted.slice(0, 30)) {
	const pct = ((c.n / (image.width * image.height)) * 100).toFixed(2);
	console.log(`  [${c.rgb.join(', ')}]  ${c.n} px (${pct}%)`);
}

// Merge nearby colors into clusters
const clusters: { rgb: [number, number, number]; n: number }[] = [];
for (const c of sorted) {
	let merged = false;
	for (const cl of clusters) {
		const dr = c.rgb[0] - cl.rgb[0];
		const dg = c.rgb[1] - cl.rgb[1];
		const db = c.rgb[2] - cl.rgb[2];
		if (dr * dr + dg * dg + db * db < 35 * 35) {
			const total = cl.n + c.n;
			cl.rgb = [
				Math.round((cl.rgb[0] * cl.n + c.rgb[0] * c.n) / total),
				Math.round((cl.rgb[1] * cl.n + c.rgb[1] * c.n) / total),
				Math.round((cl.rgb[2] * cl.n + c.rgb[2] * c.n) / total)
			] as [number, number, number];
			cl.n = total;
			merged = true;
			break;
		}
	}
	if (!merged) clusters.push({ rgb: [...c.rgb] as [number, number, number], n: c.n });
}

console.log('\nMerged clusters (top 15):');
clusters.sort((a, b) => b.n - a.n);
for (const c of clusters.slice(0, 15)) {
	const pct = ((c.n / (image.width * image.height)) * 100).toFixed(2);
	console.log(`  [${c.rgb.join(', ')}]  ${c.n} px (${pct}%)`);
}
