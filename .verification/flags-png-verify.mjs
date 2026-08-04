/**
 * PNG flag migration verification — network + map.hasImage + screenshots.
 * Run: BASE_URL=http://localhost:5173/ node .verification/flags-png-verify.mjs
 */
import { chromium } from 'playwright';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { spawn } from 'node:child_process';

const ROOT = '/home/bob2142/Dev/Projects/Historical Earth';
const OUT_DIR = join(ROOT, '.verification/flags-png');
const LOG_PATH = join(OUT_DIR, 'dev-server.log');
const BASE_URL = process.env.BASE_URL || 'http://localhost:5173/';
const RANGE_START = new Date('1600-01-01T00:00:00Z');
const RANGE_END = new Date();

/**
 * Scenario expectations — only ids that the era-aware resolver should emit.
 * Changes from pre-feature baseline documented inline.
 */
const FLAG_DATES = [
	// Unchanged: Republic of Texas (1836–1845)
	{ date: '1840-01-01', name: '1840-texas', expectIds: ['tx'] },
	// Soviet occupation zone flag for DD at 1947-01-01 snapshot (pre-GDR)
	{ date: '1947-01-01', name: '1947-de-east', expectIds: ['de-east'] },
	// 1900-01-01 snapshot: kingdom/empire flags (Hungary is inside Austria-Hungary → at-austria-hungary)
	{
		date: '1900-01-01',
		name: '1900-europe-kingdoms',
		expectIds: ['gr-kingdom', 'ro-kingdom', 'at-austria-hungary', 'de-empire', 'se-union']
	},
	{ date: '1935-01-01', name: '1935-ir-eg', expectIds: ['ir-pahlavi', 'eg-kingdom'] },
	{ date: '1956-01-01', name: '1956-hu', expectIds: ['hu-1956'] },
	{ date: '1965-01-01', name: '1965-eg-arab', expectIds: ['eg-arab'] },
	{ date: '1970-06-01', name: '1970-junta-derg-communist', expectIds: ['gr-junta', 'et-empire', 'ro-communist'] },
	{ date: '1997-09-01', name: '1997-af-taliban', expectIds: ['af-taliban-1996'] },
	// Era-transition scenarios (new)
	{ date: '1700-01-01', name: '1700-france-bourbon', expectIds: ['fr-bourbon'] },
	{ date: '1757-01-01', name: '1757-prussia', expectIds: ['prussia'] },
	{ date: '1862-09-01', name: '1862-csa-aceh', expectIds: ['csa'], pngOnlyIds: ['aceh'] },
	{ date: '1800-01-01', name: '1800-gb-union', expectIds: ['gb-union-1707'] },
	{ date: '1650-01-01', name: '1650-england', expectIds: ['gb-england'] },
	{ date: '1880-01-01', name: '1880-hawaii', expectIds: ['hawaii'] }
];

function dateToPosition(dateStr) {
	const t = new Date(dateStr + 'T12:00:00Z').getTime();
	const span = RANGE_END.getTime() - RANGE_START.getTime();
	if (span <= 0) return 0;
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
	await page.waitForTimeout(4000);
}

async function scrubToSnapshotDate(page, snapshotDate) {
	const position = dateToPosition(snapshotDate);
	const slider = page.locator('.timeline__slider');
	await slider.waitFor({ state: 'visible' });
	const box = await slider.boundingBox();
	if (!box) throw new Error('Timeline slider bounding box missing');

	const x = box.x + box.width * position;
	const y = box.y + box.height / 2;

	await page.mouse.move(x, y);
	await page.mouse.down();
	await page.waitForTimeout(80);
	await page.mouse.up();

	await page
		.waitForFunction(
			(targetDate) => {
				const snap = globalThis.__HE_PERF__?.getSnapshot?.();
				return (
					snap?.displayQuality === 'full' && snap?.displayedSnapshotDate === targetDate
				);
			},
			snapshotDate,
			{ timeout: 45_000 }
		)
		.catch(() => {});

	await page.waitForTimeout(3000);
}

function startDevServer() {
	return new Promise((resolve, reject) => {
		const child = spawn('npm', ['run', 'dev'], {
			cwd: ROOT,
			stdio: ['ignore', 'pipe', 'pipe'],
			env: { ...process.env, FORCE_COLOR: '0' }
		});
		let log = '';
		const onData = (chunk) => {
			log += chunk.toString();
		};
		child.stdout.on('data', onData);
		child.stderr.on('data', onData);
		const deadline = Date.now() + 90_000;
		const poll = () => {
			if (log.includes('Local:') || log.includes('localhost:5173')) {
				resolve({ child, getLog: () => log });
				return;
			}
			if (Date.now() > deadline) {
				child.kill('SIGTERM');
				reject(new Error('Dev server failed to start within 90s'));
				return;
			}
			setTimeout(poll, 500);
		};
		child.on('error', reject);
		poll();
	});
}

async function ensureDevServer() {
	if (process.env.BASE_URL) return null;
	try {
		const res = await fetch(BASE_URL, { signal: AbortSignal.timeout(3000) });
		if (res.ok) {
			console.log('Using existing dev server at', BASE_URL);
			return null;
		}
	} catch {
		/* spawn below */
	}
	console.log('Starting dev server...');
	return startDevServer();
}

async function main() {
	await mkdir(OUT_DIR, { recursive: true });

	const dev = await ensureDevServer();

	const browser = await chromium.launch({ headless: true });
	const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });

	const flagRequests = [];
	const flag404s = [];
	const svgRequests = [];

	page.on('request', (req) => {
		const url = req.url();
		if (url.includes('/flags/')) flagRequests.push(url);
		if (url.includes('/flags/') && url.endsWith('.svg')) svgRequests.push(url);
	});
	page.on('response', (response) => {
		const url = response.url();
		if (url.includes('/flags/') && response.status() === 404) flag404s.push(url);
	});

	await page.goto(BASE_URL, { waitUntil: 'domcontentloaded', timeout: 120_000 });
	await waitForGlobe(page);

	const dateResults = [];
	for (const { date, name, expectIds, pngOnlyIds = [] } of FLAG_DATES) {
		console.log(`Scrubbing to ${date} (${name})`);
		await scrubToSnapshotDate(page, date);

		const allIds = [...new Set([...expectIds, ...pngOnlyIds])];

		const screenshotPath = join(OUT_DIR, `${name}.png`);
		await page.screenshot({ path: screenshotPath, fullPage: false });

		const flagLoad = await page.evaluate(async (ids) => {
			const out = {};
			for (const id of ids) {
				const res = await fetch(`/flags/${id}.png`);
				out[id] = { status: res.status, ok: res.ok, contentType: res.headers.get('content-type') };
			}
			return out;
		}, allIds);

		const mapImages = await page.evaluate((ids) => {
			const map = globalThis.__HE_MAP__;
			const out = {};
			for (const id of ids) {
				out[id] = map?.hasImage(id) ?? false;
			}
			return out;
		}, allIds);

		const labelFlagIds = await page.evaluate(() => {
			const map = globalThis.__HE_MAP__;
			if (!map) return [];
			const feats = map.querySourceFeatures('border-labels') ?? [];
			const ids = new Set();
			for (const f of feats) {
				const id = f.properties?.flagId;
				if (typeof id === 'string' && id) ids.add(id);
			}
			return [...ids];
		});

		const missingOnMap = expectIds.filter(
			(id) => labelFlagIds.includes(id) && !mapImages[id]
		);
		dateResults.push({
			date,
			name,
			expectIds,
			pngOnlyIds,
			flagLoad,
			mapImages,
			labelFlagIds,
			missingOnMap,
			screenshot: screenshotPath
		});
		console.log(`  flagLoad: ${JSON.stringify(flagLoad)}`);
		console.log(`  mapImages: ${JSON.stringify(mapImages)}`);
		if (missingOnMap.length) console.log(`  MISSING on map: ${missingOnMap.join(', ')}`);
	}

	await browser.close();

	let log = '';
	if (dev) {
		dev.child.kill('SIGTERM');
		await new Promise((r) => setTimeout(r, 1000));
		log = dev.getLog();
		await writeFile(LOG_PATH, log, 'utf8');
	}

	const localFlagRequests = [...new Set(flagRequests.filter((u) => u.includes('localhost')))];
	const pngRequests = localFlagRequests.filter((u) => u.includes('.png'));
	const missingFlagLoad = dateResults.flatMap((r) =>
		Object.entries(r.flagLoad)
			.filter(([, v]) => !v.ok || !v.contentType?.includes('image/png'))
			.map(([id, v]) => ({ date: r.date, id, ...v }))
	);
	const missingMapImages = dateResults.flatMap((r) =>
		r.missingOnMap.map((id) => ({ date: r.date, name: r.name, id }))
	);

	const results = {
		flag404Count: flag404s.length,
		flag404Urls: [...new Set(flag404s)],
		svgRequestCount: svgRequests.length,
		svgRequestUrls: [...new Set(svgRequests)],
		localPngRequestCount: pngRequests.length,
		localPngRequests: pngRequests,
		dateResults,
		missingFlagLoad,
		missingMapImages,
		pass:
			flag404s.length === 0 &&
			svgRequests.length === 0 &&
			missingFlagLoad.length === 0 &&
			missingMapImages.length === 0
	};

	await writeFile(join(OUT_DIR, 'results.json'), JSON.stringify(results, null, 2), 'utf8');
	console.log('\n=== PNG flag verification ===');
	console.log(`404s: ${flag404s.length}, SVG requests: ${svgRequests.length}, missing flag PNG loads: ${missingFlagLoad.length}, missing map images: ${missingMapImages.length}`);
	console.log(`PASS: ${results.pass}`);
	if (!results.pass) process.exit(1);
}

main().catch((err) => {
	console.error(err);
	process.exit(1);
});
