/**
 * Visual verification for historical flag assets — zero /flags/ 404s.
 * Run: node .verification/flags-verify.mjs
 */
import { chromium } from 'playwright';
import { mkdir, writeFile, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { spawn } from 'node:child_process';

const ROOT = '/home/bob2142/Dev/Projects/Historical Earth';
const OUT_DIR = join(ROOT, '.verification/flags');
const LOG_PATH = join(OUT_DIR, 'dev-server.log');
const BASE_URL = process.env.BASE_URL || 'http://localhost:5173/';
const RANGE_START = new Date('1600-01-01T00:00:00Z');
const RANGE_END = new Date();

const FLAG_DATES = [
	{ date: '1900-06-15', name: '1900-europe-kingdoms', note: 'hu/gr/ro kingdom flags' },
	{ date: '1935-01-01', name: '1935-ir-eg', note: 'ir-pahlavi, eg-kingdom' },
	{ date: '1956-10-23', name: '1956-hu', note: 'hu-1956 revolutionary flag' },
	{ date: '1970-06-01', name: '1970-junta-derg-communist', note: 'gr-junta, et-derg, ro-communist' },
	{ date: '1965-01-01', name: '1965-eg-arab', note: 'eg-arab UAR era' },
	{ date: '1997-09-01', name: '1997-af-taliban', note: 'af-taliban-1996' }
];

function dateToPosition(dateStr) {
	const t = new Date(dateStr + 'T12:00:00Z').getTime();
	const span = RANGE_END.getTime() - RANGE_START.getTime();
	if (span <= 0) return 0;
	return Math.min(1, Math.max(0, (t - RANGE_START.getTime()) / span));
}

async function waitForGlobe(page) {
	await page.waitForSelector('canvas.maplibregl-canvas', { timeout: 120_000 });
	await page.waitForFunction(
		() => {
			const c = document.querySelector('canvas.maplibregl-canvas');
			return c && c.width > 0 && c.height > 0;
		},
		{ timeout: 60_000 }
	);
	await page.waitForLoadState('networkidle', { timeout: 120_000 }).catch(() => {});
	await page.waitForTimeout(4000);
}

async function setTimelinePosition(page, position) {
	const slider = page.locator('.timeline__slider');
	await slider.waitFor({ state: 'visible' });
	await slider.evaluate((el, pos) => {
		el.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
		el.value = String(pos);
		el.dispatchEvent(new Event('input', { bubbles: true }));
		el.dispatchEvent(new PointerEvent('pointerup', { bubbles: true }));
	}, position);
	await page.waitForTimeout(1200);
}

async function screenshot(page, name) {
	const path = join(OUT_DIR, `${name}.png`);
	await page.screenshot({ path, fullPage: false });
	console.log(`Saved ${path}`);
	return path;
}

function startDevServer() {
	return new Promise((resolve, reject) => {
		const child = spawn('npm', ['run', 'dev'], {
			cwd: ROOT,
			stdio: ['ignore', 'pipe', 'pipe'],
			env: { ...process.env, FORCE_COLOR: '0' }
		});

		let log = '';
		const onData = (chunk) => {
			log += chunk.toString();
		};
		child.stdout.on('data', onData);
		child.stderr.on('data', onData);

		const deadline = Date.now() + 90_000;
		const poll = () => {
			if (log.includes('Local:') || log.includes('localhost:5173')) {
				resolve({ child, getLog: () => log });
				return;
			}
			if (Date.now() > deadline) {
				child.kill('SIGTERM');
				reject(new Error('Dev server failed to start within 90s'));
				return;
			}
			setTimeout(poll, 500);
		};
		child.on('error', reject);
		poll();
	});
}

async function main() {
	await mkdir(OUT_DIR, { recursive: true });

	const useExternal = Boolean(process.env.BASE_URL);
	let dev = null;
	if (!useExternal) {
		console.log('Starting dev server...');
		dev = await startDevServer();
	}

	const browser = await chromium.launch({ headless: true });
	const context = await browser.newContext({
		viewport: { width: 1920, height: 1080 },
		deviceScaleFactor: 1
	});
	const page = await context.newPage();

	const flag404s = [];
	page.on('response', (response) => {
		const url = response.url();
		if (url.includes('/flags/') && response.status() === 404) {
			flag404s.push(url);
		}
	});

	console.log(`Navigating to ${BASE_URL}`);
	await page.goto(BASE_URL, { waitUntil: 'domcontentloaded', timeout: 120_000 });
	await waitForGlobe(page);

	const screenshots = {};
	for (const { date, name, note } of FLAG_DATES) {
		const pos = dateToPosition(date);
		console.log(`Scrubbing to ${date} (${note}) position=${pos.toFixed(4)}`);
		await setTimelinePosition(page, pos);
		await page.waitForTimeout(2500);
		screenshots[name] = await screenshot(page, name);
	}

	await browser.close();

	if (dev) {
		dev.child.kill('SIGTERM');
		await new Promise((r) => setTimeout(r, 1000));
		const log = dev.getLog();
		await writeFile(LOG_PATH, log, 'utf8');

		const log404s = [...log.matchAll(/GET\s+\/flags\/[^\s]+\s+404/g)].map((m) => m[0]);
		const uniqueLog404s = [...new Set(log404s)];

		const results = {
			flag404NetworkCount: flag404s.length,
			flag404NetworkUrls: [...new Set(flag404s)],
			flag404LogCount: log404s.length,
			flag404LogUnique: uniqueLog404s,
			screenshots,
			pass: flag404s.length === 0 && log404s.length === 0
		};

		await writeFile(join(OUT_DIR, 'results.json'), JSON.stringify(results, null, 2), 'utf8');
		console.log('\n=== Flag 404 verification ===');
		console.log(`Network /flags/ 404s: ${flag404s.length}`);
		console.log(`Dev log /flags/ 404s: ${log404s.length}`);
		console.log(`PASS: ${results.pass}`);

		if (!results.pass) {
			process.exit(1);
		}
	} else {
		const results = {
			flag404NetworkCount: flag404s.length,
			flag404NetworkUrls: [...new Set(flag404s)],
			screenshots,
			pass: flag404s.length === 0
		};
		await writeFile(join(OUT_DIR, 'results.json'), JSON.stringify(results, null, 2), 'utf8');
		if (!results.pass) process.exit(1);
	}
}

main().catch((err) => {
	console.error(err);
	process.exit(1);
});
