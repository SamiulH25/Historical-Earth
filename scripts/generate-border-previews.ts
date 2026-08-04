#!/usr/bin/env node
/**
 * Generate compact scrub-preview border snapshots from full-resolution files.
 * Output: static/data/borders-preview/<YYYY-MM-DD>.json
 */
import { mkdirSync, readdirSync, readFileSync, statSync, unlinkSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { simplify, type Feature } from '@turf/turf';
import type { FeatureCollection } from 'geojson';
import { borderSnapshotSchema } from '../src/lib/schemas/data.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, '..');
const BORDERS_DIR = join(ROOT, 'static', 'data', 'borders');
const PREVIEW_DIR = join(ROOT, 'static', 'data', 'borders-preview');

/** Degrees — ~10× coarser than full snapshot simplification (0.015). */
export const PREVIEW_SIMPLIFY_TOLERANCE = 0.1;

/** Properties needed for preview fill colors, identity, and lightweight labels. */
export const PREVIEW_PROPERTY_KEYS = [
	'name',
	'polity',
	'countryCode',
	'curated',
	'historicalEarthId',
	'labelCentroidLon',
	'labelCentroidLat',
	'governmentType',
	'polityType',
	'leaderName',
	'leaderTitle',
	'flagId'
] as const;

function simplifyPreviewFeature(feature: Feature): Feature {
	try {
		return simplify(feature, {
			tolerance: PREVIEW_SIMPLIFY_TOLERANCE,
			highQuality: false
		}) as Feature;
	} catch {
		return feature;
	}
}

function stripPreviewProperties(props: Record<string, unknown>): Record<string, unknown> {
	const out: Record<string, unknown> = {};
	for (const key of PREVIEW_PROPERTY_KEYS) {
		if (props[key] !== undefined) out[key] = props[key];
	}
	return out;
}

export function buildPreviewSnapshot(full: {
	date: string;
	source: string;
	geojson: FeatureCollection;
}): { date: string; source: string; geojson: FeatureCollection } {
	const features = full.geojson.features.map((feature) => {
		const simplified = simplifyPreviewFeature(feature as Feature);
		return {
			type: 'Feature' as const,
			geometry: simplified.geometry,
			properties: stripPreviewProperties((feature.properties ?? {}) as Record<string, unknown>)
		};
	});

	return {
		date: full.date,
		source: `${full.source}-preview`,
		geojson: { type: 'FeatureCollection', features }
	};
}

export type PreviewBuildStats = {
	count: number;
	totalBytes: number;
	sizes: number[];
	medianBytes: number;
	p95Bytes: number;
	maxBytes: number;
	fullTotalBytes: number;
	reductionRatio: number;
};

export function computePreviewStats(sizes: number[], fullTotalBytes: number): PreviewBuildStats {
	const sorted = [...sizes].sort((a, b) => a - b);
	const totalBytes = sizes.reduce((a, b) => a + b, 0);
	return {
		count: sizes.length,
		totalBytes,
		sizes: sorted,
		medianBytes: sorted[Math.floor(sorted.length / 2)] ?? 0,
		p95Bytes: sorted[Math.floor(sorted.length * 0.95)] ?? 0,
		maxBytes: sorted[sorted.length - 1] ?? 0,
		fullTotalBytes,
		reductionRatio: fullTotalBytes > 0 ? fullTotalBytes / totalBytes : 1
	};
}

export function generateBorderPreviews(options?: {
	bordersDir?: string;
	previewDir?: string;
}): PreviewBuildStats {
	const bordersDir = options?.bordersDir ?? BORDERS_DIR;
	const previewDir = options?.previewDir ?? PREVIEW_DIR;

	mkdirSync(previewDir, { recursive: true });

	const borderFiles = readdirSync(bordersDir)
		.filter((f) => f.endsWith('.json'))
		.sort();

	const activePreviewFiles = new Set<string>();
	const previewSizes: number[] = [];
	let fullTotalBytes = 0;

	for (const file of borderFiles) {
		const fullPath = join(bordersDir, file);
		fullTotalBytes += statSync(fullPath).size;

		const raw = JSON.parse(readFileSync(fullPath, 'utf8'));
		const full = borderSnapshotSchema.parse(raw);
		const preview = buildPreviewSnapshot(full);
		const previewJson = JSON.stringify(preview);
		const previewPath = join(previewDir, file);
		writeFileSync(previewPath, previewJson, 'utf8');

		activePreviewFiles.add(file);
		previewSizes.push(Buffer.byteLength(previewJson, 'utf8'));
	}

	for (const file of readdirSync(previewDir)) {
		if (!file.endsWith('.json') || activePreviewFiles.has(file)) continue;
		unlinkSync(join(previewDir, file));
		console.log(`Removed stale border preview: ${file}`);
	}

	return computePreviewStats(previewSizes, fullTotalBytes);
}

function main(): void {
	console.log('Generating border scrub previews…');
	const stats = generateBorderPreviews();
	console.log(`Wrote ${stats.count} preview snapshots to borders-preview/`);
	console.log(
		`  total: ${(stats.totalBytes / 1024 / 1024).toFixed(1)} MB (full: ${(stats.fullTotalBytes / 1024 / 1024).toFixed(1)} MB, ${stats.reductionRatio.toFixed(1)}× smaller)`
	);
	console.log(
		`  median: ${(stats.medianBytes / 1024).toFixed(0)} KB, p95: ${(stats.p95Bytes / 1024).toFixed(0)} KB, max: ${(stats.maxBytes / 1024).toFixed(0)} KB`
	);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
	main();
}
