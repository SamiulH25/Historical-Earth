/**
 * WW2 scenario + cross-era flag/border verification.
 * Run: node .verification/ww2-scenario-verify.mjs
 */
import { chromium } from 'playwright';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { spawn } from 'node:child_process';

const ROOT = '/home/bob2142/Dev/Projects/Historical Earth';
const OUT_DIR = join(ROOT, '.verification/ww2-fix');
const BASE_URL = process.env.BASE_URL || 'http://localhost:5173/';
const RANGE_START = new Date('1600-01-01T00:00:00Z');
const RANGE_END = new Date();

const WW2_DATES = [
	'1938-01-01',
	'1939-09-01',
	'1940-06-22',
	'1941-07-01',
	'1943-09-08',
	'1944-08-01',
	'1945-05-08'
];

const SPOT_CHECK_DATES = ['1700-01-01', '1862-07-01', '1919-06-28', '1923-07-24'];

const EUROPE_VIEW = { center: [15, 50], zoom: 3.8 };

const checks = {};
const consoleMessages = [];

function dateToPosition(dateStr) {
	const t = new Date(dateStr + 'T12:00:00Z').getTime();
	const span = RANGE_END.getTime() - RANGE_START.getTime();
	return Math.min(1, Math.max(0, (t - RANGE_START.getTime()) / span));
}

function recordCheck(id, pass, notes = '', screenshot = null) {
	checks[id] = { pass, notes, screenshot };
	console.log(`[${pass ? 'PASS' : 'FAIL'}] ${id}: ${notes}`);
}

function startDevServer() {
	return new Promise((resolve, reject) => {
		const child = spawn('npm', ['run', 'dev'], {
			cwd: ROOT,
			stdio: ['ignore', 'pipe', 'pipe'],
			env: { ...process.env, FORCE_COLOR: '0' }
		});
		let log = '';
		child.stdout.on('data', (c) => (log += c.toString()));
		child.stderr.on('data', (c) => (log += c.toString()));
		const deadline = Date.now() + 90_000;
		const poll = () => {
			if (log.includes('Local:') || log.includes('localhost:5173')) {
				resolve({ child });
				return;
			}
			if (Date.now() > deadline) {
				child.kill('SIGTERM');
				reject(new Error('Dev server failed to start'));
				return;
			}
			setTimeout(poll, 500);
		};
		child.on('error', reject);
		poll();
	});
}

async function waitForGlobe(page) {
	await page.waitForSelector('canvas.maplibregl-canvas', { timeout: 120_000 });
	await page.waitForFunction(
		() => (globalThis.__HE_MAP__?.querySourceFeatures('borders')?.length ?? 0) > 0,
		{ timeout: 90_000 }
	);
	await page.waitForTimeout(2000);
}

async function clickSliderAtFraction(page, fraction) {
	const slider = page.locator('.timeline__slider');
	const box = await slider.boundingBox();
	if (!box) throw new Error('slider bbox missing');
	await page.mouse.click(box.x + box.width * fraction, box.y + box.height / 2);
	await page.waitForTimeout(1200);
}

async function scrubToSnapshotDate(page, snapshotDate) {
	await clickSliderAtFraction(page, dateToPosition(snapshotDate));
	await page.waitForTimeout(2000);
	for (let i = 0; i < 120; i++) {
		const current = await page.evaluate(
			() => globalThis.__HE_PERF__?.getSnapshot?.()?.displayedSnapshotDate ?? null
		);
		if (current === snapshotDate) break;
		const btn =
			!current || current < snapshotDate
				? page.getByRole('button', { name: 'Step forward' })
				: page.getByRole('button', { name: 'Step backward' });
		await btn.click();
		await page.waitForTimeout(120);
	}
	await page.waitForTimeout(2500);
}

async function panEurope(page) {
	await page.evaluate(({ center, zoom }) => {
		globalThis.__HE_MAP__?.jumpTo({ center, zoom, duration: 0 });
	}, EUROPE_VIEW);
	await page.waitForTimeout(1500);
}

async function readLabelFlags(page) {
	return page.evaluate(() => {
		const map = globalThis.__HE_MAP__;
		if (!map) return [];
		const source = map.getSource('border-labels');
		const data = source?._data ?? source?._options?.data;
		const feats = data?.features ?? map.querySourceFeatures('border-labels') ?? [];
		return feats.map((f) => {
			const p = f.properties ?? {};
			return {
				name: p.name,
				countryCode: p.countryCode,
				flagId: p.flagId,
				hasImage: typeof p.flagId === 'string' ? map.hasImage(p.flagId) : false
			};
		});
	});
}

async function readBorderCodes(page) {
	return page.evaluate(() => {
		const map = globalThis.__HE_MAP__;
		if (!map) return [];
		const source = map.getSource('borders');
		const data = source?._data ?? source?._options?.data;
		const feats = data?.features ?? map.querySourceFeatures('borders') ?? [];
		return feats.map((f) => f.properties?.countryCode).filter(Boolean);
	});
}

async function main() {
	await mkdir(OUT_DIR, { recursive: true });

	let serverChild = null;
	if (!process.env.BASE_URL) {
		const { child } = await startDevServer();
		serverChild = child;
	}

	const browser = await chromium.launch({ headless: true });
	const page = await browser.newPage();
	page.on('console', (msg) => consoleMessages.push(msg.text()));
	page.on('pageerror', (err) => consoleMessages.push(String(err)));

	await page.goto(BASE_URL, { waitUntil: 'domcontentloaded', timeout: 120_000 });
	await waitForGlobe(page);

	for (const date of WW2_DATES) {
		await scrubToSnapshotDate(page, date);
		await panEurope(page);
		const file = `${date.replace(/-/g, '-')}-europe.png`;
		const shot = join(OUT_DIR, file);
		await page.screenshot({ path: shot, fullPage: false });

		const labels = await readLabelFlags(page);
		const codes = await readBorderCodes(page);
		const withFlags = labels.filter((l) => l.flagId && l.hasImage);
		const major = ['DE', 'GB', 'ES', 'SE', 'RU', 'TR'];
		const majorLabels = labels.filter((l) => major.includes(String(l.countryCode)));

		recordCheck(
			`screenshot-${date}`,
			true,
			`${labels.length} labels, ${withFlags.length} with flag images`,
			file
		);

		if (date === '1939-09-01') {
			const deLabel = labels.find((l) => l.countryCode === 'DE');
			const sopLabel = labels.find((l) => l.countryCode === 'SOP');
			recordCheck(
				'1939-de-flag',
				deLabel?.hasImage === true,
				`DE flag image: ${deLabel?.flagId ?? 'missing'}`
			);
			recordCheck(
				'1939-sop-present',
				codes.includes('SOP'),
				`SOP in borders: ${codes.includes('SOP')}`
			);
			recordCheck(
				'1939-warsaw-german-zone',
				codes.includes('DE') && !codes.includes('PL'),
				'Poland partitioned (DE+SOP, no PL)'
			);
		}

		if (date === '1940-06-22') {
			recordCheck('1940-vichy', codes.includes('VFR'), `VFR present: ${codes.includes('VFR')}`);
		}

		if (date === '1945-05-08') {
			recordCheck('1945-poland', codes.includes('PL'), `PL present: ${codes.includes('PL')}`);
			const plLabel = labels.find((l) => l.countryCode === 'PL');
			recordCheck(
				'1945-poland-flag',
				plLabel?.hasImage === true,
				`PL flag: ${plLabel?.flagId ?? 'none'}`
			);
		}
	}

	for (const date of SPOT_CHECK_DATES) {
		await scrubToSnapshotDate(page, date);
		await panEurope(page);
		const file = `spot-${date}-europe.png`;
		await page.screenshot({ path: join(OUT_DIR, file), fullPage: false });
		const labels = await readLabelFlags(page);
		const withFlags = labels.filter((l) => l.flagId && l.hasImage);
		recordCheck(
			`spot-${date}`,
			withFlags.length > 0,
			`${withFlags.length} labels with flag images`,
			file
		);
	}

	const results = {
		timestamp: new Date().toISOString(),
		checks,
		consoleErrors: [...new Set(consoleMessages)].filter((e) => {
			const l = e.toLowerCase();
			return !l.includes('favicon') && !l.includes('tile') && !l.includes('cors');
		})
	};
	await writeFile(join(OUT_DIR, 'results.json'), JSON.stringify(results, null, 2));

	await browser.close();
	if (serverChild) serverChild.kill('SIGTERM');

	const failed = Object.values(checks).filter((c) => !c.pass);
	if (failed.length) {
		console.error(`${failed.length} checks failed`);
		process.exit(1);
	}
	console.log('All WW2 verification checks passed');
}

main().catch((err) => {
	console.error(err);
	process.exit(1);
});
