/**
 * Visual verification for opt-in war mode.
 * Run: node .verification/war-opt-in-verify.mjs
 */
import { chromium } from 'playwright';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const OUT_DIR = '/home/bob2142/Dev/Projects/Historical Earth/.verification';
const BASE_URL = process.env.BASE_URL || 'http://localhost:5173/';
const RANGE_START = new Date('1600-01-01T00:00:00Z');
const RANGE_END = new Date();

const consoleErrors = [];

function dateToPosition(dateStr) {
	const t = new Date(dateStr + 'T12:00:00Z').getTime();
	const span = RANGE_END.getTime() - RANGE_START.getTime();
	if (span <= 0) return 0;
	return Math.min(1, Math.max(0, (t - RANGE_START.getTime()) / span));
}

function warDateToPosition(dateStr) {
	const from = new Date('1861-04-12T12:00:00Z').getTime();
	const to = new Date('1865-05-26T12:00:00Z').getTime();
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
	await page.waitForTimeout(800);
}

async function screenshot(page, name) {
	const path = join(OUT_DIR, name);
	await page.screenshot({ path, fullPage: false });
	console.log(`Saved ${path}`);
	return path;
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
		if (msg.type() === 'error') consoleErrors.push(msg.text());
	});
	page.on('pageerror', (err) => consoleErrors.push(`PAGE ERROR: ${err.message}`));

	console.log(`Navigating to ${BASE_URL}`);
	await page.goto(BASE_URL, { waitUntil: 'domcontentloaded', timeout: 120_000 });
	await waitForGlobe(page);

	const paths = {};
	const observations = {};

	// 1 — scrub to 1863: no war mode, prompt visible
	const pos1863 = dateToPosition('1863-04-15');
	await setTimelinePosition(page, pos1863);
	await page.waitForTimeout(2500);

	const warTimeline = await page.locator('.timeline--war').isVisible().catch(() => false);
	const warPanel = await page.locator('.war-panel').isVisible().catch(() => false);
	const warPrompt = await page.locator('.war-prompt').isVisible().catch(() => false);

	observations.step1 = { warTimeline, warPanel, warPrompt };
	paths['01-1863-no-war-mode'] = await screenshot(page, 'war-opt-in-01-1863-prompt.png');

	if (warTimeline || warPanel) {
		throw new Error('War mode should not auto-activate when scrubbing to 1863');
	}
	if (!warPrompt) {
		throw new Error('War prompt chip should be visible at 1863');
	}

	// 2 — click prompt → war mode
	await page.locator('.war-prompt__main').click();
	await page.waitForSelector('.timeline--war', { timeout: 15_000 });
	await page.waitForSelector('.war-panel', { timeout: 15_000 });
	await page.waitForTimeout(3500);

	observations.step2 = {
		warTimeline: await page.locator('.timeline--war').isVisible(),
		warPanel: await page.locator('.war-panel').isVisible(),
		warPrompt: await page.locator('.war-prompt').isVisible().catch(() => false)
	};
	paths['02-war-mode-active'] = await screenshot(page, 'war-opt-in-02-war-mode.png');

	// 3 — exit war via timeline button
	await page.getByRole('button', { name: 'Exit war mode' }).first().click();
	await page.waitForTimeout(1500);

	const afterExitTimeline = await page.locator('.timeline--war').isVisible().catch(() => false);
	const afterExitPanel = await page.locator('.war-panel').isVisible().catch(() => false);
	const afterExitPrompt = await page.locator('.war-prompt').isVisible().catch(() => false);

	observations.step3 = {
		warTimeline: afterExitTimeline,
		warPanel: afterExitPanel,
		warPrompt: afterExitPrompt
	};
	paths['03-exited-war'] = await screenshot(page, 'war-opt-in-03-exited.png');

	if (afterExitTimeline || afterExitPanel) {
		throw new Error('War mode should be off after Exit war');
	}

	// 4 — dismiss chip, leave window, re-enter → chip returns
	if (afterExitPrompt) {
		await page.locator('.war-prompt__dismiss').click();
		await page.waitForTimeout(500);
		const dismissedVisible = await page.locator('.war-prompt').isVisible().catch(() => false);
		if (dismissedVisible) throw new Error('Prompt should hide after dismiss');

		await setTimelinePosition(page, dateToPosition('1870-01-01'));
		await page.waitForTimeout(1200);
		await setTimelinePosition(page, pos1863);
		await page.waitForTimeout(1200);

		const chipBack = await page.locator('.war-prompt').isVisible().catch(() => false);
		observations.step4 = { chipBack };
		paths['04-chip-returns'] = await screenshot(page, 'war-opt-in-04-chip-returns.png');

		if (!chipBack) {
			throw new Error('War prompt should return after leaving and re-entering war window');
		}
	} else {
		observations.step4 = { skipped: 'prompt not visible after exit' };
	}

	const filteredErrors = [...new Set(consoleErrors)].filter((e) => {
		const lower = e.toLowerCase();
		if (lower.includes('cors')) return false;
		if (lower.includes('failed to load resource') && lower.includes('tile')) return false;
		if (lower.includes('net::err_')) return false;
		return true;
	});

	await writeFile(
		join(OUT_DIR, 'war-opt-in-metadata.json'),
		JSON.stringify({ paths, observations, consoleErrors: filteredErrors }, null, 2),
		'utf8'
	);

	console.log('War opt-in verification complete.');
	console.log(JSON.stringify({ paths, observations }, null, 2));

	await browser.close();
}

main().catch((err) => {
	console.error(err);
	process.exit(1);
});
