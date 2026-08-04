/**
 * Visual verification script for Historical Earth overhaul.
 * Run: node .verification/visual-verify.mjs
 */
import { chromium } from 'playwright';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const OUT_DIR = '/home/bob2142/Dev/Projects/Historical Earth/.verification';
const BASE_URL = process.env.BASE_URL || 'http://localhost:5173/';
const RANGE_START = new Date('1600-01-01T00:00:00Z');
const RANGE_END = new Date(); // matches TIME_RANGE_END (today)
const WAR_FROM = '1861-04-12';
const WAR_TO = '1865-05-26';

const consoleErrors = [];

function dateToPosition(dateStr) {
	const t = new Date(dateStr + 'T12:00:00Z').getTime();
	const span = RANGE_END.getTime() - RANGE_START.getTime();
	if (span <= 0) return 0;
	return Math.min(1, Math.max(0, (t - RANGE_START.getTime()) / span));
}

function warDateToPosition(dateStr) {
	const from = new Date(WAR_FROM + 'T12:00:00Z').getTime();
	const to = new Date(WAR_TO + 'T12:00:00Z').getTime();
	const t = new Date(dateStr + 'T12:00:00Z').getTime();
	if (to <= from) return 0;
	return Math.min(1, Math.max(0, (t - from) / (to - from)));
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
	// sql.js + border snapshot load
	await page.waitForLoadState('networkidle', { timeout: 120_000 }).catch(() => {});
	await page.waitForTimeout(4000);
}

async function readDisplayDate(page) {
	const el = page.locator('.date-display__value');
	await el.waitFor({ state: 'visible', timeout: 30_000 });
	return (await el.textContent())?.trim() ?? '';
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
	await page.waitForTimeout(800);
}

async function clickSliderAtFraction(page, fraction) {
	const slider = page.locator('.timeline__slider');
	const box = await slider.boundingBox();
	if (!box) throw new Error('slider bbox missing');
	const x = box.x + box.width * fraction;
	const y = box.y + box.height / 2;
	await page.mouse.click(x, y);
	await page.waitForTimeout(800);
}

async function stepForward(page, times = 1) {
	const btn = page.getByRole('button', { name: 'Step forward' });
	for (let i = 0; i < times; i++) {
		await btn.click();
		await page.waitForTimeout(120);
	}
}

async function stepBackward(page, times = 1) {
	const btn = page.getByRole('button', { name: 'Step backward' });
	for (let i = 0; i < times; i++) {
		await btn.click();
		await page.waitForTimeout(120);
	}
}

async function screenshot(page, name) {
	const path = join(OUT_DIR, name);
	await page.screenshot({ path, fullPage: false });
	console.log(`Saved ${path}`);
	return path;
}

async function zoomCanvas(page, deltaY, times = 8) {
	const canvas = page.locator('canvas.maplibregl-canvas');
	const box = await canvas.boundingBox();
	if (!box) throw new Error('canvas bbox missing');
	const cx = box.x + box.width * 0.55;
	const cy = box.y + box.height * 0.45;
	await page.mouse.move(cx, cy);
	for (let i = 0; i < times; i++) {
		await page.mouse.wheel(0, deltaY);
		await page.waitForTimeout(150);
	}
	await page.waitForTimeout(1500);
}

async function waitForWarMode(page, timeoutMs = 30_000) {
	await page.waitForSelector('.timeline--war', { timeout: timeoutMs });
	await page.waitForSelector('.war-panel', { timeout: timeoutMs });
}

async function main() {
	await mkdir(OUT_DIR, { recursive: true });

	const browser = await chromium.launch({ headless: true });
	const context = await browser.newContext({
		viewport: { width: 1920, height: 1080 },
		deviceScaleFactor: 1
	});
	const page = await context.newPage();

	page.on('console', (msg) => {
		if (msg.type() === 'error') {
			const text = msg.text();
			consoleErrors.push(text);
		}
	});
	page.on('pageerror', (err) => {
		consoleErrors.push(`PAGE ERROR: ${err.message}`);
	});

	console.log(`Navigating to ${BASE_URL}`);
	await page.goto(BASE_URL, { waitUntil: 'domcontentloaded', timeout: 120_000 });
	await waitForGlobe(page);

	// 01 — default world view
	const paths = {};
	paths['01'] = await screenshot(page, '01-world.png');

	// Navigate to ~April 1863 (Civil War) on full timeline
	const pos1863 = dateToPosition('1863-04-15');
	console.log(`Scrubbing to April 1863 (full-timeline position ${pos1863.toFixed(4)})`);
	await setTimelinePosition(page, pos1863);
	await page.waitForTimeout(3500); // camera fly ~2200ms
	await waitForWarMode(page);

	const dateWar = await readDisplayDate(page);
	console.log(`War entry date display: ${dateWar}`);
	paths['02'] = await screenshot(page, '02-war-entry.png');

	// 03 — later war date ~1864 (war-clamped slider)
	const pos1864War = warDateToPosition('1864-06-01');
	await setTimelinePosition(page, pos1864War);
	await page.waitForTimeout(2500);
	const dateLate = await readDisplayDate(page);
	console.log(`Late war date display: ${dateLate}`);
	paths['03'] = await screenshot(page, '03-war-late.png');

	// 04 — border crossfade around 1863-05-01
	await setTimelinePosition(page, warDateToPosition('1863-04-24'));
	await page.waitForTimeout(2000);
	// Step backward from current snapped position to approach 1863-05-01 from before
	for (let i = 0; i < 30; i++) {
		const d = await readDisplayDate(page);
		if (d.includes('April 1863') || d.includes('April')) break;
		await stepBackward(page, 1);
	}
	// Now step forward across boundary with rapid frames
	paths['04a'] = await screenshot(page, '04a-borders-transition.png');
	await stepForward(page, 1);
	await page.waitForTimeout(80);
	paths['04b'] = await screenshot(page, '04b-borders-transition.png');
	await page.waitForTimeout(175); // mid 350ms crossfade
	paths['04c'] = await screenshot(page, '04c-borders-transition.png');
	await page.waitForTimeout(400);

	// 05 — zoom into eastern theater for minor battle dots
	await setTimelinePosition(page, warDateToPosition('1863-07-01'));
	await page.waitForTimeout(2500);
	// Pan toward Virginia (east coast) then zoom in
	const canvas = page.locator('canvas.maplibregl-canvas');
	const cbox = await canvas.boundingBox();
	if (cbox) {
		const cx = cbox.x + cbox.width * 0.62;
		const cy = cbox.y + cbox.height * 0.42;
		await page.mouse.move(cx, cy);
		await page.mouse.down();
		await page.mouse.move(cx - 180, cy + 40, { steps: 12 });
		await page.mouse.up();
		await page.waitForTimeout(800);
	}
	await zoomCanvas(page, -450, 14);
	paths['05'] = await screenshot(page, '05-zoom-battles.png');

	// 06 — post-war exit (1870): fresh load avoids war-clamped slider
	await page.goto(BASE_URL, { waitUntil: 'domcontentloaded', timeout: 120_000 });
	await waitForGlobe(page);
	const pos1870 = dateToPosition('1870-01-01');
	await setTimelinePosition(page, pos1870);
	await page.waitForTimeout(2500);
	// War panel should be gone
	const warPanelVisible = await page.locator('.war-panel').isVisible().catch(() => false);
	const warTimeline = await page.locator('.timeline--war').isVisible().catch(() => false);
	console.log(`Post-war: panel=${warPanelVisible}, warTimeline=${warTimeline}`);
	const datePost = await readDisplayDate(page);
	console.log(`Post-war date display: ${datePost}`);
	paths['06'] = await screenshot(page, '06-post-war.png');

	// Write console log
	const filteredErrors = [...new Set(consoleErrors)].filter((e) => {
		const lower = e.toLowerCase();
		if (lower.includes('cors')) return false;
		if (lower.includes('failed to load resource') && lower.includes('tile')) return false;
		if (lower.includes('net::err_')) return false;
		return true;
	});

	await writeFile(
		join(OUT_DIR, 'console-errors.txt'),
		filteredErrors.length ? filteredErrors.join('\n\n') : '(no significant console errors)',
		'utf8'
	);

	await writeFile(
		join(OUT_DIR, 'run-metadata.json'),
		JSON.stringify(
			{
				baseUrl: BASE_URL,
				screenshots: paths,
				dates: { warEntry: dateWar, warLate: dateLate, postWar: datePost },
				warPanelVisibleAfterExit: warPanelVisible,
				warTimelineAfterExit: warTimeline,
				consoleErrorCount: filteredErrors.length,
				consoleErrors: filteredErrors
			},
			null,
			2
		),
		'utf8'
	);

	console.log('Verification complete.');
	console.log(JSON.stringify(paths, null, 2));
	if (filteredErrors.length) {
		console.log('Console errors:', filteredErrors);
	}

	await browser.close();
}

main().catch((err) => {
	console.error(err);
	process.exit(1);
});
