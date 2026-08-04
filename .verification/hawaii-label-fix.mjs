/**
 * Verify mainland US is not labeled "Kingdom/Kongldom of Hawaii" around 1810.
 */
import { chromium } from 'playwright';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';

const OUT_DIR = '/home/bob2142/Dev/Projects/Historical Earth/.verification';
const SCREENSHOT = join(OUT_DIR, 'hawaii-label-fix.png');
const BASE_URL = process.env.BASE_URL || 'http://localhost:5173/';
const RANGE_START = new Date('1600-01-01T00:00:00Z').getTime();
const RANGE_END = Date.now();

function dateToPosition(dateStr) {
	const t = new Date(`${dateStr}T12:00:00Z`).getTime();
	const span = RANGE_END - RANGE_START;
	return Math.min(1, Math.max(0, (t - RANGE_START) / span));
}

async function waitForGlobe(page) {
	await page.waitForSelector('canvas.maplibregl-canvas', { timeout: 120_000 });
	await page.waitForFunction(
		() => (globalThis.__HE_MAP__?.querySourceFeatures('borders')?.length ?? 0) > 0,
		{ timeout: 60_000 }
	);
}

async function scrubToDate(page, dateStr) {
	const pos = dateToPosition(dateStr);
	await page.locator('.timeline__slider').evaluate((el, p) => {
		el.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
		el.value = String(p);
		el.dispatchEvent(new Event('input', { bubbles: true }));
		el.dispatchEvent(new PointerEvent('pointerup', { bubbles: true }));
	}, pos);
	await page.waitForTimeout(2500);
}

async function readUsLabel(page) {
	return page.evaluate(() => {
		const map = globalThis.__HE_MAP__;
		const feats = map?.querySourceFeatures('borders') ?? [];
		const us = feats.find((f) => f.properties?.countryCode === 'US');
		const hawaiiMislabel = feats.find((f) => /hawai/i.test(String(f.properties?.name ?? '')));
		return {
			displayDate: document.querySelector('.date-display__value')?.textContent?.trim() ?? '',
			usName: us?.properties?.name ?? null,
			usPolity: us?.properties?.polity ?? null,
			usLeader: us?.properties?.leaderName ?? null,
			hawaiiMislabelName: hawaiiMislabel?.properties?.name ?? null
		};
	});
}

async function main() {
	await mkdir(OUT_DIR, { recursive: true });

	const browser = await chromium.launch({ headless: true });
	const page = await browser.newPage({ viewport: { width: 1400, height: 900 } });

	await page.goto(BASE_URL, { waitUntil: 'domcontentloaded' });
	await waitForGlobe(page);

	await scrubToDate(page, '1810-06-01');

	const canvas = page.locator('canvas.maplibregl-canvas');
	const box = await canvas.boundingBox();
	if (box) {
		await page.mouse.click(box.x + box.width * 0.35, box.y + box.height * 0.45);
		await page.waitForTimeout(1200);
	}

	const state = await readUsLabel(page);
	await page.screenshot({ path: SCREENSHOT, fullPage: false });

	console.log(JSON.stringify({ screenshot: SCREENSHOT, ...state }, null, 2));

	await browser.close();

	if (state.hawaiiMislabelName) {
		throw new Error(`Still found Hawaii mislabel: ${state.hawaiiMislabelName}`);
	}
	if (!state.usName || !/United States/i.test(state.usName)) {
		throw new Error(`Expected United States label, got: ${state.usName}`);
	}
}

main().catch((err) => {
	console.error(err);
	process.exit(1);
});
