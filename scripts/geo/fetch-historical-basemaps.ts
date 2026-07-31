import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { FeatureCollection } from 'geojson';
import { fetchWithRetry } from '../lib/fetch-with-timeout.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const CACHE_DIR = join(__dirname, 'cache', 'historical-basemaps');

export const HISTORICAL_BASEMAPS_SOURCE_ID = 'aourednik/historical-basemaps';
export const HISTORICAL_BASEMAPS_REPO_URL =
	'https://github.com/aourednik/historical-basemaps';
export const HISTORICAL_BASEMAPS_RAW_BASE =
	'https://raw.githubusercontent.com/aourednik/historical-basemaps/master/geojson';

/** CE snapshot years available as `world_{year}.geojson` in the repo. */
export const HISTORICAL_BASEMAP_CE_YEARS = [
	100,
	200,
	300,
	400,
	500,
	600,
	700,
	800,
	900,
	1000,
	1100,
	1200,
	1279,
	1300,
	1400,
	1492,
	1500,
	1530,
	1600,
	1650,
	1700,
	1715,
	1783,
	1800,
	1815,
	1880,
	1900,
	1914,
	1920,
	1930,
	1938,
	1945,
	1960,
	1994,
	2000,
	2010
] as const;

const DOWNLOAD_TIMEOUT_MS = 120_000;

function cachePathForYear(year: number): string {
	return join(CACHE_DIR, `world_${year}.geojson`);
}

export function resolveHistoricalBasemapYear(targetYear: number): number {
	const years = HISTORICAL_BASEMAP_CE_YEARS as readonly number[];
	if (targetYear <= years[0]) return years[0];
	if (targetYear >= years[years.length - 1]) return years[years.length - 1];

	let best = years[0];
	let bestDistance = Math.abs(targetYear - best);

	for (const year of years) {
		const distance = Math.abs(targetYear - year);
		if (distance < bestDistance) {
			best = year;
			bestDistance = distance;
		}
	}

	return best;
}

export async function loadHistoricalBasemapCollection(
	targetYear: number
): Promise<{ collection: FeatureCollection; snapshotYear: number }> {
	const snapshotYear = resolveHistoricalBasemapYear(targetYear);
	mkdirSync(CACHE_DIR, { recursive: true });

	const cacheFile = cachePathForYear(snapshotYear);
	if (!existsSync(cacheFile)) {
		const url = `${HISTORICAL_BASEMAPS_RAW_BASE}/world_${snapshotYear}.geojson`;
		console.log(`Downloading historical-basemaps world_${snapshotYear}.geojson…`);
		const response = await fetchWithRetry(
			url,
			{
				headers: {
					'User-Agent': 'HistoricalEarth/0.0.1 (data build; historical-basemaps)'
				}
			},
			{ timeoutMs: DOWNLOAD_TIMEOUT_MS, label: `historical-basemaps ${snapshotYear}`, maxAttempts: 2 }
		);
		if (!response.ok) {
			throw new Error(
				`historical-basemaps download failed (${snapshotYear}): ${response.status} ${response.statusText}`
			);
		}
		const text = await response.text();
		writeFileSync(cacheFile, text, 'utf8');
		console.log(`Cached historical-basemaps → ${cacheFile}`);
	}

	const raw = JSON.parse(readFileSync(cacheFile, 'utf8')) as FeatureCollection;
	if (raw.type !== 'FeatureCollection' || !Array.isArray(raw.features)) {
		throw new Error(`historical-basemaps cache is not a valid FeatureCollection (${snapshotYear})`);
	}

	return { collection: raw, snapshotYear };
}

export function getHistoricalBasemapCacheMtime(): number {
	if (!existsSync(CACHE_DIR)) return 0;
	let latest = 0;
	for (const year of HISTORICAL_BASEMAP_CE_YEARS) {
		const path = cachePathForYear(year);
		if (existsSync(path)) {
			latest = Math.max(latest, statSync(path).mtimeMs);
		}
	}
	return latest;
}
