/**
 * After-fix verification for border + leader refresh.
 * Run: node .verification/refresh-bug-repro.mjs
 */
import { chromium } from 'playwright';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const OUT_DIR = '/home/bob2142/Dev/Projects/Historical Earth/.verification/refresh-bug';
const BASE_URL = process.env.BASE_URL || 'http://localhost:5173/';

function dateToPosition(dateStr) {
	const RANGE_START = new Date('1600-01-01T00:00:00Z');
	const RANGE_END = new Date();
	const t = new Date(dateStr + 'T12:00:00Z').getTime();
	const span = RANGE_END.getTime() - RANGE_START.getTime();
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
	await page.waitForTimeout(5000);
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

async function inspectBorders(page) {
	return page.evaluate(() => {
		const map = window.__HE_MAP__;
		if (!map) return { error: 'no map' };
		const features = map.getSource('borders')?.serialize?.()?.data?.features ?? [];
		const csa = features.some((f) => f.properties?.countryCode === 'CSA');
		return {
			featureCount: features.length,
			hasCSA: csa,
			currentFillOpacity: map.getPaintProperty('borders-fill', 'fill-opacity'),
			currentLineOpacity: map.getPaintProperty('borders-line', 'line-opacity'),
			prevLineOpacity: map.getPaintProperty('borders-line-prev', 'line-opacity')
		};
	});
}

async function clickUsPolity(page) {
	const point = await page.evaluate(() => {
		const map = window.__HE_MAP__;
		const features = map.getSource('borders')?.serialize?.()?.data?.features ?? [];
		const us = features.find((f) => f.properties?.countryCode === 'US');
		if (!us?.geometry) return null;
		let lon;
		let lat;
		if (us.geometry.type === 'Polygon') {
			[lon, lat] = us.geometry.coordinates[0][0];
		} else if (us.geometry.type === 'MultiPolygon') {
			[lon, lat] = us.geometry.coordinates[0][0][0];
		}
		if (!Number.isFinite(lon) || !Number.isFinite(lat)) return null;
		const p = map.project([lon, lat]);
		const rect = map.getContainer().getBoundingClientRect();
		return { x: rect.left + p.x, y: rect.top + p.y };
	});
	if (!point) throw new Error('Could not find US polygon to click');
	await page.mouse.click(point.x, point.y);
	await page.waitForTimeout(800);
}

async function readRichCard(page) {
	const card = page.locator('.rich-card');
	if (!(await card.isVisible().catch(() => false))) return { visible: false };
	return {
		visible: true,
		title: (await card.locator('#rich-card-title').textContent())?.trim(),
		leader: (await card.locator('.leader-name').textContent().catch(() => null))?.trim(),
		meta: (await card.locator('.meta-row').textContent().catch(() => null))?.trim()
	};
}

async function main() {
	await mkdir(OUT_DIR, { recursive: true });
	const browser = await chromium.launch({ headless: true });
	const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });

	await page.goto(BASE_URL, { waitUntil: 'domcontentloaded', timeout: 120_000 });
	await waitForGlobe(page);

	const results = [];
	for (const label of ['1862-01-01', '1862-09-01', '1914-01-01', '1919-01-01']) {
		await setTimelinePosition(page, dateToPosition(label));
		const borders = await inspectBorders(page);
		const displayDate = (await page.locator('.date-display__value').textContent())?.trim();
		await page.screenshot({ path: join(OUT_DIR, `after-${label}.png`) });
		results.push({ label, displayDate, borders });
		console.log(label, JSON.stringify(borders));
	}

	// Step-forward opacity check
	await setTimelinePosition(page, dateToPosition('1863-04-20'));
	await page.getByRole('button', { name: 'Step forward' }).click();
	await page.waitForTimeout(200);
	const midStep = await inspectBorders(page);
	await page.waitForTimeout(500);
	const afterStep = await inspectBorders(page);
	console.log('Step mid:', JSON.stringify(midStep));
	console.log('Step settled:', JSON.stringify(afterStep));

	// Leader card
	await setTimelinePosition(page, dateToPosition('1860-06-01'));
	await page.waitForTimeout(2000);
	await clickUsPolity(page);
	const card1860 = await readRichCard(page);
	await page.screenshot({ path: join(OUT_DIR, 'card-1860-after.png') });
	await setTimelinePosition(page, dateToPosition('1863-07-01'));
	await page.waitForTimeout(2500);
	const card1863 = await readRichCard(page);
	await page.screenshot({ path: join(OUT_DIR, 'card-1863-after.png') });
	console.log('Card 1860:', card1860);
	console.log('Card 1863:', card1863);

	await writeFile(
		join(OUT_DIR, 'after-results.json'),
		JSON.stringify({ results, midStep, afterStep, card1860, card1863 }, null, 2)
	);
	await browser.close();
}

main().catch((err) => {
	console.error(err);
	process.exit(1);
});
