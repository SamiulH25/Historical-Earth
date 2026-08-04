/**
 * Visual verification for flag icon sizing — custom PNGs must match flagcdn scale.
 * Run: BASE_URL=http://localhost:5173/ node .verification/flag-sizing-verify.mjs
 */
import { chromium } from 'playwright';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const ROOT = '/home/bob2142/Dev/Projects/Historical Earth';
const OUT_DIR = join(ROOT, '.verification/flag-sizing');
const BASE_URL = process.env.BASE_URL || 'http://localhost:5173/';
const RANGE_START = new Date('1600-01-01T00:00:00Z').getTime();
const RANGE_END = Date.now();

const SCENARIOS = [
	{ date: '1957-08-09', name: '1957-08-09-europe', note: 'Hungary/Romania/Egypt/Iran/Ethiopia custom flags' },
	{ date: '1900-06-15', name: '1900-europe-kingdoms', note: 'kingdom custom flags mixed with ISO' },
	{ date: '1970-06-01', name: '1970-europe-africa-me', note: 'Europe/Africa/Middle East' },
	{ date: '1997-09-01', name: '1997-afghanistan', note: 'Afghanistan Taliban flag' }
];

function dateToPosition(dateStr) {
	const t = new Date(dateStr + 'T12:00:00Z').getTime();
	const span = RANGE_END - RANGE_START;
	if (span <= 0) return 0;
	return Math.min(1, Math.max(0, (t - RANGE_START) / span));
}

async function waitForGlobe(page) {
	await page.waitForSelector('canvas.maplibregl-canvas', { timeout: 120_000 });
	await page.waitForFunction(
		() => (globalThis.__HE_MAP__?.querySourceFeatures('borders')?.length ?? 0) > 0,
		{ timeout: 90_000 }
	);
	await page.waitForLoadState('networkidle', { timeout: 120_000 }).catch(() => {});
	await page.waitForTimeout(3000);
}

async function scrubToDate(page, dateStr) {
	const pos = dateToPosition(dateStr);
	const slider = page.locator('.timeline__slider');
	await slider.waitFor({ state: 'visible' });
	const box = await slider.boundingBox();
	if (!box) throw new Error('slider bbox missing');

	const x = box.x + box.width * pos;
	const y = box.y + box.height / 2;

	await page.mouse.move(x, y);
	await page.mouse.down();
	await page.waitForTimeout(100);
	await page.mouse.up();
	await page.waitForTimeout(8000);
}

async function inspectRegisteredImages(page) {
	return page.evaluate(() => {
		const map = globalThis.__HE_MAP__;
		if (!map) return { error: 'no map' };

		const feats = map.querySourceFeatures('border-labels') ?? [];
		const flagIds = new Set();
		for (const f of feats) {
			const id = f.properties?.flagId;
			if (typeof id === 'string' && id) flagIds.add(id);
		}

		const images = [];
		for (const flagId of flagIds) {
			if (!map.hasImage(flagId)) continue;
			const img = map.getImage(flagId);
			if (!img) continue;
			const dataW = img.data?.width ?? 0;
			const dataH = img.data?.height ?? 0;
			const pr = img.pixelRatio ?? 1;
			const logicalW = dataW / pr;
			const logicalH = dataH / pr;
			images.push({
				flagId,
				sourceWidth: dataW,
				sourceHeight: dataH,
				pixelRatio: pr,
				logicalWidth: logicalW,
				logicalHeight: logicalH
			});
		}

		images.sort((a, b) => a.flagId.localeCompare(b.flagId));
		return { count: images.length, images };
	});
}

async function setZoom(page, zoom) {
	await page.evaluate((z) => {
		const map = globalThis.__HE_MAP__;
		if (map) map.setZoom(z);
	}, zoom);
	await page.waitForTimeout(1500);
}

async function main() {
	await mkdir(OUT_DIR, { recursive: true });

	const browser = await chromium.launch({ headless: true });
	const context = await browser.newContext({
		viewport: { width: 1920, height: 1080 },
		deviceScaleFactor: 1
	});
	const page = await context.newPage();

	const flag404s = [];
	const svgRequests = [];
	const consoleErrors = [];

	page.on('response', (response) => {
		const url = response.url();
		if (url.includes('/flags/') && response.status() === 404) flag404s.push(url);
		if (url.match(/\/flags\/[^?]+\.svg/)) svgRequests.push(url);
	});
	page.on('console', (msg) => {
		if (msg.type() === 'error') consoleErrors.push(msg.text());
	});

	console.log(`Navigating to ${BASE_URL}`);
	await page.goto(BASE_URL + '?v=' + Date.now(), { waitUntil: 'domcontentloaded', timeout: 120_000 });
	await waitForGlobe(page);

	const screenshots = {};
	const imageReports = {};

	for (const { date, name, note } of SCENARIOS) {
		console.log(`Scrubbing to ${date} (${note})`);
		await scrubToDate(page, date);
		const path = join(OUT_DIR, `${name}.png`);
		await page.screenshot({ path, fullPage: false });
		screenshots[name] = path;
		console.log(`Saved ${path}`);
		imageReports[name] = await inspectRegisteredImages(page);
	}

	console.log('Zooming in on 1957-08-09');
	await scrubToDate(page, '1957-08-09');
	await setZoom(page, 4.5);
	const zoomInPath = join(OUT_DIR, '1957-08-09-zoomed-in.png');
	await page.screenshot({ path: zoomInPath, fullPage: false });
	screenshots['1957-08-09-zoomed-in'] = zoomInPath;

	await setZoom(page, 2);
	const worldPath = join(OUT_DIR, '1957-08-09-world-zoom.png');
	await page.screenshot({ path: worldPath, fullPage: false });
	screenshots['1957-08-09-world-zoom'] = worldPath;

	await browser.close();

	const allImages = Object.values(imageReports).flatMap((r) => r.images ?? []);
	const oversized = allImages.filter((img) => img.logicalWidth > 33 || img.logicalHeight > 25);
	const customFlags = allImages.filter(
		(img) =>
			img.flagId.includes('-') ||
			['su', 'cs', 'yu'].includes(img.flagId)
	);
	const isoFlags = allImages.filter((img) => ['us', 'fr', 'gb', 'de'].includes(img.flagId));

	const results = {
		screenshots,
		imageReports,
		customFlags: customFlags.slice(0, 20),
		isoFlags,
		oversized,
		flag404Count: flag404s.length,
		flag404Urls: [...new Set(flag404s)],
		svgRequestCount: svgRequests.length,
		svgRequestUrls: [...new Set(svgRequests)],
		consoleErrorCount: consoleErrors.length,
		consoleErrors: consoleErrors.slice(0, 20),
		pass:
			oversized.length === 0 &&
			flag404s.length === 0 &&
			svgRequests.length === 0 &&
			customFlags.length > 0 &&
			customFlags.every((img) => img.pixelRatio > 1 || img.logicalWidth <= 32)
	};

	await writeFile(join(OUT_DIR, 'results.json'), JSON.stringify(results, null, 2), 'utf8');

	console.log('\n=== Flag sizing verification ===');
	console.log(`Custom flags inspected: ${customFlags.length}`);
	console.log(`Oversized logical images: ${oversized.length}`);
	console.log(`/flags/ 404s: ${flag404s.length}`);
	console.log(`SVG requests: ${svgRequests.length}`);
	console.log(`PASS: ${results.pass}`);

	if (customFlags.length > 0) {
		console.log('\nSample custom flag dimensions:');
		for (const img of customFlags.slice(0, 8)) {
			console.log(
				`  ${img.flagId}: ${img.sourceWidth}×${img.sourceHeight} → logical ${img.logicalWidth.toFixed(1)}×${img.logicalHeight.toFixed(1)} (pixelRatio ${img.pixelRatio})`
			);
		}
	}

	if (!results.pass) process.exit(1);
}

main().catch((err) => {
	console.error(err);
	process.exit(1);
});
