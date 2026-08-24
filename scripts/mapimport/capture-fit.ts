#!/usr/bin/env node
/**
 * Headless validation: load the MapLibre fit-check page in Chromium and
 * capture a screenshot of the extracted polygon over the real basemap.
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
const page = await browser.newPage({ viewport: { width: 1200, height: 900 } });

page.on('console', (msg) => console.log('[console]', msg.type(), msg.text()));
page.on('pageerror', (err) => console.log('[pageerror]', err.message));

const url = 'http://localhost:8200/validate-fit.html';
await page.goto(url, { waitUntil: 'networkidle', timeout: 120_000 });
await page.waitForTimeout(3000);

// wait for the map 'load' + extracted layer + basemap tiles
try {
	await page.waitForFunction(
		() => {
			const el = document.getElementById('status');
			return el && el.textContent && el.textContent.startsWith('extracted polygon');
		},
		{ timeout: 60_000 }
	);
} catch {
	const text = await page.textContent('#status');
	console.log('status text:', JSON.stringify(text));
	throw new Error('status never became ready');
}
await page.waitForTimeout(8000); // let satellite tiles settle

const status = await page.textContent('#status');
console.log('status:', status.trim());

const shot = join(SHOT_DIR, 'fit-basemap.png');
await page.screenshot({ path: shot });
console.log('screenshot:', shot);

// also grab a zoomed-in view of the polygon
await page.evaluate(() => {
	// @ts-expect-error window map
	window.map?.jumpTo({ center: [14.5, 47.3], zoom: 7 });
});
await page.waitForTimeout(6000);
const shotZoom = join(SHOT_DIR, 'fit-basemap-zoom.png');
await page.screenshot({ path: shotZoom });
console.log('screenshot:', shotZoom);

await browser.close();
