import { mkdirSync, writeFileSync, readFileSync, existsSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { FeatureCollection } from 'geojson';
import { fetchWithTimeout } from '../lib/fetch-with-timeout.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const CACHE_DIR = join(__dirname, 'cache');

/** Natural Earth 50m admin-0 — good balance of accuracy vs file size for web. */
export const NATURAL_EARTH_ADMIN0_URL =
	'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_50m_admin_0_countries.geojson';

export const NATURAL_EARTH_CACHE_FILE = join(CACHE_DIR, 'ne_50m_admin_0_countries.geojson');

const DOWNLOAD_TIMEOUT_MS = 120_000;

export async function loadNaturalEarthAdmin0(): Promise<FeatureCollection> {
	mkdirSync(CACHE_DIR, { recursive: true });

	if (!existsSync(NATURAL_EARTH_CACHE_FILE)) {
		console.log('Downloading Natural Earth admin-0 countries (50m)…');
		const response = await fetchWithTimeout(
			NATURAL_EARTH_ADMIN0_URL,
			{
				headers: {
					'User-Agent': 'HistoricalEarth/0.0.1 (data build; naturalearth)'
				}
			},
			DOWNLOAD_TIMEOUT_MS,
			'Natural Earth download'
		);
		if (!response.ok) {
			throw new Error(`Natural Earth download failed: ${response.status} ${response.statusText}`);
		}
		const text = await response.text();
		writeFileSync(NATURAL_EARTH_CACHE_FILE, text, 'utf8');
		console.log(`Cached → ${NATURAL_EARTH_CACHE_FILE}`);
	} else {
		console.log('Using cached Natural Earth admin-0 countries.');
	}

	const raw = JSON.parse(readFileSync(NATURAL_EARTH_CACHE_FILE, 'utf8')) as FeatureCollection;
	if (raw.type !== 'FeatureCollection' || !Array.isArray(raw.features)) {
		throw new Error('Natural Earth cache is not a valid FeatureCollection');
	}
	return raw;
}

export function getNaturalEarthCacheMtime(): number {
	if (!existsSync(NATURAL_EARTH_CACHE_FILE)) return 0;
	return statSync(NATURAL_EARTH_CACHE_FILE).mtimeMs;
}
