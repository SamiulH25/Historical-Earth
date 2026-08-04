/**
 * Verification for border rendering fixes (1800 count, 1920-06-04, 1700 leaders).
 * Run: node .verification/border-fixes-verify.mjs
 */
import { chromium } from 'playwright';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const ROOT = '/home/bob2142/Dev/Projects/Historical Earth';
const OUT_DIR = join(ROOT, '.verification/europe-overhaul');
const BASE_URL = process.env.BASE_URL || 'http://localhost:5173/';
const RANGE_START = new Date('1600-01-01T00:00:00Z');
const RANGE_END = new Date();

const checks = {};

function dateToPosition(dateStr) {
	const t = new Date(dateStr + 'T12:00:00Z').getTime();
	const span = RANGE_END.getTime() - RANGE_START.getTime();
	if (span <= 0) return 0;
	return Math.min(1, Math.max(0, (t - RANGE_START.getTime()) / span));
}

function recordCheck(id, pass, notes = '', screenshot = null) {
	checks[id] = { pass, notes, screenshot };
	const tag = pass ? 'PASS' : 'FAIL';
	console.log(`[${tag}] ${id}: ${notes}`);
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

async function readDisplayedSnapshotDate(page) {
	return page.evaluate(
		() => globalThis.__HE_PERF__?.getSnapshot?.()?.displayedSnapshotDate ?? null
	);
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

async function scrubToSnapshotDate(page, snapshotDate) {
	await clickSliderAtFraction(page, dateToPosition(snapshotDate));
	await page.waitForTimeout(1500);

	let current = await readDisplayedSnapshotDate(page);
	if (current === snapshotDate) {
		await page.waitForTimeout(1500);
		return;
	}

	for (let i = 0; i < 400; i++) {
		current = await readDisplayedSnapshotDate(page);
		if (current === snapshotDate) break;
		if (!current) {
			await page.waitForTimeout(300);
			continue;
		}
		if (current < snapshotDate) await stepForward(page, 1);
		else await stepBackward(page, 1);
	}

	await page
		.waitForFunction(
			(targetDate) => {
				const snap = globalThis.__HE_PERF__?.getSnapshot?.();
				return snap?.displayQuality === 'full' && snap?.displayedSnapshotDate === targetDate;
			},
			snapshotDate,
			{ timeout: 30_000 }
		)
		.catch(() => {});
	await page.waitForTimeout(2000);
}

async function panMap(page, center, zoom) {
	await page.evaluate(
		({ center: c, zoom: z }) => {
			const map = globalThis.__HE_MAP__;
			if (map) map.jumpTo({ center: c, zoom: z, duration: 0 });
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

async function readMapState(page) {
	return page.evaluate(() => {
		const map = globalThis.__HE_MAP__;
		const perf = globalThis.__HE_PERF__?.getSnapshot?.() ?? null;

		const getLabelFeatures = () => {
			const source = map?.getSource('border-labels');
			const data = source?._data ?? source?._options?.data;
			if (data?.features) return data.features;
			return map?.querySourceFeatures('border-labels') ?? [];
		};

		const labels = getLabelFeatures().map((f) => {
			const p = f.properties ?? {};
			return {
				name: p.name ?? null,
				subtext: p.subtext ?? null
			};
		});

		return {
			perf,
			borderCount: perf?.borderFeatureCount ?? null,
			borderFranceCount: perf?.borderFranceCount ?? null,
			labels
		};
	});
}

async function main() {
	await mkdir(OUT_DIR, { recursive: true });

	const browser = await chromium.launch({ headless: true });
	const page = await browser.newPage();
	await page.goto(BASE_URL, { waitUntil: 'domcontentloaded', timeout: 120_000 });
	await page.waitForSelector('canvas.maplibregl-canvas', { timeout: 120_000 });
	await page.waitForFunction(
		() => (globalThis.__HE_PERF__?.getSnapshot?.()?.displayedSnapshotDate ?? null) !== null,
		{ timeout: 120_000 }
	);

	// 1800 — exactly 84 features, 1 France
	await scrubToSnapshotDate(page, '1800-01-01');
	await panMap(page, [10, 50], 4.2);
	const s1800 = await screenshot(page, 'FIX-1800-europe.png');
	const state1800 = await readMapState(page);
	recordCheck(
		'FIX-1800-polity-count',
		state1800.borderCount === 84,
		`snapshot=${state1800.perf?.displayedSnapshotDate}; borders=${state1800.borderCount}`,
		s1800
	);
	recordCheck(
		'FIX-1800-single-france',
		state1800.borderFranceCount === 1,
		`France polities: ${state1800.borderFranceCount}`,
		s1800
	);

	// Neighbors
	for (const neighbor of ['1794-01-01', '1801-01-01']) {
		await scrubToSnapshotDate(page, neighbor);
		const st = await readMapState(page);
		recordCheck(
			`FIX-neighbor-${neighbor}`,
			st.perf?.displayedSnapshotDate === neighbor && (st.borderCount ?? 0) > 0,
			`snapshot=${st.perf?.displayedSnapshotDate}; borders=${st.borderCount}`
		);
	}

	// 1920-06-04 Trianon
	await scrubToSnapshotDate(page, '1920-06-04');
	await panMap(page, [15, 52], 5);
	const s1920 = await screenshot(page, 'FIX-1920-06-04-trianon.png');
	const state1920 = await readMapState(page);
	recordCheck(
		'FIX-1920-06-04-snapshot',
		state1920.perf?.displayedSnapshotDate === '1920-06-04',
		`displayed=${state1920.perf?.displayedSnapshotDate}; borders=${state1920.borderCount}`,
		s1920
	);
	for (const neighbor of ['1919-06-28', '1921-01-01']) {
		await scrubToSnapshotDate(page, neighbor);
		const st = await readMapState(page);
		recordCheck(
			`FIX-neighbor-${neighbor}`,
			st.perf?.displayedSnapshotDate === neighbor,
			`snapshot=${st.perf?.displayedSnapshotDate}`
		);
	}

	// 1700 France leader
	await scrubToSnapshotDate(page, '1700-01-01');
	await panMap(page, [2, 47], 5);
	const s1700 = await screenshot(page, 'FIX-1700-france-leader.png');
	const state1700 = await readMapState(page);
	const frLabel = state1700.labels?.find((l) => /france/i.test(l.name ?? ''));
	const leaderOk = /louis/i.test(frLabel?.subtext ?? '');
	recordCheck(
		'FIX-1700-france-leader',
		leaderOk,
		`France subtext: ${frLabel?.subtext ?? 'none'}`,
		s1700
	);

	const results = {
		generatedAt: new Date().toISOString(),
		baseUrl: BASE_URL,
		checks,
		overallPass: Object.values(checks).every((c) => c.pass)
	};
	await writeFile(join(OUT_DIR, 'fix-results.json'), JSON.stringify(results, null, 2));
	console.log(`\nOverall: ${results.overallPass ? 'PASS' : 'FAIL'}`);

	await browser.close();
	process.exit(results.overallPass ? 0 : 1);
}

main().catch((error) => {
	console.error(error);
	process.exit(1);
});
