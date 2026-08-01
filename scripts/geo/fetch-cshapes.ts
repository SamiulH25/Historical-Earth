import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { FeatureCollection } from 'geojson';
import { fetchWithRetry } from '../lib/fetch-with-timeout.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const CACHE_DIR = join(__dirname, 'cache');

export const CSHAPES_SOURCE_ID = 'icr.ethz.ch/cshapes-2.1';

/** Gleditsch-Ward CShapes 2.1 GeoJSON (primary). */
export const CSHAPES_21_GEOJSON_URL = 'https://icr.ethz.ch/data/cshapes/CShapes-2.1.geojson';

/** Fallback if 2.1 direct download fails. */
export const CSHAPES_20_GEOJSON_URL = 'https://icr.ethz.ch/data/cshapes/CShapes-2.0.geojson';

export const CSHAPES_CACHE_FILE = join(CACHE_DIR, 'cshapes_2v1.geojson');
export const CSHAPES_META_FILE = join(CACHE_DIR, 'cshapes.meta.json');

const DOWNLOAD_TIMEOUT_MS = 600_000;
const BETA_PAGE_URL = 'https://icr.ethz.ch/data/cshapes/beta.html';

async function scrapeGeoJsonUrlFromBetaPage(): Promise<string | null> {
	try {
		const response = await fetchWithRetry(
			BETA_PAGE_URL,
			{ headers: { 'User-Agent': 'HistoricalEarth/0.0.1 (data build; cshapes)' } },
			{ timeoutMs: 30_000, label: 'CShapes beta page', maxAttempts: 2 }
		);
		if (!response.ok) return null;
		const html = await response.text();
		const match = html.match(/href="([^"]*CShapes-2\.1\.geojson)"/i);
		if (!match) return null;
		const href = match[1];
		if (href.startsWith('http')) return href;
		return new URL(href, BETA_PAGE_URL).href;
	} catch {
		return null;
	}
}

async function downloadCShapesGeoJson(): Promise<string> {
	const manualPath = process.env.CSHAPES_GEOJSON_PATH?.trim();
	if (manualPath) {
		if (!existsSync(manualPath)) {
			throw new Error(`CSHAPES_GEOJSON_PATH does not exist: ${manualPath}`);
		}
		console.log(`Using CShapes from CSHAPES_GEOJSON_PATH → ${manualPath}`);
		return readFileSync(manualPath, 'utf8');
	}

	const scraped = await scrapeGeoJsonUrlFromBetaPage();
	const candidates = [CSHAPES_21_GEOJSON_URL, ...(scraped ? [scraped] : []), CSHAPES_20_GEOJSON_URL].filter(
		(url, i, arr) => url && arr.indexOf(url) === i
	);

	let lastError: Error | undefined;
	for (const url of candidates) {
		try {
			console.log(`Downloading CShapes GeoJSON from ${url}…`);
			const response = await fetchWithRetry(
				url,
				{ headers: { 'User-Agent': 'HistoricalEarth/0.0.1 (data build; cshapes)' } },
				{ timeoutMs: DOWNLOAD_TIMEOUT_MS, label: 'CShapes download', maxAttempts: 2 }
			);
			if (!response.ok) {
				lastError = new Error(`CShapes download failed: ${response.status} ${response.statusText}`);
				continue;
			}
			const text = await response.text();
			const parsed = JSON.parse(text) as FeatureCollection;
			if (parsed.type !== 'FeatureCollection' || !Array.isArray(parsed.features)) {
				lastError = new Error('CShapes response is not a valid FeatureCollection');
				continue;
			}
			writeFileSync(
				CSHAPES_META_FILE,
				JSON.stringify({ url, version: url.includes('2.1') ? '2.1' : '2.0', downloadedAt: new Date().toISOString() }),
				'utf8'
			);
			console.log(`Cached CShapes → ${CSHAPES_CACHE_FILE} (${parsed.features.length} features, source: ${url})`);
			return text;
		} catch (error) {
			lastError = error instanceof Error ? error : new Error(String(error));
			console.warn(`CShapes download from ${url} failed: ${lastError.message}`);
		}
	}

	throw lastError ?? new Error('CShapes download failed from all candidate URLs');
}

export async function loadCShapes(): Promise<FeatureCollection> {
	mkdirSync(CACHE_DIR, { recursive: true });

	if (!existsSync(CSHAPES_CACHE_FILE)) {
		const text = await downloadCShapesGeoJson();
		writeFileSync(CSHAPES_CACHE_FILE, text, 'utf8');
	} else {
		console.log('Using cached CShapes GeoJSON.');
	}

	const raw = JSON.parse(readFileSync(CSHAPES_CACHE_FILE, 'utf8')) as FeatureCollection;
	if (raw.type !== 'FeatureCollection' || !Array.isArray(raw.features)) {
		throw new Error('CShapes cache is not a valid FeatureCollection');
	}
	return raw;
}

export function getCShapesCacheMtime(): number {
	if (!existsSync(CSHAPES_CACHE_FILE)) return 0;
	return statSync(CSHAPES_CACHE_FILE).mtimeMs;
}
