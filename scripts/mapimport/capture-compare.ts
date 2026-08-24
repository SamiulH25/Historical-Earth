#!/usr/bin/env node
/**
 * Capture my USSR extraction vs the real Russia border (Natural Earth),
 * at several zooms, over the MapLibre satellite basemap.
 */
import { chromium } from 'playwright-core';
import { mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const SHOT_DIR = join(__dirname, 'fixtures', 'puller-synthetic');
mkdirSync(SHOT_DIR, { recursive: true });

const browser = await chromium.launch({
	headless: false,
	args: [
		'--enable-unsafe-swiftshader',
		'--ignore-gpu-blocklist',
		'--disable-gpu-sandbox',
		'--use-gl=angle',
		'--use-angle=swiftshader'
	]
});
const page = await browser.newPage({ viewport: { width: 1400, height: 950 } });
page.on('pageerror', (err) => console.log('[pageerror]', err.message));

await page.goto('http://localhost:8200/compare.html', { waitUntil: 'networkidle', timeout: 120_000 });
try {
	await page.waitForFunction(
		() => {
			const el = document.getElementById('status');
			return el && el.textContent && el.textContent.startsWith('YELLOW');
		},
		{ timeout: 60_000 }
	);
} catch {
	console.log('status:', JSON.stringify(await page.textContent('#status')));
	throw new Error('page did not become ready');
}
await page.waitForTimeout(9000);
console.log('status:', (await page.textContent('#status')).trim());

// wide view
await page.screenshot({ path: join(SHOT_DIR, 'compare-wide.png') });

// zoom into the western Russia / Finland border (where the extraction edge is)
await page.evaluate(() => {
	// @ts-expect-error window.map
	window.map?.jumpTo({ center: [33, 62], zoom: 5.2 });
});
await page.waitForTimeout(7000);
await page.screenshot({ path: join(SHOT_DIR, 'compare-west.png') });

// zoom into the Ukraine/Russia border region
await page.evaluate(() => {
	// @ts-expect-error window.map
	window.map?.jumpTo({ center: [37, 50], zoom: 5 });
});
await page.waitForTimeout(7000);
await page.screenshot({ path: join(SHOT_DIR, 'compare-south.png') });

console.log('screenshots written');
await browser.close();
