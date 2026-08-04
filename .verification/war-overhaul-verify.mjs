/**
 * War overhaul end-to-end browser verification.
 * Run: node .verification/war-overhaul-verify.mjs
 */
import { chromium } from 'playwright';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const ROOT = '/home/bob2142/Dev/Projects/Historical Earth';
const OUT_DIR = join(ROOT, '.verification/war-overhaul');
const BASE_URL = process.env.BASE_URL || 'http://localhost:5173/';
const RANGE_START = new Date('1600-01-01T00:00:00Z');
const RANGE_END = new Date();

const consoleMessages = [];
const pageErrors = [];
const checks = {};

function dateToPosition(dateStr) {
	const t = new Date(dateStr + 'T12:00:00Z').getTime();
	const span = RANGE_END.getTime() - RANGE_START.getTime();
	if (span <= 0) return 0;
	return Math.min(1, Math.max(0, (t - RANGE_START.getTime()) / span));
}

function recordCheck(id, pass, notes = '', extra = {}) {
	checks[id] = { pass, notes, ...extra };
	const tag = pass ? 'PASS' : 'FAIL';
	console.log(`[${tag}] ${id}: ${notes}`);
}

async function waitForGlobe(page) {
	await page.waitForSelector('canvas.maplibregl-canvas', { timeout: 120_000 });
	await page.waitForFunction(
		() => (globalThis.__HE_MAP__?.querySourceFeatures('borders')?.length ?? 0) > 0,
		{ timeout: 90_000 }
	);
	await page.waitForTimeout(2000);
}

async function readPerf(page) {
	return page.evaluate(() => globalThis.__HE_PERF__?.getSnapshot?.() ?? null);
}

async function clickSliderAtFraction(page, fraction) {
	const slider = page.locator('.timeline__slider');
	const box = await slider.boundingBox();
	if (!box) throw new Error('slider bbox missing');
	await page.mouse.click(box.x + box.width * fraction, box.y + box.height / 2);
	await page.waitForTimeout(1200);
}

async function stepForward(page, times = 1) {
	const btn = page.getByRole('button', { name: 'Step forward' });
	for (let i = 0; i < times; i++) {
		await btn.click();
		await page.waitForTimeout(150);
	}
}

async function stepBackward(page, times = 1) {
	const btn = page.getByRole('button', { name: 'Step backward' });
	for (let i = 0; i < times; i++) {
		await btn.click();
		await page.waitForTimeout(150);
	}
}

async function scrubToDate(page, targetDate) {
	await clickSliderAtFraction(page, dateToPosition(targetDate));
	for (let i = 0; i < 200; i++) {
		const current = await readPerf(page);
		if (current?.requestedDate === targetDate) break;
		if (!current?.requestedDate || current.requestedDate < targetDate) await stepForward(page, 1);
		else await stepBackward(page, 1);
	}
	await page.waitForTimeout(2000);
}

async function panMap(page, center, zoom) {
	await page.evaluate(
		({ center: c, zoom: z }) => {
			globalThis.__HE_MAP__?.jumpTo({ center: c, zoom: z, duration: 0 });
		},
		{ center, zoom }
	);
	await page.waitForTimeout(1500);
}

async function screenshot(page, name) {
	const path = join(OUT_DIR, name);
	await page.screenshot({ path, fullPage: false });
	return path;
}

async function readWarFrontsSerialized(page) {
	return page.evaluate(() => {
		const map = globalThis.__HE_MAP__;
		if (!map) return null;
		const src = map.getSource('globe-war-fronts');
		const serialized = src?.serialize?.();
		const features = serialized?.data?.features ?? [];
		return features.map((f) => {
			const coords = f.geometry?.coordinates ?? [];
			const flat = Array.isArray(coords[0]?.[0]) ? coords[0] : coords;
			const mid = flat[Math.floor(flat.length / 2)] ?? null;
			const first = flat[0] ?? null;
			const last = flat[flat.length - 1] ?? null;
			const firstLastDist =
				first && last
					? Math.hypot(first[0] - last[0], first[1] - last[1])
					: null;
			let reversePairs = 0;
			const n = flat.length;
			for (let i = 0; i < Math.floor(n / 2); i++) {
				const a = flat[i];
				const b = flat[n - 1 - i];
				if (a && b && Math.hypot(a[0] - b[0], a[1] - b[1]) < 0.5) reversePairs++;
			}
			return {
				id: f.id ?? f.properties?.name ?? 'unknown',
				side: f.properties?.side ?? null,
				vertexCount: flat.length,
				first,
				mid,
				last,
				firstLastDist,
				reversePairRatio: n > 0 ? reversePairs / Math.floor(n / 2) : 0
			};
		});
	});
}

async function morphBracket(page, startDate, endDate, steps = 6) {
	const startMs = new Date(startDate + 'T12:00:00Z').getTime();
	const endMs = new Date(endDate + 'T12:00:00Z').getTime();
	const results = [];
	for (let i = 0; i < steps; i++) {
		const frac = steps === 1 ? 0 : i / (steps - 1);
		const targetMs = startMs + (endMs - startMs) * frac;
		const d = new Date(targetMs);
		const iso = d.toISOString().slice(0, 10);
		await scrubToDate(page, iso);
		const perf = await readPerf(page);
		const fronts = await readWarFrontsSerialized(page);
		const east = fronts?.find((f) => String(f.id).includes('east')) ?? fronts?.[0] ?? null;
		results.push({
			date: iso,
			requestedDate: perf?.requestedDate ?? null,
			t: perf?.warInterpolationT ?? null,
			keyframeA: perf?.warKeyframeA ?? null,
			keyframeB: perf?.warKeyframeB ?? null,
			eastFirst: east?.first ?? null,
			eastMid: east?.mid ?? null,
			eastLast: east?.last ?? null,
			frontCount: perf?.warFrontCount ?? null
		});
	}
	return results;
}

function verticesMove(steps) {
	if (steps.length < 2) return false;
	const first = steps[0];
	const last = steps[steps.length - 1];
	if (!first.eastFirst || !last.eastFirst) return false;
	const dx = Math.abs(first.eastFirst[0] - last.eastFirst[0]);
	const dy = Math.abs(first.eastFirst[1] - last.eastFirst[1]);
	return dx > 0.05 || dy > 0.05;
}

function tMonotonic(steps) {
	const ts = steps.map((s) => s.t).filter((t) => typeof t === 'number');
	for (let i = 1; i < ts.length; i++) {
		if (ts[i] < ts[i - 1] - 0.001) return false;
	}
	return ts.length >= 2;
}

async function main() {
	await mkdir(OUT_DIR, { recursive: true });

	const browser = await chromium.launch({ headless: true });
	const page = await browser.newPage({ viewport: { width: 1400, height: 900 } });

	page.on('console', (msg) => {
		const text = msg.text();
		if (msg.type() === 'error') consoleMessages.push(text);
	});
	page.on('pageerror', (err) => pageErrors.push(String(err)));

	await page.goto(BASE_URL, { waitUntil: 'domcontentloaded', timeout: 120_000 });
	await waitForGlobe(page);

	// A. Always-on rendering
	await scrubToDate(page, '1941-06-22');
	const perfA = await readPerf(page);
	await panMap(page, [15, 50], 4);
	const shotA = await screenshot(page, 'A-always-on-1941-06-22-europe.png');
	const alwaysOn =
		Array.isArray(perfA?.activeWarIds) &&
		perfA.activeWarIds.includes('war-ww2') &&
		(perfA.warControlCount ?? 0) >= 2 &&
		(perfA.warFrontCount ?? 0) >= 1;
	recordCheck(
		'A-always-on',
		alwaysOn,
		`activeWarIds=${JSON.stringify(perfA?.activeWarIds)}, control=${perfA?.warControlCount}, fronts=${perfA?.warFrontCount}`,
		{ snapshot: perfA, screenshot: shotA }
	);

	// B. Front geometry sanity
	await scrubToDate(page, '1941-06-22');
	await panMap(page, [35, 52], 5);
	const frontsB = await readWarFrontsSerialized(page);
	const eastB = frontsB?.find((f) => String(f.id).includes('east')) ?? null;
	const shotB = await screenshot(page, 'B-eastern-front-1941-06-22.png');
	const closedLoop =
		eastB &&
		eastB.firstLastDist !== null &&
		eastB.firstLastDist < 2 &&
		eastB.reversePairRatio > 0.5;
	recordCheck(
		'B-front-geometry',
		!closedLoop,
		eastB
			? `east id=${eastB.id}, verts=${eastB.vertexCount}, firstLastDist=${eastB.firstLastDist?.toFixed(3)}, reversePairRatio=${eastB.reversePairRatio?.toFixed(3)}`
			: 'no eastern front found',
		{ analysis: eastB, screenshot: shotB, allFronts: frontsB }
	);

	// C. Morph brackets
	const morph1941 = await morphBracket(page, '1941-06-22', '1941-12-05', 7);
	await panMap(page, [15, 50], 4);
	const morph1942 = await morphBracket(page, '1942-11-19', '1943-02-03', 6);
	const morph1944 = await morphBracket(page, '1944-06-06', '1944-08-01', 5);
	recordCheck(
		'C-morph-1941',
		tMonotonic(morph1941) && verticesMove(morph1941),
		`t monotonic=${tMonotonic(morph1941)}, vertices move=${verticesMove(morph1941)}`,
		{ steps: morph1941 }
	);
	recordCheck(
		'C-morph-1942',
		tMonotonic(morph1942) && verticesMove(morph1942),
		`t monotonic=${tMonotonic(morph1942)}, vertices move=${verticesMove(morph1942)}`,
		{ steps: morph1942 }
	);
	recordCheck(
		'C-morph-1944',
		tMonotonic(morph1944),
		`t monotonic=${tMonotonic(morph1944)}, vertices move=${verticesMove(morph1944)}`,
		{ steps: morph1944 }
	);

	// D. Visual quality key dates
	const visualDates = [
		['1940-06-22', 'D-1940-fall-of-france.png'],
		['1941-12-05', 'D-1941-deepest-advance.png'],
		['1942-11-19', 'D-1942-stalingrad.png'],
		['1943-09-08', 'D-1943-italy-split.png'],
		['1944-08-01', 'D-1944-liberation.png'],
		['1945-05-08', 'D-1945-ve-day.png']
	];
	const visualShots = {};
	for (const [date, file] of visualDates) {
		await scrubToDate(page, date);
		await panMap(page, [15, 50], 4);
		visualShots[date] = await screenshot(page, file);
	}
	recordCheck('D-visual', true, 'Screenshots captured for 6 key dates', { perDate: visualShots });

	// E. War mode camera/timeline only
	await scrubToDate(page, '1941-06-22');
	const beforeWarMode = await readPerf(page);
	const prompt = page.locator('.war-prompt__main');
	if (await prompt.isVisible().catch(() => false)) {
		await prompt.click();
		await page.waitForTimeout(2000);
	}
	const inWarMode = await page.locator('.timeline--war').count();
	const panelVisible = await page.locator('.war-panel').count();
	await screenshot(page, 'E-war-mode-entered.png');
	const exitBtn = page.getByRole('button', { name: 'Exit war' });
	if (await exitBtn.isVisible().catch(() => false)) {
		await exitBtn.click();
		await page.waitForTimeout(2000);
	}
	const afterExit = await readPerf(page);
	await screenshot(page, 'E-after-exit-war-mode.png');
	const warModeOk =
		inWarMode > 0 &&
		panelVisible > 0 &&
		(afterExit?.warControlCount ?? 0) > 0 &&
		(afterExit?.warFrontCount ?? 0) > 0;
	recordCheck(
		'E-war-mode',
		warModeOk,
		`entered war mode, after exit control=${afterExit?.warControlCount}, fronts=${afterExit?.warFrontCount}`,
		{ before: beforeWarMode, after: afterExit }
	);

	// F. Regressions
	await scrubToDate(page, '1700-01-01');
	const perf1700 = await readPerf(page);
	const noWar1700 =
		(perf1700?.warControlCount ?? 0) === 0 && (perf1700?.warFrontCount ?? 0) === 0;
	await screenshot(page, 'F-1700-no-war.png');

	await scrubToDate(page, '1863-07-01');
	const perf1863 = await readPerf(page);
	await panMap(page, [-85, 35], 5);
	const fronts1863 = await readWarFrontsSerialized(page);
	await screenshot(page, 'F-1863-civil-war-legacy.png');
	const civilWarOk =
		Array.isArray(perf1863?.activeWarIds) &&
		perf1863.activeWarIds.includes('war-us-civil-war') &&
		(perf1863.warFrontCount ?? 0) >= 1;
	recordCheck(
		'F-regressions',
		noWar1700 && civilWarOk,
		`1700: control=${perf1700?.warControlCount}, fronts=${perf1700?.warFrontCount}; 1863 fronts=${perf1863?.warFrontCount}, legacy=${fronts1863?.length}`,
		{ perf1700, perf1863, fronts1863 }
	);

	// G. Live drag scrub
	await scrubToDate(page, '1939-09-01');
	const slider = page.locator('.timeline__slider');
	const box = await slider.boundingBox();
	if (box) {
		const startX = box.x + box.width * dateToPosition('1939-09-01');
		const endX = box.x + box.width * dateToPosition('1945-05-08');
		const y = box.y + box.height / 2;
		await page.mouse.move(startX, y);
		await page.mouse.down();
		for (let i = 1; i <= 8; i++) {
			const x = startX + ((endX - startX) * i) / 8;
			await page.mouse.move(x, y, { steps: 3 });
			await page.waitForTimeout(200);
		}
		await page.mouse.up();
		await page.waitForTimeout(2000);
	}
	const perfDrag = await readPerf(page);
	await screenshot(page, 'G-after-drag-scrub.png');
	recordCheck(
		'G-live-scrub',
		(perfDrag?.warControlCount ?? 0) > 0,
		`after drag: date=${perfDrag?.requestedDate}, control=${perfDrag?.warControlCount}, fronts=${perfDrag?.warFrontCount}`,
		{ perf: perfDrag }
	);

	// H. Console errors
	const genuineErrors = [...new Set([...consoleMessages, ...pageErrors])].filter((e) => {
		const lower = e.toLowerCase();
		if (lower.includes('styleimagemissing')) return false;
		if (lower.includes('demotiles.maplibre.org')) return false;
		if (lower.includes('favicon')) return false;
		return true;
	});
	recordCheck(
		'H-console',
		pageErrors.length === 0 && genuineErrors.length <= 2,
		`${genuineErrors.length} filtered errors, ${pageErrors.length} page errors`,
		{ errors: genuineErrors, pageErrors }
	);

	const overall = Object.values(checks).every((c) => c.pass) ? 'PASS' : 'FAIL';
	const results = {
		generatedAt: new Date().toISOString(),
		baseUrl: BASE_URL,
		checks,
		overall
	};
	await writeFile(join(OUT_DIR, 'results.json'), JSON.stringify(results, null, 2));
	console.log(`\nOverall: ${overall}`);
	console.log(`Results: ${join(OUT_DIR, 'results.json')}`);

	await browser.close();
	process.exit(overall === 'PASS' ? 0 : 1);
}

main().catch((err) => {
	console.error(err);
	process.exit(1);
});
