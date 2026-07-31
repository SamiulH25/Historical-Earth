import { mkdirSync, writeFileSync, readFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { FeatureCollection } from 'geojson';
import { fetchWithTimeout } from '../lib/fetch-with-timeout.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const CACHE_DIR = join(__dirname, 'cache');

export const NATURAL_EARTH_ADMIN1_URL =
	'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_50m_admin_1_states_provinces.geojson';

export const NATURAL_EARTH_ADMIN1_CACHE = join(CACHE_DIR, 'ne_50m_admin_1_states_provinces.geojson');

const DOWNLOAD_TIMEOUT_MS = 120_000;

export async function loadNaturalEarthAdmin1(): Promise<FeatureCollection> {
	mkdirSync(CACHE_DIR, { recursive: true });

	if (!existsSync(NATURAL_EARTH_ADMIN1_CACHE)) {
		console.log('Downloading Natural Earth admin-1 states/provinces (50m)…');
		const response = await fetchWithTimeout(
			NATURAL_EARTH_ADMIN1_URL,
			{
				headers: {
					'User-Agent': 'HistoricalEarth/0.0.1 (data build; naturalearth)'
				}
			},
			DOWNLOAD_TIMEOUT_MS,
			'Natural Earth admin-1 download'
		);
		if (!response.ok) {
			throw new Error(`Natural Earth admin-1 download failed: ${response.status} ${response.statusText}`);
		}
		writeFileSync(NATURAL_EARTH_ADMIN1_CACHE, await response.text(), 'utf8');
		console.log(`Cached → ${NATURAL_EARTH_ADMIN1_CACHE}`);
	} else {
		console.log('Using cached Natural Earth admin-1 states/provinces.');
	}

	const raw = JSON.parse(readFileSync(NATURAL_EARTH_ADMIN1_CACHE, 'utf8')) as FeatureCollection;
	if (raw.type !== 'FeatureCollection' || !Array.isArray(raw.features)) {
		throw new Error('Natural Earth admin-1 cache is not a valid FeatureCollection');
	}
	return raw;
}
