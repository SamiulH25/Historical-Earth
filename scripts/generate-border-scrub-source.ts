#!/usr/bin/env node
/**
 * Generate combined filterable scrub GeoJSON sources (one per era).
 * Output: static/data/borders-scrub/<era>.geojson + index.json
 */
import { mkdirSync, readdirSync, readFileSync, statSync, unlinkSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { simplify, type Feature } from '@turf/turf';
import type { FeatureCollection } from 'geojson';
import { borderSnapshotSchema } from '../src/lib/schemas/data.js';
import { formatPolityDisplayName } from '../src/lib/polity/displayNames.js';
import { polityFillColor, politySortKey } from '../src/lib/layers/polityColors.js';
import { ATLAS_ERAS, eraForSnapshotDate, type AtlasEra, type ScrubIndexFile } from '../src/lib/data/borderAtlasSchema.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, '..');
const BORDERS_DIR = join(ROOT, 'static', 'data', 'borders');
const SCRUB_DIR = join(ROOT, 'static', 'data', 'borders-scrub');

/** Coarse geometry for filter-only scrub layers. */
export const SCRUB_SIMPLIFY_TOLERANCE = 0.5;
export const SCRUB_COORD_DECIMALS = 1;

export type { ScrubIndexFile } from '../src/lib/data/borderAtlasSchema.js';

export type ScrubBuildStats = {
	snapshotCount: number;
	featureCount: number;
	totalBytes: number;
	eraBytes: Record<string, number>;
	indexBytes: number;
};

function quantize(value: number, decimals = SCRUB_COORD_DECIMALS): number {
	const factor = 10 ** decimals;
	return Math.round(value * factor) / factor;
}

function simplifyScrubFeature(feature: Feature): Feature {
	try {
		return simplify(feature, {
			tolerance: SCRUB_SIMPLIFY_TOLERANCE,
			highQuality: false
		}) as Feature;
	} catch {
		return feature;
	}
}

export function generateBorderScrubSource(options?: {
	bordersDir?: string;
	scrubDir?: string;
}): ScrubBuildStats {
	const bordersDir = options?.bordersDir ?? BORDERS_DIR;
	const scrubDir = options?.scrubDir ?? SCRUB_DIR;

	mkdirSync(scrubDir, { recursive: true });

	const borderFiles = readdirSync(bordersDir)
		.filter((f) => f.endsWith('.json'))
		.sort();

	const dates: string[] = [];
	const dateToIndex: Record<string, number> = {};
	const eraFeatures = new Map<AtlasEra, Feature[]>();
	for (const era of ATLAS_ERAS) eraFeatures.set(era, []);

	let featureCount = 0;
	let snapshotIndex = 0;

	for (const file of borderFiles) {
		const raw = JSON.parse(readFileSync(join(bordersDir, file), 'utf8'));
		const full = borderSnapshotSchema.parse(raw);
		const era = eraForSnapshotDate(full.date);

		dates.push(full.date);
		dateToIndex[full.date] = snapshotIndex;

		const features = eraFeatures.get(era)!;

		for (const feature of full.geojson.features) {
			const simplified = simplifyScrubFeature(feature as Feature);
			if (!simplified.geometry) continue;

			const props = (feature.properties ?? {}) as Record<string, unknown>;
			const rawName = String(props.name ?? props.polity ?? 'Unknown');
			const name = formatPolityDisplayName(rawName);
			const countryCode = typeof props.countryCode === 'string' ? props.countryCode : undefined;

			// Quantize coordinates in-place
			const geom = simplified.geometry;
			if (geom.type === 'Polygon') {
				geom.coordinates = geom.coordinates.map((ring) =>
					ring.map(([lon, lat]) => [quantize(lon), quantize(lat)])
				);
			} else if (geom.type === 'MultiPolygon') {
				geom.coordinates = geom.coordinates.map((poly) =>
					poly.map((ring) => ring.map(([lon, lat]) => [quantize(lon), quantize(lat)]))
				);
			}

			features.push({
				type: 'Feature',
				properties: {
					si: snapshotIndex,
					fillColor: polityFillColor(name, countryCode),
					sortKey: politySortKey(countryCode),
					name
				},
				geometry: geom
			});
			featureCount++;
		}

		snapshotIndex++;
	}

	const eraRanges = {} as Record<AtlasEra, [number, number]>;
	for (const era of ATLAS_ERAS) {
		const indices = dates
			.map((d, i) => (eraForSnapshotDate(d) === era ? i : -1))
			.filter((i) => i >= 0);
		eraRanges[era] = [indices[0] ?? 0, indices[indices.length - 1] ?? 0];
	}

	const index: ScrubIndexFile = { dates, dateToIndex, eraRanges, eras: [...ATLAS_ERAS] };
	const indexJson = JSON.stringify(index);
	writeFileSync(join(scrubDir, 'index.json'), indexJson, 'utf8');

	const eraBytes: Record<string, number> = {};
	const activeFiles = new Set(['index.json']);

	for (const era of ATLAS_ERAS) {
		const fc: FeatureCollection = {
			type: 'FeatureCollection',
			features: eraFeatures.get(era) ?? []
		};
		const json = JSON.stringify(fc);
		const filename = `${era}.geojson`;
		writeFileSync(join(scrubDir, filename), json, 'utf8');
		eraBytes[era] = Buffer.byteLength(json, 'utf8');
		activeFiles.add(filename);
	}

	for (const file of readdirSync(scrubDir)) {
		if (activeFiles.has(file)) continue;
		unlinkSync(join(scrubDir, file));
		console.log(`Removed stale scrub source file: ${file}`);
	}

	return {
		snapshotCount: dates.length,
		featureCount,
		totalBytes: Object.values(eraBytes).reduce((a, b) => a + b, 0) + Buffer.byteLength(indexJson),
		eraBytes,
		indexBytes: Buffer.byteLength(indexJson)
	};
}

function main(): void {
	console.log('Generating border scrub filter sources…');
	const stats = generateBorderScrubSource();
	console.log(
		`Wrote ${stats.snapshotCount} snapshot indices, ${stats.featureCount} features, ${(stats.totalBytes / 1024 / 1024).toFixed(2)} MB total.`
	);
	for (const [era, bytes] of Object.entries(stats.eraBytes)) {
		console.log(`  ${era}: ${(bytes / 1024 / 1024).toFixed(2)} MB`);
	}
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
	main();
}
