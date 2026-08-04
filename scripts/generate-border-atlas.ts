#!/usr/bin/env node
/**
 * Generate ultra-light in-memory scrub atlas chunks from full border snapshots.
 * Output: static/data/borders-atlas/<era>.json
 */
import { mkdirSync, readdirSync, readFileSync, statSync, unlinkSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { simplify, type Feature } from '@turf/turf';
import type { FeatureCollection } from 'geojson';
import { borderSnapshotSchema } from '../src/lib/schemas/data.js';
import {
	ATLAS_ERAS,
	type AtlasEra,
	type BorderAtlasChunk,
	type CompactGeometry,
	type CompactPolity,
	eraForSnapshotDate
} from '../src/lib/data/borderAtlasSchema.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, '..');
const BORDERS_DIR = join(ROOT, 'static', 'data', 'borders');
const ATLAS_DIR = join(ROOT, 'static', 'data', 'borders-atlas');

/** Degrees — coarse globe scrub geometry (full uses 0.015, preview 0.1). */
export const ATLAS_SIMPLIFY_TOLERANCE = 0.4;
export const ATLAS_COORD_DECIMALS = 1;

export function quantizeCoord(value: number, decimals = ATLAS_COORD_DECIMALS): number {
	const factor = 10 ** decimals;
	return Math.round(value * factor) / factor;
}

export function compactGeometry(
	geometry: Feature['geometry'],
	decimals = ATLAS_COORD_DECIMALS
): CompactGeometry | null {
	if (!geometry) return null;
	if (geometry.type === 'Polygon') {
		return [
			'P',
			geometry.coordinates.map((ring) =>
				ring.map(([lon, lat]) => [quantizeCoord(lon, decimals), quantizeCoord(lat, decimals)])
			)
		];
	}
	if (geometry.type === 'MultiPolygon') {
		return [
			'M',
			geometry.coordinates.map((poly) =>
				poly.map((ring) =>
					ring.map(([lon, lat]) => [quantizeCoord(lon, decimals), quantizeCoord(lat, decimals)])
				)
			)
		];
	}
	return null;
}

function simplifyAtlasFeature(feature: Feature): Feature {
	try {
		return simplify(feature, {
			tolerance: ATLAS_SIMPLIFY_TOLERANCE,
			highQuality: false
		}) as Feature;
	} catch {
		return feature;
	}
}

export function buildCompactPolities(full: FeatureCollection): CompactPolity[] {
	const polities: CompactPolity[] = [];

	for (const feature of full.features) {
		const simplified = simplifyAtlasFeature(feature as Feature);
		const compact = compactGeometry(simplified.geometry);
		if (!compact) continue;

		const props = (feature.properties ?? {}) as Record<string, unknown>;
		const name = String(props.name ?? props.polity ?? 'Unknown');
		const countryCode = typeof props.countryCode === 'string' ? props.countryCode : '';
		const polityId =
			typeof props.historicalEarthId === 'string'
				? props.historicalEarthId
				: countryCode
					? `polity:${countryCode}`
					: `polity:${name}`;

		polities.push([polityId, countryCode, name, compact]);
	}

	return polities;
}

export type AtlasBuildStats = {
	chunkCount: number;
	snapshotCount: number;
	totalBytes: number;
	chunkBytes: Record<string, number>;
	snapshotBytes: number[];
	medianSnapshotBytes: number;
	p95SnapshotBytes: number;
	maxSnapshotBytes: number;
	fullTotalBytes: number;
	reductionRatio: number;
};

export function computeAtlasStats(
	chunkBytes: Record<string, number>,
	snapshotBytes: number[],
	fullTotalBytes: number
): AtlasBuildStats {
	const sorted = [...snapshotBytes].sort((a, b) => a - b);
	const totalBytes = Object.values(chunkBytes).reduce((a, b) => a + b, 0);
	return {
		chunkCount: Object.keys(chunkBytes).length,
		snapshotCount: snapshotBytes.length,
		totalBytes,
		chunkBytes,
		snapshotBytes: sorted,
		medianSnapshotBytes: sorted[Math.floor(sorted.length / 2)] ?? 0,
		p95SnapshotBytes: sorted[Math.floor(sorted.length * 0.95)] ?? 0,
		maxSnapshotBytes: sorted[sorted.length - 1] ?? 0,
		fullTotalBytes,
		reductionRatio: fullTotalBytes > 0 ? fullTotalBytes / totalBytes : 1
	};
}

export function generateBorderAtlas(options?: {
	bordersDir?: string;
	atlasDir?: string;
}): AtlasBuildStats {
	const bordersDir = options?.bordersDir ?? BORDERS_DIR;
	const atlasDir = options?.atlasDir ?? ATLAS_DIR;

	mkdirSync(atlasDir, { recursive: true });

	const chunks = new Map<AtlasEra, BorderAtlasChunk>();
	for (const era of ATLAS_ERAS) {
		chunks.set(era, { era, dates: [], snapshots: {} });
	}

	const borderFiles = readdirSync(bordersDir)
		.filter((f) => f.endsWith('.json'))
		.sort();

	const snapshotBytes: number[] = [];
	let fullTotalBytes = 0;

	for (const file of borderFiles) {
		const fullPath = join(bordersDir, file);
		fullTotalBytes += statSync(fullPath).size;

		const raw = JSON.parse(readFileSync(fullPath, 'utf8'));
		const full = borderSnapshotSchema.parse(raw);
		const polities = buildCompactPolities(full.geojson);
		const era = eraForSnapshotDate(full.date);
		const chunk = chunks.get(era)!;

		chunk.dates.push(full.date);
		chunk.snapshots[full.date] = polities;
		snapshotBytes.push(Buffer.byteLength(JSON.stringify(polities), 'utf8'));
	}

	const chunkBytes: Record<string, number> = {};
	const activeFiles = new Set<string>();

	for (const [era, chunk] of chunks) {
		chunk.dates.sort();
		const json = JSON.stringify(chunk);
		const filename = `${era}.json`;
		writeFileSync(join(atlasDir, filename), json, 'utf8');
		chunkBytes[era] = Buffer.byteLength(json, 'utf8');
		activeFiles.add(filename);
	}

	for (const file of readdirSync(atlasDir)) {
		if (!file.endsWith('.json') || activeFiles.has(file)) continue;
		unlinkSync(join(atlasDir, file));
		console.log(`Removed stale border atlas chunk: ${file}`);
	}

	return computeAtlasStats(chunkBytes, snapshotBytes, fullTotalBytes);
}

function main(): void {
	console.log('Generating border scrub atlas…');
	const stats = generateBorderAtlas();
	console.log(`Wrote ${stats.chunkCount} atlas chunks (${stats.snapshotCount} snapshots).`);
	console.log(
		`  total: ${(stats.totalBytes / 1024 / 1024).toFixed(2)} MB uncompressed (full: ${(stats.fullTotalBytes / 1024 / 1024).toFixed(1)} MB, ${stats.reductionRatio.toFixed(1)}× smaller)`
	);
	for (const [era, bytes] of Object.entries(stats.chunkBytes)) {
		console.log(`    ${era}: ${(bytes / 1024 / 1024).toFixed(2)} MB`);
	}
	console.log(
		`  per-snapshot median: ${(stats.medianSnapshotBytes / 1024).toFixed(0)} KB, p95: ${(stats.p95SnapshotBytes / 1024).toFixed(0)} KB, max: ${(stats.maxSnapshotBytes / 1024).toFixed(0)} KB`
	);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
	main();
}
