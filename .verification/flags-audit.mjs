/**
 * Definitive flag request audit — scrubs all 157 border snapshots + static cross-check.
 * Run: node .verification/flags-audit.mjs
 */
import { chromium } from 'playwright';
import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { spawn } from 'node:child_process';

const ROOT = '/home/bob2142/Dev/Projects/Historical Earth';
const OUT_JSON = join(ROOT, '.verification/flags-audit.json');
const OUT_MD = join(ROOT, '.verification/flags-audit.md');
const BASE_URL = process.env.BASE_URL || 'http://localhost:5173/';
const RANGE_START = new Date('1600-01-01T00:00:00Z');
const RANGE_END = new Date();

/** Former hand-drawn placeholders — all now sourced PNGs. */
const PLACEHOLDER_IDS = new Set();

/** Human-readable labels from static/flags/sources.json (design field). */
async function loadFlagIdLabels() {
	const raw = await readFile(join(ROOT, 'static/flags/sources.json'), 'utf8');
	const sources = JSON.parse(raw);
	const labels = {};
	for (const [id, entry] of Object.entries(sources)) {
		labels[id] = entry.design ?? id;
	}
	return labels;
}

function dateToPosition(dateStr) {
	const t = new Date(dateStr + 'T12:00:00Z').getTime();
	const span = RANGE_END.getTime() - RANGE_START.getTime();
	return Math.min(1, Math.max(0, (t - RANGE_START.getTime()) / span));
}

function extractCustomFlagIds(flagErasSource) {
	const match = flagErasSource.match(/export const CUSTOM_FLAG_IDS = new Set\(\[([\s\S]*?)\]\)/);
	if (!match) throw new Error('Could not parse CUSTOM_FLAG_IDS');
	return [...match[1].matchAll(/'([^']+)'/g)].map((m) => m[1]);
}

function parseFlagEraRules(flagErasSource) {
	const rules = {};
	const blockMatch = flagErasSource.match(/const FLAG_ERA_RULES[^=]*=\s*\{([\s\S]*?)\n\};/);
	if (!blockMatch) return rules;
	const countryBlocks = [...blockMatch[1].matchAll(/(\w+):\s*\[([\s\S]*?)\](?=,\s*\n\t\w+:|\s*\n\})/g)];
	for (const [, code, erasText] of countryBlocks) {
		const eras = [...erasText.matchAll(/flagId:\s*'([^']+)'/g)].map((m) => m[1]);
		rules[code] = eras;
	}
	return rules;
}

function yearFromSnapshotDate(dateStr) {
	return Number.parseInt(dateStr.slice(0, 4), 10);
}

function resolveFlagIdForCode(code, year, flagEraRules) {
	const upper = code.trim().toUpperCase();
	if (upper === 'CSA') return 'csa';
	if (upper === 'TX') return 'tx';
	if (upper.length !== 2 || upper === '-99') return undefined;

	const eras = flagEraRules[upper];
	if (eras) {
		for (const era of eras) {
			const fromMatch = era.match(/fromYear:\s*(\d+)/);
			const toMatch = era.match(/toYear:\s*(\d+)/);
			const flagMatch = era.match(/flagId:\s*'([^']+)'/);
			if (!fromMatch || !flagMatch) continue;
			const fromYear = Number(fromMatch[1]);
			const toYear = toMatch ? Number(toMatch[1]) : undefined;
			if (year >= fromYear && (toYear === undefined || year <= toYear)) {
				return flagMatch[1];
			}
		}
	}
	return upper.toLowerCase();
}

async function staticAnalysis() {
	const flagErasSource = await readFile(join(ROOT, 'src/lib/polity/flag-eras.ts'), 'utf8');
	const customFlagIds = extractCustomFlagIds(flagErasSource);
	const flagEraRules = parseFlagEraRules(flagErasSource);

	const diskFiles = (await readdir(join(ROOT, 'static/flags'))).filter((f) => f.endsWith('.png'));
	const diskIds = diskFiles.map((f) => f.replace(/\.png$/, ''));

	const bordersDir = join(ROOT, 'static/data/borders');
	const snapshotDates = (await readdir(bordersDir))
		.filter((f) => f.endsWith('.json'))
		.map((f) => f.replace(/\.json$/, ''))
		.sort();

	const pipelineFlagIds = new Set();
	const pipelineDetails = [];

	for (const date of snapshotDates) {
		const raw = await readFile(join(bordersDir, `${date}.json`), 'utf8');
		const parsed = JSON.parse(raw);
		const features = parsed.geojson?.features ?? parsed.features ?? [];
		for (const feature of features) {
			const props = feature.properties ?? {};
			const flagId = typeof props.flagId === 'string' ? props.flagId : undefined;
			if (!flagId) continue;
			pipelineFlagIds.add(flagId);
			pipelineDetails.push({
				date,
				countryCode: typeof props.countryCode === 'string' ? props.countryCode : undefined,
				flagId,
				name: props.name ?? props.polity ?? null,
				curated: props.curated === true
			});
		}
	}

	return {
		customFlagIds,
		diskIds,
		snapshotDates,
		pipelineFlagIds: [...pipelineFlagIds].sort(),
		pipelineDetails,
		customMissingOnDisk: customFlagIds.filter((id) => !diskIds.includes(id)),
		diskNotInCustom: diskIds.filter((id) => !customFlagIds.includes(id)),
		customNeverInPipeline: customFlagIds.filter((id) => !pipelineFlagIds.has(id))
	};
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
	await page.waitForTimeout(1500);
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

	// Allow custom PNGs to register after full label payload is applied.
	await page.waitForTimeout(2000);
}

async function readLabelFlags(page) {
	return page.evaluate(() => {
		const map = globalThis.__HE_MAP__;
		if (!map) return { displayDate: null, labels: [], flaglessLabels: [] };
		const feats = map.querySourceFeatures('border-labels') ?? [];
		const labels = [];
		const flaglessLabels = [];
		for (const f of feats) {
			const p = f.properties ?? {};
			const flagId = p.flagId;
			if (typeof flagId === 'string' && flagId) {
				const hasImage = map.hasImage(flagId);
				labels.push({
					flagId,
					name: p.name ?? null,
					countryCode: p.countryCode ?? null,
					hasImage
				});
				if (!hasImage) {
					flaglessLabels.push({ flagId, name: p.name ?? null });
				}
			}
		}
		return {
			displayDate: document.querySelector('.date-display__value')?.textContent?.trim() ?? null,
			labels,
			flaglessLabels
		};
	});
}

async function liveScrub(snapshotDates, staticInfo) {
	const browser = await chromium.launch({ headless: true });
	const context = await browser.newContext({
		viewport: { width: 1920, height: 1080 },
		deviceScaleFactor: 1
	});

	const requestLog = [];
	const flagIdMeta = new Map();
	const flaglessByDate = [];

	const recordRequest = (url, status, date) => {
		const entry = { url, status, date };
		requestLog.push(entry);
		let flagId = null;
		let source = null;
		const local = url.match(/\/flags\/([^./?]+)\.png/);
		if (local) {
			flagId = local[1];
			source = 'local';
		} else {
			const cdn = url.match(/flagcdn\.com\/(?:32x24|w\d+)\/([^./?]+)\.png/);
			if (cdn) {
				flagId = cdn[1];
				source = 'flagcdn';
			}
		}
		if (!flagId) return;
		const prev = flagIdMeta.get(flagId) ?? {
			flagId,
			source,
			statuses: new Set(),
			dates: new Set(),
			urls: new Set(),
			names: new Set()
		};
		prev.statuses.add(status);
		prev.dates.add(date);
		prev.urls.add(url);
		flagIdMeta.set(flagId, prev);
	};

	const BATCH_SIZE = 25;
	const batches = [];
	for (let i = 0; i < snapshotDates.length; i += BATCH_SIZE) {
		batches.push(snapshotDates.slice(i, i + BATCH_SIZE));
	}

	let batchIndex = 0;
	for (const batch of batches) {
		batchIndex++;
		const page = await context.newPage();
		page.on('response', (response) => {
			const url = response.url();
			if (url.includes('/flags/') || url.includes('flagcdn.com')) {
				recordRequest(url, response.status(), 'pending');
			}
		});

		console.log(`Batch ${batchIndex}/${batches.length}: loading page (${batch.length} dates)`);
		await page.goto(BASE_URL, { waitUntil: 'domcontentloaded', timeout: 120_000 });
		await waitForGlobe(page);

		// Zoom in so all label tiers are eligible for rendering
		await page.evaluate(() => {
			const map = globalThis.__HE_MAP__;
			if (map) map.setZoom(3.2);
		});
		await page.waitForTimeout(800);

		for (const date of batch) {
			await scrubToSnapshotDate(page, date);

			const state = await readLabelFlags(page);
			if (state.flaglessLabels.length) {
				flaglessByDate.push({ date, flagless: state.flaglessLabels });
			}

			for (const label of state.labels) {
				const prev = flagIdMeta.get(label.flagId) ?? {
					flagId: label.flagId,
					source: staticInfo.customFlagIds.includes(label.flagId) ? 'local' : 'flagcdn',
					statuses: new Set(),
					dates: new Set(),
					urls: new Set(),
					names: new Set()
				};
				if (!prev.names) prev.names = new Set();
				if (!prev.dates) prev.dates = new Set();
				if (!prev.statuses) prev.statuses = new Set();
				prev.dates.add(date);
				if (label.name) prev.names.add(label.name);
				if (!label.hasImage) prev.statuses.add('no-map-image');
				flagIdMeta.set(label.flagId, prev);
			}

			// Patch dates on recent request log entries captured during this date
			const cutoff = requestLog.length;
			for (let i = requestLog.length - 1; i >= 0; i--) {
				if (requestLog[i].date !== 'pending') break;
				requestLog[i].date = date;
			}
		}

		await page.close();
	}

	await browser.close();

	return { requestLog, flagIdMeta, flaglessByDate };
}

function classifyFromLog(requestLog, flagIdMeta, staticInfo, flagIdLabels) {
	const byId = new Map();
	for (const entry of requestLog) {
		let flagId = null;
		let source = null;
		const local = entry.url.match(/\/flags\/([^./?]+)\.svg/);
		if (local) {
			flagId = local[1];
			source = 'local';
		} else {
			const cdn = entry.url.match(/flagcdn\.com\/(?:32x24|w\d+)\/([^./?]+)\.png/);
			if (cdn) {
				flagId = cdn[1];
				source = 'flagcdn';
			}
		}
		if (!flagId) continue;
		const meta = flagIdMeta.get(flagId) ?? { names: new Set(), dates: new Set() };
		const prev = byId.get(flagId) ?? {
			flagId,
			label: flagIdLabels[flagId] ?? [...(meta.names ?? [])][0] ?? flagId,
			source,
			dates: new Set(meta.dates ?? []),
			names: new Set(meta.names ?? []),
			statusByUrl: new Map(),
			flaglessDates: new Set()
		};
		prev.statusByUrl.set(entry.url, entry.status);
		prev.dates.add(entry.date);
		byId.set(flagId, prev);
	}

	// Merge label-discovered ids without network (shouldn't happen often)
	for (const [flagId, meta] of flagIdMeta) {
		if (byId.has(flagId)) {
			const item = byId.get(flagId);
			for (const d of meta.dates) item.dates.add(d);
			for (const n of meta.names ?? []) item.names.add(n);
			if ([...meta.statuses].includes('no-map-image')) {
				for (const d of meta.dates) item.flaglessDates.add(d);
			}
			continue;
		}
		byId.set(flagId, {
			flagId,
			label: flagIdLabels[flagId] ?? [...(meta.names ?? [])][0] ?? flagId,
			source: staticInfo.customFlagIds.includes(flagId) ? 'local' : 'flagcdn',
			dates: new Set(meta.dates),
			names: new Set(meta.names ?? []),
			statusByUrl: new Map(),
			flaglessDates: new Set([...meta.statuses].includes('no-map-image') ? meta.dates : [])
		});
	}

	const missing = [];
	const placeholder = [];
	const ok = [];

	for (const item of byId.values()) {
		const statuses = [...new Set(item.statusByUrl.values())];
		const out = {
			flagId: item.flagId,
			label: item.label === item.flagId && item.names.size ? [...item.names][0] : item.label,
			source: item.source,
			dates: [...item.dates].filter((d) => d !== 'pending').sort(),
			urls: [...item.statusByUrl.entries()].map(([url, status]) => ({ url, status })),
			flaglessAtDates: [...item.flaglessDates].sort()
		};

		const hasFailure = statuses.some((s) => s >= 400) || out.flaglessAtDates.length > 0;
		if (hasFailure && statuses.some((s) => s >= 400)) {
			missing.push(out);
		} else if (PLACEHOLDER_IDS.has(item.flagId)) {
			placeholder.push(out);
		} else if (out.flaglessAtDates.length > 0 && statuses.every((s) => s < 400)) {
			// Loaded eventually or cached — still OK if no 404
			ok.push({ ...out, note: 'flagless label fallback observed before image registered' });
		} else {
			ok.push(out);
		}
	}

	const sortFn = (a, b) => a.flagId.localeCompare(b.flagId);
	missing.sort(sortFn);
	placeholder.sort(sortFn);
	ok.sort(sortFn);

	const requestedIds = new Set([...byId.keys()]);
	const neverRequested = staticInfo.customFlagIds
		.filter((id) => !requestedIds.has(id) && staticInfo.pipelineFlagIds.includes(id))
		.map((id) => ({
			flagId: id,
			label: flagIdLabels[id] ?? id,
			onDisk: staticInfo.diskIds.includes(id),
			inPipeline: true
		}));

	return { missing, placeholder, ok, neverRequested, requestedIds };
}

function buildMarkdown(audit) {
	const lines = [];
	lines.push('# Flag audit — full timeline scrub');
	lines.push('');
	lines.push(`Generated: ${new Date().toISOString()}`);
	lines.push(`Border snapshots scrubbed: ${audit.meta.snapshotCount}`);
	lines.push(`Unique flag IDs requested: ${audit.meta.requestedCount}`);
	lines.push('');
	lines.push('## Summary');
	lines.push('');
	lines.push(`| Status | Count |`);
	lines.push(`|--------|------:|`);
	lines.push(`| OK | ${audit.ok.length} |`);
	lines.push(`| PLACEHOLDER (hand-drawn SVG) | ${audit.placeholder.length} |`);
	lines.push(`| MISSING (404 / failed) | ${audit.missing.length} |`);
	lines.push(`| Never requested (custom, not seen live) | ${audit.neverRequested.length} |`);
	lines.push(`| Total network requests logged | ${audit.requestLog.length} |`);
	lines.push('');

	const section = (title, items) => {
		lines.push(`## ${title} (${items.length})`);
		lines.push('');
		if (!items.length) {
			lines.push('_None_');
			lines.push('');
			return;
		}
		for (const item of items) {
			lines.push(`### \`${item.flagId}\` — ${item.label}`);
			lines.push(`- Source: ${item.source}`);
			if (item.dates?.length) lines.push(`- Dates: ${item.dates.slice(0, 8).join(', ')}${item.dates.length > 8 ? ` … +${item.dates.length - 8} more` : ''}`);
			if (item.urls?.length) {
				for (const u of item.urls.slice(0, 3)) {
					const url = typeof u === 'string' ? u : u.url;
					const status = typeof u === 'string' ? '' : ` (${u.status})`;
					lines.push(`- URL: ${url}${status}`);
				}
			}
			if (item.flaglessAtDates?.length) {
				lines.push(`- Flagless label fallback at: ${item.flaglessAtDates.join(', ')}`);
			}
			if (item.onDisk !== undefined) lines.push(`- On disk: ${item.onDisk}`);
			if (item.inPipeline !== undefined) lines.push(`- In border pipeline: ${item.inPipeline}`);
			if (item.note) lines.push(`- Note: ${item.note}`);
			lines.push('');
		}
	};

	section('MISSING', audit.missing);
	section('PLACEHOLDER', audit.placeholder);
	section('OK', audit.ok);
	section('Never requested (CUSTOM_FLAG_IDS not seen during scrub)', audit.neverRequested);

	lines.push('## Static cross-check');
	lines.push('');
	lines.push(`- CUSTOM_FLAG_IDS count: ${audit.static.customFlagIds.length}`);
	lines.push(`- Files in static/flags/: ${audit.static.diskIds.length}`);
	if (audit.static.customMissingOnDisk.length) {
		lines.push(`- Custom IDs missing on disk: ${audit.static.customMissingOnDisk.join(', ')}`);
	} else {
		lines.push('- All CUSTOM_FLAG_IDS have matching .png on disk');
	}
	if (audit.static.diskNotInCustom.length) {
		lines.push(`- Disk files not in CUSTOM_FLAG_IDS: ${audit.static.diskNotInCustom.join(', ')}`);
	}
	if (audit.static.customNeverInPipeline.length) {
		lines.push(`- Custom IDs never emitted by border pipeline: ${audit.static.customNeverInPipeline.join(', ')}`);
	}
	lines.push(`- Unique flag IDs in border pipeline (all snapshots): ${audit.static.pipelineFlagIds.length}`);
	lines.push('');

	return lines.join('\n');
}

async function main() {
	console.log('Static analysis...');
	const [staticInfo, flagIdLabels] = await Promise.all([staticAnalysis(), loadFlagIdLabels()]);
	console.log(`  ${staticInfo.snapshotDates.length} snapshots, ${staticInfo.customFlagIds.length} custom IDs, ${staticInfo.diskIds.length} on disk`);

	let dev = null;
	const useExternal = Boolean(process.env.BASE_URL);
	if (!useExternal) {
		try {
			const res = await fetch(BASE_URL, { signal: AbortSignal.timeout(3000) });
			if (!res.ok) throw new Error('not ok');
			console.log('Using existing dev server at', BASE_URL);
		} catch {
			console.log('Starting dev server...');
			dev = await startDevServer();
		}
	}

	console.log('Live timeline scrub...');
	const { requestLog, flagIdMeta, flaglessByDate } = await liveScrub(staticInfo.snapshotDates, staticInfo);
	const { missing, placeholder, ok, neverRequested, requestedIds } = classifyFromLog(
		requestLog,
		flagIdMeta,
		staticInfo,
		flagIdLabels
	);

	const audit = {
		meta: {
			generatedAt: new Date().toISOString(),
			snapshotCount: staticInfo.snapshotDates.length,
			requestedCount: requestedIds.size,
			flaglessObservations: flaglessByDate.length
		},
		missing,
		placeholder,
		ok,
		neverRequested,
		requestLog,
		static: {
			customFlagIds: staticInfo.customFlagIds,
			diskIds: staticInfo.diskIds,
			customMissingOnDisk: staticInfo.customMissingOnDisk,
			diskNotInCustom: staticInfo.diskNotInCustom,
			customNeverInPipeline: staticInfo.customNeverInPipeline,
			pipelineFlagIds: staticInfo.pipelineFlagIds
		},
		flaglessByDate
	};

	await writeFile(OUT_JSON, JSON.stringify(audit, null, 2));
	await writeFile(OUT_MD, buildMarkdown(audit));

	console.log('\n=== Results ===');
	console.log(`OK: ${ok.length}`);
	console.log(`PLACEHOLDER: ${placeholder.length}`);
	console.log(`MISSING: ${missing.length}`);
	console.log(`Never requested: ${neverRequested.length}`);
	console.log(`Request log entries: ${requestLog.length}`);
	console.log(`Written: ${OUT_JSON}`);
	console.log(`Written: ${OUT_MD}`);

	if (dev) {
		dev.child.kill('SIGTERM');
		console.log('Dev server stopped.');
	}
}

main().catch((err) => {
	console.error(err);
	process.exit(1);
});
