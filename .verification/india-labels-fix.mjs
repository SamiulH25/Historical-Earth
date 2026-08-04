/**
 * Verify India sub-national labels are separated around 1820.
 */
import { chromium } from 'playwright';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';

const OUT_DIR = '/home/bob2142/Dev/Projects/Historical Earth/.verification';
const SCREENSHOT = join(OUT_DIR, 'india-labels-fix.png');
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
	const slider = page.locator('.timeline__slider');
	const box = await slider.boundingBox();
	if (!box) throw new Error('Timeline slider not found');

	const pos = dateToPosition(dateStr);
	const x = box.x + box.width * pos;
	const y = box.y + box.height / 2;
	await page.mouse.click(x, y);

	await page.waitForFunction(
		() => globalThis.__HE_PERF__?.getSnapshot()?.displayQuality === 'full',
		{ timeout: 60_000 }
	);
	await page.waitForTimeout(1500);
}

async function readIndiaLabels(page) {
	return page.evaluate(() => {
		const map = globalThis.__HE_MAP__;
		const labelFeats = map?.querySourceFeatures('border-labels') ?? [];
		const india = labelFeats
			.filter((f) => f.properties?.countryCode === 'IN')
			.map((f) => ({
				name: f.properties?.name,
				text: f.properties?.labelText,
				coords: f.geometry?.coordinates
			}));
		const anchors = india.map(
			(f) => `${f.coords?.[0]?.toFixed(1)},${f.coords?.[1]?.toFixed(1)}`
		);
		return {
			displayDate: document.querySelector('.date-display__value')?.textContent?.trim() ?? '',
			displayQuality: globalThis.__HE_PERF__?.getSnapshot()?.displayQuality ?? null,
			count: india.length,
			uniqueAnchors: new Set(anchors).size,
			labels: india
		};
	});
}

async function main() {
	await mkdir(OUT_DIR, { recursive: true });

	const browser = await chromium.launch({ headless: true });
	const page = await browser.newPage({ viewport: { width: 1400, height: 900 } });

	await page.goto(BASE_URL, { waitUntil: 'networkidle' });
	await waitForGlobe(page);
	await scrubToDate(page, '1820-06-01');

	await page.evaluate(() => {
		const map = globalThis.__HE_MAP__;
		map?.flyTo({ center: [79, 20], zoom: 5.2, duration: 0 });
	});
	await page.waitForTimeout(2000);

	const state = await readIndiaLabels(page);
	await page.screenshot({ path: SCREENSHOT, fullPage: false });

	console.log(JSON.stringify({ screenshot: SCREENSHOT, ...state }, null, 2));

	await browser.close();

	if (state.count > 1 && state.uniqueAnchors < 2) {
		console.error('Overlapping IN label anchors detected');
		process.exit(1);
	}
}

main().catch((err) => {
	console.error(err);
	process.exit(1);
});
