/**
 * Live scrub verification — proves globe updates during drag (before pointerup).
 * Run: node .verification/live-scrub-verify.mjs
 */
import { chromium } from 'playwright';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const OUT_DIR = '/home/bob2142/Dev/Projects/Historical Earth/.verification/live-scrub';
const BASE_URL = process.env.BASE_URL || 'http://localhost:5173/';
const RANGE_START = new Date('1600-01-01T00:00:00Z').getTime();
const RANGE_END = Date.now();

function dateToPosition(dateStr) {
	const t = new Date(dateStr + 'T12:00:00Z').getTime();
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

async function readState(page) {
	return page.evaluate(() => {
		const map = globalThis.__HE_MAP__;
		const feats = map?.querySourceFeatures('borders') ?? [];
		const names = feats.map((f) => f.properties?.name).filter(Boolean);
		const hasCSA = names.some((n) => /Confederate/i.test(n));
		const displayDate = document.querySelector('.date-display__value')?.textContent?.trim() ?? '';
		const prevOpacity = map?.getPaintProperty?.('borders-fill-prev', 'fill-opacity');
		return {
			displayDate,
			featureCount: feats.length,
			hasCSA,
			sampleNames: names.slice(0, 6),
			prevLayerOpacity: prevOpacity
		};
	});
}

async function dragSlider(page, fromPos, toPos, steps, prefix) {
	const slider = page.locator('.timeline__slider');
	const box = await slider.boundingBox();
	if (!box) throw new Error('slider bbox missing');

	const fromX = box.x + box.width * fromPos;
	const toX = box.x + box.width * toPos;
	const y = box.y + box.height / 2;

	const samples = [];

	await page.mouse.move(fromX, y);
	await page.mouse.down();

	for (let i = 1; i <= steps; i++) {
		const frac = i / steps;
		const x = fromX + (toX - fromX) * frac;
		await page.mouse.move(x, y);
		await page.waitForTimeout(120);
		const state = await readState(page);
		samples.push({ step: i, phase: 'drag', ...state });
		await page.screenshot({
			path: join(OUT_DIR, `${prefix}-step-${String(i).padStart(2, '0')}.png`)
		});
	}

	const beforeRelease = await readState(page);
	await page.mouse.up();
	await page.waitForTimeout(400);
	const afterRelease = await readState(page);

	await page.screenshot({ path: join(OUT_DIR, `${prefix}-after-release.png`) });

	return { samples, beforeRelease, afterRelease };
}

const consoleErrors = [];

async function main() {
	await mkdir(OUT_DIR, { recursive: true });

	const browser = await chromium.launch({ headless: true });
	const page = await browser.newPage({ viewport: { width: 1400, height: 900 } });

	page.on('console', (msg) => {
		if (msg.type() === 'error') consoleErrors.push(msg.text());
	});
	page.on('pageerror', (err) => consoleErrors.push(String(err)));

	await page.goto(BASE_URL, { waitUntil: 'domcontentloaded' });
	await waitForGlobe(page);

	const initial = await readState(page);
	console.log('Initial:', initial);

	const drag1 = await dragSlider(
		page,
		dateToPosition('1860-01-01'),
		dateToPosition('1865-01-01'),
		6,
		'1860-1865'
	);

	const drag2 = await dragSlider(
		page,
		dateToPosition('1914-01-01'),
		dateToPosition('1919-01-01'),
		6,
		'1914-1919'
	);

	const dateChangedDuringDrag1 = drag1.samples.some(
		(s, i) => i > 0 && s.displayDate !== drag1.samples[0].displayDate
	);
	const bordersChangedDuringDrag1 = drag1.samples.some(
		(s, i) => i > 0 && s.featureCount !== drag1.samples[0].featureCount
	);
	const bordersChangedBeforeRelease =
		drag1.beforeRelease.featureCount !== drag1.samples[0].featureCount ||
		drag1.beforeRelease.hasCSA !== drag1.samples[0].hasCSA;

	const prevOpacityAfterRelease = drag2.afterRelease.prevLayerOpacity;
	const noCrossfadeOnRelease =
		typeof prevOpacityAfterRelease === 'number'
			? prevOpacityAfterRelease === 0
			: Array.isArray(prevOpacityAfterRelease) &&
				prevOpacityAfterRelease[0] === '*' &&
				prevOpacityAfterRelease[2] === 0;

	const results = {
		initial,
		drag1860_1865: drag1,
		drag1914_1919: drag2,
		consoleErrors,
		checks: {
			dateChangedDuringDrag1,
			bordersChangedDuringDrag1,
			bordersChangedBeforeRelease,
			noCrossfadeOnRelease
		},
		pass:
			dateChangedDuringDrag1 &&
			bordersChangedBeforeRelease &&
			noCrossfadeOnRelease &&
			consoleErrors.filter((e) => !e.includes('404')).length === 0
	};

	await writeFile(join(OUT_DIR, 'results.json'), JSON.stringify(results, null, 2));
	console.log('\nChecks:', results.checks);
	console.log('PASS:', results.pass);
	console.log(`Saved to ${OUT_DIR}`);

	await browser.close();
	process.exit(results.pass ? 0 : 1);
}

main().catch((err) => {
	console.error(err);
	process.exit(1);
});
