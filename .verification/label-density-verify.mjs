/**
 * Label density verification — tier gating + collision at European zoom levels.
 * Run: BASE_URL=http://localhost:5173/ node .verification/label-density-verify.mjs
 */
import { chromium } from 'playwright';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { spawn } from 'node:child_process';

const ROOT = '/home/bob2142/Dev/Projects/Historical Earth';
const OUT_DIR = join(ROOT, '.verification/label-density');
const BASE_URL = process.env.BASE_URL || 'http://localhost:5173/';
const RANGE_START = new Date('1600-01-01T00:00:00Z');
const RANGE_END = new Date();

const LABEL_LAYERS = [
	'border-labels-t0',
	'border-labels-t1',
	'border-labels-t2',
	'border-labels-t3'
];

const SCENARIOS = [
	{ date: '1600-06-01', tag: '1600' },
	{ date: '1700-06-01', tag: '1700' },
	{ date: '1750-06-01', tag: '1750' },
	{ date: '1800-06-01', tag: '1800' },
	{ date: '1914-06-28', tag: '1914' },
	{ date: '1939-09-01', tag: '1939' }
];

const VIEWS = [
	{ name: 'germany', center: [10.5, 50.5], zooms: [3, 4.5, 6] },
	{ name: 'italy', center: [12.5, 42.5], zooms: [3, 4.5, 6] }
];

const checks = {};
const consoleErrors = [];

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

function startDevServer() {
	return new Promise((resolve, reject) => {
		const child = spawn('npm', ['run', 'dev'], {
			cwd: ROOT,
			stdio: ['ignore', 'pipe', 'pipe'],
			env: { ...process.env, FORCE_COLOR: '0' }
		});
		let log = '';
		child.stdout.on('data', (c) => {
			log += c.toString();
		});
		child.stderr.on('data', (c) => {
			log += c.toString();
		});
		const deadline = Date.now() + 90_000;
		const poll = () => {
			if (log.includes('Local:') || log.includes('localhost:5173')) {
				resolve({ child, getLog: () => log });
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
	await page.waitForLoadState('networkidle', { timeout: 120_000 }).catch(() => {});
	await page.waitForTimeout(2000);
}

async function scrubToDate(page, dateStr) {
	const pos = dateToPosition(dateStr);
	const slider = page.locator('.timeline__slider');
	const box = await slider.boundingBox();
	if (!box) throw new Error('slider bbox missing');
	const x = box.x + box.width * pos;
	const y = box.y + box.height / 2;
	await page.mouse.click(x, y);
	await page.waitForTimeout(6000);
	await page
		.waitForFunction(
			() => globalThis.__HE_PERF__?.getSnapshot?.()?.displayQuality === 'full',
			{ timeout: 60_000 }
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
	await page
		.waitForFunction(
			() => {
				const map = globalThis.__HE_MAP__;
				if (!map) return false;
				const labels = map.querySourceFeatures('border-labels') ?? [];
				if (labels.length === 0) return false;
				const rendered =
					map.queryRenderedFeatures(undefined, { layers: ['border-labels-t0'] })?.length ?? 0;
				if (rendered > 0) return true;
				const sample = labels.find((f) => f.properties?.flagId);
				if (!sample) return true;
				return map.hasImage(String(sample.properties.flagId));
			},
			{ timeout: 30_000 }
		)
		.catch(() => {});
	await page.waitForTimeout(1000);
}

const LABEL_TIER_MIN_ZOOM = { 0: 2, 1: 5, 2: 6, 3: 7.5 };

async function readLabelStats(page) {
	return page.evaluate(
		({ layerIds, tierMinZoom }) => {
			const map = globalThis.__HE_MAP__;
			if (!map) return { error: 'no map' };

			const source = map.getSource('border-labels');
			const sourceData = source?.serialize?.()?.data ?? source?._data ?? source?._options?.data;
			const allFeatures = sourceData?.features ?? [];
			const zoom = map.getZoom();
			const bounds = map.getBounds();

			const inViewport = allFeatures.filter((f) => {
				const coords = f.geometry?.coordinates;
				if (!coords || coords.length < 2) return false;
				return bounds.contains([coords[0], coords[1]]);
			});

			const tierEligible = inViewport.filter((f) => {
				const tier = Number(f.properties?.labelTier);
				const minZoom = tierMinZoom[tier];
				return Number.isFinite(minZoom) ? zoom >= minZoom : false;
			});

			const rendered = [];
			for (const layerId of layerIds) {
				if (!map.getLayer(layerId)) continue;
				for (const f of map.queryRenderedFeatures(undefined, { layers: [layerId] })) {
					rendered.push({
						name: f.properties?.name ?? null,
						tier: f.properties?.labelTier ?? null,
						layerId
					});
				}
			}

			const uniqueEligible = [...new Set(tierEligible.map((f) => f.properties?.name).filter(Boolean))];
			const uniqueRendered = [...new Set(rendered.map((r) => r.name).filter(Boolean))];
			const perf = globalThis.__HE_PERF__?.getSnapshot?.() ?? null;

			return {
				zoom,
				sourceLabelCount: perf?.borderLabelCount ?? allFeatures.length,
				viewportEligibleCount: tierEligible.length,
				viewportEligibleNames: uniqueEligible.sort(),
				renderedCount: rendered.length,
				uniqueRenderedNames: uniqueRendered.sort(),
				rendered
			};
		},
		{ layerIds: LABEL_LAYERS, tierMinZoom: LABEL_TIER_MIN_ZOOM }
	);
}

async function screenshot(page, name) {
	const path = join(OUT_DIR, name);
	await page.screenshot({ path, fullPage: false });
	return path;
}

function hasMajorLabel(names, pattern) {
	return names.some((n) => pattern.test(String(n)));
}

async function main() {
	await mkdir(OUT_DIR, { recursive: true });

	let devServer = null;
	const useExternal = Boolean(process.env.BASE_URL);

	if (!useExternal) {
		devServer = await startDevServer();
	}

	const browser = await chromium.launch({ headless: true });
	const context = await browser.newContext({
		viewport: { width: 1920, height: 1080 },
		deviceScaleFactor: 1
	});
	const page = await context.newPage();

	page.on('console', (msg) => {
		if (msg.type() === 'error') consoleErrors.push(msg.text());
	});

	const results = { scenarios: [], checks: {}, consoleErrors: [] };

	try {
		await page.goto(BASE_URL, { waitUntil: 'domcontentloaded', timeout: 120_000 });
		await waitForGlobe(page);

		for (const scenario of SCENARIOS) {
			const scenarioResult = { date: scenario.date, tag: scenario.tag, views: [] };
			await scrubToDate(page, scenario.date);

			for (const view of VIEWS) {
				for (const zoom of view.zooms) {
					await panMap(page, view.center, zoom);
					const stats = await readLabelStats(page);
					const shotName = `${scenario.tag}-${view.name}-z${String(zoom).replace('.', '_')}.png`;
					const shotPath = await screenshot(page, shotName);

					scenarioResult.views.push({
						view: view.name,
						zoom,
						...stats,
						screenshot: shotPath
					});

					console.log(
						`${scenario.tag} ${view.name} z${zoom}: source=${stats.sourceLabelCount} eligible=${stats.viewportEligibleCount} rendered=${stats.renderedCount} [${stats.viewportEligibleNames?.slice(0, 8).join(', ')}]`
					);
				}
			}

			results.scenarios.push(scenarioResult);
		}

		// Key assertion: 1700 Germany at zoom 4.5 — readable density
		const key1700 = results.scenarios.find((s) => s.tag === '1700');
		const germany45 = key1700?.views.find((v) => v.view === 'germany' && v.zoom === 4.5);
		const eligible1700Germany = germany45?.viewportEligibleCount ?? 999;
		const hasFrance = hasMajorLabel(germany45?.viewportEligibleNames ?? [], /france/i);
		const hasAustria = hasMajorLabel(germany45?.viewportEligibleNames ?? [], /austria|habsburg/i);
		const hasSpain = hasMajorLabel(
			key1700?.views.find((v) => v.view === 'germany' && v.zoom === 3)?.viewportEligibleNames ?? [],
			/spain/i
		);

		recordCheck(
			'1700-germany-z4.5-density',
			eligible1700Germany <= 8,
			`viewport-eligible ${eligible1700Germany} labels (max 8)`,
			germany45?.screenshot ?? null
		);

		recordCheck(
			'1700-germany-z4.5-majors',
			hasFrance || hasAustria,
			`France=${hasFrance}, Austria/Habsburg=${hasAustria}`,
			germany45?.screenshot ?? null
		);

		recordCheck(
			'1700-germany-z3-spain',
			hasSpain,
			`Spain visible at continent zoom`,
			key1700?.views.find((v) => v.view === 'germany' && v.zoom === 3)?.screenshot ?? null
		);

		// More labels at higher zoom
		const italy45 = key1700?.views.find((v) => v.view === 'italy' && v.zoom === 4.5);
		const italy6 = key1700?.views.find((v) => v.view === 'italy' && v.zoom === 6);
		const moreAtZoom6 = (italy6?.viewportEligibleCount ?? 0) >= (italy45?.viewportEligibleCount ?? 0);
		recordCheck(
			'1700-italy-more-at-z6',
			moreAtZoom6,
			`italy z4.5=${italy45?.viewportEligibleCount} z6=${italy6?.viewportEligibleCount}`,
			italy6?.screenshot ?? null
		);

		// Modern eras still show labels
		const s1939 = results.scenarios.find((s) => s.tag === '1939');
		const germany1939 = s1939?.views.find((v) => v.view === 'germany' && v.zoom === 4.5);
		recordCheck(
			'1939-germany-labels-present',
			(germany1939?.viewportEligibleCount ?? 0) >= 2,
			`viewport-eligible ${germany1939?.viewportEligibleCount ?? 0} labels`,
			germany1939?.screenshot ?? null
		);

		results.checks = checks;
		results.consoleErrors = [...new Set(consoleErrors)].filter((e) => {
			const lower = e.toLowerCase();
			if (lower.includes('favicon')) return false;
			if (lower.includes('failed to load resource') && lower.includes('tile')) return false;
			return true;
		});

		const allPass = Object.values(checks).every((c) => c.pass);
		results.pass = allPass;

		await writeFile(join(OUT_DIR, 'results.json'), JSON.stringify(results, null, 2));
		console.log(`\nResults written to ${join(OUT_DIR, 'results.json')}`);
		console.log(allPass ? 'ALL CHECKS PASSED' : 'SOME CHECKS FAILED');

		if (!allPass) process.exitCode = 1;
	} finally {
		await browser.close();
		if (devServer?.child) devServer.child.kill('SIGTERM');
	}
}

main().catch((err) => {
	console.error(err);
	process.exit(1);
});
