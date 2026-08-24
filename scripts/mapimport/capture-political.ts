#!/usr/bin/env node
/**
 * Capture the political-map USSR overlay for a quick render sanity check.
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
page.on('pageerror', (err) => console.log('[pageerror]', err.message));

await page.goto('http://localhost:8200/political.html', { waitUntil: 'networkidle', timeout: 120_000 });
try {
	await page.waitForFunction(
		() => {
			const el = document.getElementById('status');
			return el && el.textContent && el.textContent.startsWith('USSR');
		},
		{ timeout: 60_000 }
	);
} catch {
	console.log('status:', JSON.stringify(await page.textContent('#status')));
	throw new Error('page did not become ready');
}
await page.waitForTimeout(8000);
console.log('status:', (await page.textContent('#status')).trim());
const shot = join(SHOT_DIR, 'political-fit-basemap.png');
await page.screenshot({ path: shot });
console.log('screenshot:', shot);
await browser.close();
