/**
 * Verify global timeline can step into short war windows (Austro-Prussian 1866).
 * Run: node .verification/global-war-granularity-verify.mjs
 */
import { chromium } from 'playwright';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';

const ROOT = '/home/bob2142/Dev/Projects/Historical Earth';
const OUT_DIR = join(ROOT, '.verification');
const BASE_URL = process.env.BASE_URL || 'http://localhost:5173/';
const RANGE_START = new Date('1600-01-01T00:00:00Z');
const RANGE_END = new Date();

function dateToPosition(dateStr) {
	const t = new Date(dateStr + 'T12:00:00Z').getTime();
	const span = RANGE_END.getTime() - RANGE_START.getTime();
	if (span <= 0) return 0;
	return Math.min(1, Math.max(0, (t - RANGE_START.getTime()) / span));
}

async function readActiveDate(page) {
	return page.evaluate(() => {
		const perfDate = globalThis.__HE_PERF__?.getSnapshot?.()?.requestedDate;
		if (perfDate) return perfDate;
		return document.querySelector('.date-display__value')?.getAttribute('datetime') ?? null;
	});
}

async function stepBackward(page) {
	await page.getByRole('button', { name: 'Step backward' }).click();
	await page.waitForTimeout(300);
}

async function stepToOnOrBefore(page, targetDate) {
	for (let i = 0; i < 80; i++) {
		const current = await readActiveDate(page);
		if (!current) break;
		if (current <= targetDate) return current;
		await stepBackward(page);
	}
	return readActiveDate(page);
}

async function stepToOnOrAfter(page, targetDate) {
	for (let i = 0; i < 80; i++) {
		const current = await readActiveDate(page);
		if (!current) break;
		if (current >= targetDate) return current;
		await stepForward(page);
	}
	return readActiveDate(page);
}

async function clickSliderAtFraction(page, fraction) {
	const slider = page.locator('.timeline__slider');
	const box = await slider.boundingBox();
	if (!box) throw new Error('slider bbox missing');
	await page.mouse.click(box.x + box.width * fraction, box.y + box.height / 2);
	await page.waitForTimeout(1000);
}

async function stepForward(page) {
	await page.getByRole('button', { name: 'Step forward' }).click();
	await page.waitForTimeout(400);
}

async function getWarPromptText(page) {
	const el = page.locator('.war-prompt__name');
	if (!(await el.isVisible().catch(() => false))) return null;
	return el.textContent();
}

async function main() {
	await mkdir(OUT_DIR, { recursive: true });
	const browser = await chromium.launch({ headless: true });
	const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
	const results = { checks: {} };

	try {
		await page.goto(BASE_URL, { waitUntil: 'domcontentloaded', timeout: 60_000 });
		await page.waitForSelector('canvas.maplibregl-canvas', { timeout: 60_000 });
		await page.waitForSelector('.timeline__slider', { timeout: 60_000 });
		await page.waitForTimeout(5000);

		await clickSliderAtFraction(page, dateToPosition('1866-07-01'));
		await page.waitForTimeout(1500);
		await stepToOnOrBefore(page, '1866-06-01');
		results.startDate = await readActiveDate(page);

		let steppedDate = results.startDate;
		for (let i = 0; i < 5; i++) {
			if (steppedDate && steppedDate >= '1866-06-14' && steppedDate <= '1866-08-23') break;
			await stepForward(page);
			steppedDate = await readActiveDate(page);
		}
		results.afterStepping = steppedDate;
		results.checks.reachesWarWindow =
			!!steppedDate && steppedDate >= '1866-06-14' && steppedDate <= '1866-08-23';

		await stepToOnOrAfter(page, '1866-07-01');
		await page.waitForTimeout(1000);
		results.midWarDate = await readActiveDate(page);
		results.warPrompt = await getWarPromptText(page);
		results.checks.apwPrompt =
			/austro-prussian/i.test(results.warPrompt ?? '') &&
			!/italian unification/i.test(results.warPrompt ?? '');

		results.screenshot = join(OUT_DIR, 'FIX-1866-austro-prussian.png');
		await page.screenshot({ path: results.screenshot, fullPage: false });

		results.pass = results.checks.reachesWarWindow && results.checks.apwPrompt;
		console.log(JSON.stringify(results, null, 2));
		process.exit(results.pass ? 0 : 1);
	} catch (error) {
		results.error = String(error);
		results.pass = false;
		console.error(error);
		process.exit(1);
	} finally {
		await browser.close();
	}
}

main();
