/**
 * Short smoke profile — confirms setFilter scrub path, no global-state.
 * Run: node .verification/timeline-performance/smoke-scrub.mjs
 */
import { chromium } from 'playwright';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const OUT_DIR = '/home/bob2142/Dev/Projects/Historical Earth/.verification/timeline-performance';
const BASE_URL = process.env.BASE_URL || 'http://localhost:5173/';
const RANGE_START = new Date('1600-01-01T00:00:00Z').getTime();
const RANGE_END = Date.now();

function dateToPosition(dateStr) {
	const t = new Date(dateStr + 'T12:00:00Z').getTime();
	return Math.min(1, Math.max(0, (t - RANGE_START) / (RANGE_END - RANGE_START)));
}

async function main() {
	await mkdir(OUT_DIR, { recursive: true });
	const browser = await chromium.launch({ headless: true });
	const page = await browser.newPage({ viewport: { width: 1400, height: 900 } });

	await page.goto(BASE_URL, { waitUntil: 'domcontentloaded', timeout: 120_000 });
	await page.waitForSelector('canvas.maplibregl-canvas', { timeout: 120_000 });
	await page.waitForFunction(
		() => globalThis.__HE_SCRUB__?.isBorderScrubSourceReady?.() === true,
		{ timeout: 120_000 }
	);

	await page.evaluate(() => globalThis.__HE_PERF__?.clear?.());

	const from = dateToPosition('1860-01-01');
	const to = dateToPosition('1865-01-01');
	const steps = 12;

	await page.evaluate(() => {
		document.querySelector('.timeline__slider')?.dispatchEvent(
			new PointerEvent('pointerdown', { bubbles: true, pointerId: 1 })
		);
	});

	let lastSnapshot = '';
	let updates = 0;
	for (let i = 1; i <= steps; i++) {
		const position = from + (to - from) * (i / steps);
		await page.evaluate((pos) => {
			const slider = document.querySelector('.timeline__slider');
			if (!slider) return;
			slider.value = String(pos);
			slider.dispatchEvent(new Event('input', { bubbles: true }));
		}, position);
		await page.waitForTimeout(40);
		const snap = await page.evaluate(
			() => globalThis.__HE_PERF__?.getSnapshot?.()?.displayedSnapshotDate ?? ''
		);
		const quality = await page.evaluate(
			() => globalThis.__HE_PERF__?.getSnapshot?.()?.displayQuality ?? null
		);
		if (snap && snap !== lastSnapshot && lastSnapshot) updates++;
		lastSnapshot = snap;
		if (i === steps) {
			await page.screenshot({ path: join(OUT_DIR, 'smoke-scrub-step.png') });
		}
	}

	await page.evaluate(() => {
		document.querySelector('.timeline__slider')?.dispatchEvent(
			new PointerEvent('pointerup', { bubbles: true, pointerId: 1 })
		);
	});
	await page.waitForTimeout(800);

	const probe = await page.evaluate(() => {
		const perf = globalThis.__HE_PERF__;
		const events = perf?.getEvents?.() ?? [];
		const setFilter = events.filter((e) => e.phase === 'scrub-setFilter');
		const setGlobal = events.filter((e) => e.phase === 'scrub-setGlobalState');
		const map = globalThis.__HE_MAP__;
		const hasGlobalStateApi = typeof map?.setGlobalStateProperty === 'function';
		let globalStateUsed = false;
		if (hasGlobalStateApi) {
			try {
				const before = JSON.stringify(map.getGlobalState?.() ?? {});
				map.setGlobalStateProperty('__he_smoke_probe__', 1);
				const after = JSON.stringify(map.getGlobalState?.() ?? {});
				globalStateUsed = before !== after;
				map.setGlobalStateProperty('__he_smoke_probe__', null);
			} catch {
				globalStateUsed = false;
			}
		}
		return {
			displayQuality: perf?.getSnapshot?.()?.displayQuality ?? null,
			displayedSnapshot: perf?.getSnapshot?.()?.displayedSnapshotDate ?? null,
			setFilterCount: setFilter.length,
			setFilterP95:
				setFilter.length > 0
					? [...setFilter.map((e) => e.durationMs ?? 0)].sort((a, b) => a - b)[
							Math.floor(setFilter.length * 0.95)
						]
					: 0,
			setGlobalStateEventCount: setGlobal.length,
			scrubSourceReady: globalThis.__HE_SCRUB__?.isBorderScrubSourceReady?.() ?? false
		};
	});

	const results = {
		timestamp: new Date().toISOString(),
		visibleUpdatesDuringDrag: updates,
		...probe,
		pass:
			probe.setFilterCount >= 3 &&
			probe.setGlobalStateEventCount === 0 &&
			probe.displayQuality === 'full'
	};

	await writeFile(join(OUT_DIR, 'smoke-scrub.json'), JSON.stringify(results, null, 2));
	console.log('Smoke scrub results:', results);

	await browser.close();
	process.exit(results.pass ? 0 : 1);
}

main().catch((e) => {
	console.error(e);
	process.exit(1);
});
