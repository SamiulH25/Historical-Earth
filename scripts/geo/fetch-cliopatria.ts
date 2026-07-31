import { execFileSync } from 'node:child_process';
import { createReadStream, existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createInterface } from 'node:readline';
import type { FeatureCollection } from 'geojson';
import { fetchWithRetry } from '../lib/fetch-with-timeout.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const CACHE_DIR = join(__dirname, 'cache');

export const CLIOPATRIA_VERSION = '0.2.0';
export const CLIOPATRIA_ZENODO_RECORD = '20274630';
export const CLIOPATRIA_ZIP_URL =
	`https://zenodo.org/api/records/${CLIOPATRIA_ZENODO_RECORD}/files/Seshat-Global-History-Databank/cliopatria-v${CLIOPATRIA_VERSION}.zip/content`;

export const CLIOPATRIA_CACHE_FILE = join(CACHE_DIR, 'cliopatria_polities_only.geojson');
export const CLIOPATRIA_META_FILE = join(CACHE_DIR, 'cliopatria.meta.json');

const DOWNLOAD_TIMEOUT_MS = 300_000;

async function extractGeoJsonFromZip(zipPath: string, destPath: string): Promise<void> {
	const tmpDir = join(CACHE_DIR, 'cliopatria-extract-tmp');
	mkdirSync(tmpDir, { recursive: true });
	execFileSync('unzip', ['-o', zipPath, 'cliopatria_polities_only.geojson', '-d', tmpDir], {
		stdio: 'pipe'
	});

	const nested = join(tmpDir, 'cliopatria_polities_only.geojson');
	if (!existsSync(nested)) {
		throw new Error('cliopatria_polities_only.geojson not found inside Cliopatria zip');
	}

	writeFileSync(destPath, readFileSync(nested));
}

export async function loadCliopatriaPolities(): Promise<FeatureCollection> {
	mkdirSync(CACHE_DIR, { recursive: true });

	if (!existsSync(CLIOPATRIA_CACHE_FILE)) {
		console.log(`Downloading Cliopatria v${CLIOPATRIA_VERSION} from Zenodo…`);
		const zipPath = join(CACHE_DIR, `cliopatria-v${CLIOPATRIA_VERSION}.zip`);
		const response = await fetchWithRetry(
			CLIOPATRIA_ZENODO_RECORD === '20274630'
				? CLIOPATRIA_ZIP_URL
				: CLIOPATRIA_ZIP_URL,
			{
				headers: {
					'User-Agent': 'HistoricalEarth/0.0.1 (data build; cliopatria)'
				}
			},
			{ timeoutMs: DOWNLOAD_TIMEOUT_MS, label: 'Cliopatria download', maxAttempts: 2 }
		);
		if (!response.ok) {
			throw new Error(`Cliopatria download failed: ${response.status} ${response.statusText}`);
		}

		const buffer = Buffer.from(await response.arrayBuffer());
		writeFileSync(zipPath, buffer);
		await extractGeoJsonFromZip(zipPath, CLIOPATRIA_CACHE_FILE);
		writeFileSync(
			CLIOPATRIA_META_FILE,
			JSON.stringify({ version: CLIOPATRIA_VERSION, zenodo: CLIOPATRIA_ZENODO_RECORD }),
			'utf8'
		);
		console.log(`Cached Cliopatria → ${CLIOPATRIA_CACHE_FILE}`);
	} else {
		console.log('Using cached Cliopatria polities GeoJSON.');
	}

	const raw = JSON.parse(readFileSync(CLIOPATRIA_CACHE_FILE, 'utf8')) as FeatureCollection;
	if (raw.type !== 'FeatureCollection' || !Array.isArray(raw.features)) {
		throw new Error('Cliopatria cache is not a valid FeatureCollection');
	}
	return raw;
}

export function getCliopatriaCacheMtime(): number {
	if (!existsSync(CLIOPATRIA_CACHE_FILE)) return 0;
	return statSync(CLIOPATRIA_CACHE_FILE).mtimeMs;
}

/** Stream feature count without loading full JSON into a second copy (build diagnostics). */
export async function countCliopatriaFeatures(): Promise<number> {
	if (!existsSync(CLIOPATRIA_CACHE_FILE)) return 0;
	const stream = createReadStream(CLIOPATRIA_CACHE_FILE, { encoding: 'utf8' });
	const rl = createInterface({ input: stream, crlfDelay: Infinity });
	let count = 0;
	for await (const line of rl) {
		if (line.includes('"type": "Feature"')) count += 1;
	}
	return count;
}
