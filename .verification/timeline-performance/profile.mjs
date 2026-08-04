/**
 * Timeline scrub performance profiler — global-state scrub path.
 * Run: node .verification/timeline-performance/profile.mjs global-after
 */
import { chromium } from 'playwright';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const OUT_DIR = '/home/bob2142/Dev/Projects/Historical Earth/.verification/timeline-performance';
const BASE_URL = process.env.BASE_URL || 'http://localhost:5173/';
const LABEL = process.argv[2] || 'global-after';
const RANGE_START = new Date('1600-01-01T00:00:00Z').getTime();
const RANGE_END = Date.now();

function dateToPosition(dateStr) {
	const t = new Date(dateStr + 'T12:00:00Z').getTime();
	return Math.min(1, Math.max(0, (t - RANGE_START) / (RANGE_END - RANGE_START)));
}

async function waitForGlobe(page) {
	await page.waitForSelector('canvas.maplibregl-canvas', { timeout: 120_000 });
	await page.waitForFunction(
		() => (globalThis.__HE_MAP__?.querySourceFeatures('borders')?.length ?? 0) > 0,
		{ timeout: 60_000 }
	);
}

async function waitForScrubSource(page, timeoutMs = 120_000) {
	await page.waitForFunction(
		() => globalThis.__HE_SCRUB__?.isBorderScrubSourceReady?.() === true,
		{ timeout: timeoutMs }
	);
}

async function readState(page) {
	return page.evaluate(() => {
		const map = globalThis.__HE_MAP__;
		const perf = globalThis.__HE_PERF__;
		const scrub = globalThis.__HE_SCRUB__;
		const scrubState = scrub?.getScrubSnapshotState?.() ?? null;
		const globalIndex = map?.getGlobalState?.()?.scrubSnapshotIndex ?? null;

		const rendered = map?.queryRenderedFeatures?.(
			[
				[map.getCanvas().width * 0.35, map.getCanvas().height * 0.45],
				[map.getCanvas().width * 0.65, map.getCanvas().height * 0.55]
			],
			{ layers: ['borders-scrub-fill-1800-1899', 'borders-scrub-fill-1900-1949', 'borders-scrub-fill-1600-1799', 'borders-scrub-fill-1950+'] }
		) ?? [];

		const visibleRendered = rendered.filter((f) => {
			const si = f.properties?.si;
			return si != null && si === scrubState?.appliedIndex;
		});

		return {
			displayDate: document.querySelector('.date-display__value')?.textContent?.trim() ?? '',
			appliedIndex: scrubState?.appliedIndex ?? null,
			requestedIndex: scrubState?.requestedIndex ?? null,
			globalIndex,
			visibleEra: scrubState?.visibleEra ?? null,
			renderedMatchCount: visibleRendered.length,
			displayQuality: perf?.getSnapshot?.()?.displayQuality ?? null,
			displayedSnapshot: perf?.getSnapshot?.()?.displayedSnapshotDate ?? null,
			requestedDate: perf?.getSnapshot?.()?.requestedDate ?? null,
			scrubState: scrub?.getScrubSourceMetrics?.()?.state ?? null,
			scrubMetrics: scrub?.getScrubSourceMetrics?.() ?? null
		};
	});
}

function stateStats(events, phase) {
	const durations = events
		.filter((e) => e.phase === phase && typeof e.durationMs === 'number')
		.map((e) => e.durationMs)
		.sort((a, b) => a - b);
	return {
		count: durations.length,
		p50: durations[Math.floor(durations.length * 0.5)] ?? 0,
		p95: durations[Math.floor(durations.length * 0.95)] ?? 0,
		max: durations[durations.length - 1] ?? 0
	};
}

async function dragSpan(page, fromPos, toPos, moveIntervalMs, prefix) {
	const events = [];
	const dragStart = Date.now();
	let lastKey = '';
	let visibleUpdates = 0;
	let maxGapMs = 0;
	let lastUpdateAt = dragStart;

	const steps = Math.max(20, Math.round((toPos - fromPos) * 80));

	await page.evaluate(() => {
		document.querySelector('.timeline__slider')?.dispatchEvent(
			new PointerEvent('pointerdown', { bubbles: true, pointerId: 1 })
		);
	});

	for (let i = 1; i <= steps; i++) {
		const position = fromPos + (toPos - fromPos) * (i / steps);
		const moveAt = Date.now();
		await page.evaluate((pos) => {
			const slider = document.querySelector('.timeline__slider');
			if (!slider) return;
			slider.value = String(pos);
			slider.dispatchEvent(new Event('input', { bubbles: true }));
		}, position);
		await page.waitForTimeout(moveIntervalMs);

		const state = await readState(page);
		const readAt = Date.now();
		const key = `${state.displayedSnapshot}:${state.appliedIndex}:${state.displayQuality}`;
		if (key !== lastKey && lastKey !== '') {
			visibleUpdates++;
			maxGapMs = Math.max(maxGapMs, readAt - lastUpdateAt);
			lastUpdateAt = readAt;
		}
		lastKey = key;

		events.push({ step: i - 1, moveAt, readAt, lagMs: readAt - moveAt, position, ...state });

		if (i % 5 === 0 || i === steps) {
			await page.screenshot({
				path: join(OUT_DIR, `${LABEL}-${prefix}-step-${String(i).padStart(2, '0')}.png`)
			});
		}
	}

	await page.evaluate(() => {
		document.querySelector('.timeline__slider')?.dispatchEvent(
			new PointerEvent('pointerup', { bubbles: true, pointerId: 1 })
		);
	});
	await page.waitForTimeout(50);
	const after50 = await readState(page);
	await page.waitForTimeout(250);
	const after300 = await readState(page);

	await page.screenshot({ path: join(OUT_DIR, `${LABEL}-${prefix}-after-release.png`) });

	const perfEvents = await page.evaluate(() => globalThis.__HE_PERF__?.getEvents?.() ?? []);

	return {
		visibleUpdatesDuringDrag: visibleUpdates,
		maxGapMs,
		events,
		lagStats: lagStats(events),
		setGlobalStateStats: stateStats(perfEvents, 'scrub-setGlobalState'),
		beforeRelease: events.at(-1),
		afterRelease50: { ...after50, ms: 50 },
		afterRelease300: { ...after300, ms: 300 }
	};
}

function lagStats(events) {
	const lags = events.map((e) => e.lagMs).sort((a, b) => a - b);
	return {
		p50: lags[Math.floor(lags.length * 0.5)] ?? 0,
		p95: lags[Math.floor(lags.length * 0.95)] ?? 0,
		max: lags[lags.length - 1] ?? 0
	};
}

async function main() {
	await mkdir(OUT_DIR, { recursive: true });
	const browser = await chromium.launch({ headless: true });
	const page = await browser.newPage({ viewport: { width: 1400, height: 900 } });

	console.log(`Profiling ${LABEL} — ${BASE_URL}`);

	await page.goto(BASE_URL, { waitUntil: 'domcontentloaded', timeout: 120_000 });
	await waitForGlobe(page);

	console.log('Cold (pre-scrub-source) drag 1860-1865…');
	const coldPreScrub = await dragSpan(
		page,
		dateToPosition('1860-01-01'),
		dateToPosition('1865-01-01'),
		35,
		'cold-pre-scrub'
	);

	const loadStart = Date.now();
	await waitForScrubSource(page, 120_000);
	const scrubMetrics = await page.evaluate(() => globalThis.__HE_SCRUB__?.getScrubSourceMetrics?.() ?? null);
	const loadReadyMs = Date.now() - loadStart;
	console.log('Scrub source ready:', scrubMetrics, `wait=${loadReadyMs}ms`);

	const spans = [
		['1600-2026', dateToPosition('1600-01-01'), dateToPosition('2024-01-01')],
		['1860-1865', dateToPosition('1860-01-01'), dateToPosition('1865-01-01')],
		['1910-1925', dateToPosition('1910-01-01'), dateToPosition('1925-01-01')],
		['within-1800-era', dateToPosition('1850-01-01'), dateToPosition('1895-01-01')],
		['era-1799-1800', dateToPosition('1795-01-01'), dateToPosition('1805-01-01')],
		['era-1899-1900', dateToPosition('1895-01-01'), dateToPosition('1905-01-01')],
		['era-1949-1950', dateToPosition('1945-01-01'), dateToPosition('1955-01-01')]
	];

	const warm = {};
	for (const [name, from, to] of spans) {
		console.log(`Warm global-state drag ${name}…`);
		await page.evaluate(() => globalThis.__HE_PERF__?.clear?.());
		warm[name] = await dragSpan(page, from, to, 35, name);
		console.log(
			`  updates=${warm[name].visibleUpdatesDuringDrag} lag p95=${warm[name].lagStats.p95}ms setState p95=${warm[name].setGlobalStateStats.p95}ms maxGap=${warm[name].maxGapMs}ms applied=${warm[name].events.at(-1)?.appliedIndex}`
		);
	}

	for (const [date, label] of [
		['1862-01-01', '1862'],
		['1914-01-01', '1914'],
		['2024-01-01', '2024']
	]) {
		const pos = dateToPosition(date);
		await page.evaluate((p) => {
			const s = document.querySelector('.timeline__slider');
			s?.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerId: 1 }));
			if (s) {
				s.value = String(p);
				s.dispatchEvent(new Event('input', { bubbles: true }));
			}
		}, pos);
		await page.waitForTimeout(150);
		await page.screenshot({ path: join(OUT_DIR, `${LABEL}-${label}-scrub-drag.png`) });
		await page.evaluate(() => {
			document.querySelector('.timeline__slider')?.dispatchEvent(
				new PointerEvent('pointerup', { bubbles: true, pointerId: 1 })
			);
		});
		await page.waitForTimeout(1200);
		await page.screenshot({ path: join(OUT_DIR, `${LABEL}-${label}-full-settle.png`) });
	}

	const coreSpans = ['1600-2026', '1860-1865', '1910-1925'];
	const results = {
		label: LABEL,
		timestamp: new Date().toISOString(),
		scrubSourceLoad: { waitMs: loadReadyMs, metrics: scrubMetrics },
		coldPreScrub,
		warm,
		acceptance: {
			warmP95Target150: coreSpans.every((s) => warm[s].lagStats.p95 <= 150),
			warmMaxGapTarget300: coreSpans.every((s) => warm[s].maxGapMs <= 300),
			minVisibleUpdates5: coreSpans.every((s) => warm[s].visibleUpdatesDuringDrag >= 5),
			setGlobalStateP95Target2: coreSpans.every((s) => warm[s].setGlobalStateStats.p95 <= 2),
			withinEraMaxGap300: warm['within-1800-era']?.maxGapMs <= 300,
			eraBoundary1799MaxGap: warm['era-1799-1800']?.maxGapMs,
			eraBoundary1899MaxGap: warm['era-1899-1900']?.maxGapMs,
			eraBoundary1949MaxGap: warm['era-1949-1950']?.maxGapMs
		}
	};

	await writeFile(join(OUT_DIR, `${LABEL}.json`), JSON.stringify(results, null, 2));
	console.log(`Saved ${join(OUT_DIR, `${LABEL}.json`)}`);
	console.log('Acceptance:', results.acceptance);

	await browser.close();
}

main().catch((e) => {
	console.error(e);
	process.exit(1);
});
