#!/usr/bin/env node
/**
 * Capture the USSR extraction over the MapLibre basemap (with the v2
 * pipeline's RU polygon overlaid in green for comparison).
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
const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });

page.on('console', (msg) => {
	if (msg.type() === 'error' && !msg.text().includes('favicon')) console.log('[console]', msg.text().slice(0, 140));
});
page.on('pageerror', (err) => console.log('[pageerror]', err.message));

const url = 'http://localhost:8200/ussr.html';
await page.goto(url, { waitUntil: 'networkidle', timeout: 120_000 });
await page.waitForTimeout(4000);

try {
	await page.waitForFunction(
		() => {
			const el = document.getElementById('status');
			return el && el.textContent && el.textContent.startsWith('USSR extracted');
		},
		{ timeout: 60_000 }
	);
} catch {
	const text = await page.textContent('#status');
	console.log('status text:', JSON.stringify(text));
	throw new Error('status never became ready');
}

await page.waitForTimeout(8000);
console.log('status:', (await page.textContent('#status')).trim());

const shot = join(SHOT_DIR, 'ussr-fit-basemap.png');
await page.screenshot({ path: shot });
console.log('screenshot:', shot);

await browser.close();
