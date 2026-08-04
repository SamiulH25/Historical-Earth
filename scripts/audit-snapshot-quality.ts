#!/usr/bin/env node
/**
 * Audit all built border snapshots for flag assets, geometry, and label centroids.
 * Run: npm run data:audit:snapshots
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { booleanPointInPolygon, point } from '@turf/turf';
import type { Feature, FeatureCollection } from 'geojson';
import { CUSTOM_FLAG_IDS } from '../src/lib/polity/flag-eras.js';
import { borderSnapshotSchema } from '../src/lib/schemas/data.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, '..');
const BORDERS_DIR = join(ROOT, 'static', 'data', 'borders');
const FLAGS_DIR = join(ROOT, 'static', 'flags');

interface SnapshotIssue {
	date: string;
	featureId: string;
	kind: 'missing_flagId' | 'missing_flag_asset' | 'invalid_geometry' | 'label_outside';
	detail: string;
}

interface SnapshotReport {
	date: string;
	featureCount: number;
	issues: SnapshotIssue[];
	vanishedCodes: string[];
}

function flagAssetExists(flagId: string): boolean {
	if (CUSTOM_FLAG_IDS.has(flagId)) {
		return existsSync(join(FLAGS_DIR, `${flagId}.png`));
	}
	return /^[a-z]{2}$/.test(flagId);
}

function isValidGeometry(feature: Feature): boolean {
	const geom = feature.geometry;
	if (!geom) return false;
	if (geom.type === 'Polygon' || geom.type === 'MultiPolygon') {
		return Boolean(geom.coordinates?.length);
	}
	return geom.type === 'GeometryCollection' ? false : Boolean(geom);
}

function featureLabelOutside(feature: Feature): boolean {
	const lon = feature.properties?.labelCentroidLon;
	const lat = feature.properties?.labelCentroidLat;
	if (typeof lon !== 'number' || typeof lat !== 'number') return false;
	const geom = feature.geometry;
	if (!geom || (geom.type !== 'Polygon' && geom.type !== 'MultiPolygon')) return false;
	try {
		return !booleanPointInPolygon(point([lon, lat]), feature as Feature);
	} catch {
		return true;
	}
}

function auditSnapshot(date: string, prevCodes: Set<string>): SnapshotReport {
	const path = join(BORDERS_DIR, `${date}.json`);
	const raw = JSON.parse(readFileSync(path, 'utf8'));
	const snapshot = borderSnapshotSchema.parse(raw);
	const geojson = snapshot.geojson as FeatureCollection;
	const issues: SnapshotIssue[] = [];
	const codes = new Set<string>();

	for (const feature of geojson.features) {
		const props = feature.properties ?? {};
		const code = String(props.countryCode ?? props.name ?? 'unknown');
		if (props.countryCode) codes.add(String(props.countryCode).toUpperCase());

		if (!isValidGeometry(feature)) {
			issues.push({
				date,
				featureId: code,
				kind: 'invalid_geometry',
				detail: 'empty or unsupported geometry'
			});
			continue;
		}

		const flagId = props.flagId;
		if (!flagId || typeof flagId !== 'string') {
			issues.push({
				date,
				featureId: code,
				kind: 'missing_flagId',
				detail: 'no flagId on feature'
			});
		} else if (!flagAssetExists(flagId)) {
			issues.push({
				date,
				featureId: code,
				kind: 'missing_flag_asset',
				detail: `flagId ${flagId} has no asset`
			});
		}

		if (featureLabelOutside(feature)) {
			issues.push({
				date,
				featureId: code,
				kind: 'label_outside',
				detail: 'label centroid outside polygon'
			});
		}
	}

	const vanishedCodes = [...prevCodes].filter((c) => !codes.has(c));

	return {
		date,
		featureCount: geojson.features.length,
		issues,
		vanishedCodes
	};
}

function main(): void {
	if (!existsSync(BORDERS_DIR)) {
		console.error('Missing borders directory — run npm run data:build');
		process.exit(1);
	}

	const dates = readdirSync(BORDERS_DIR)
		.filter((f) => f.endsWith('.json'))
		.map((f) => f.replace('.json', ''))
		.sort();

	const reports: SnapshotReport[] = [];
	let prevCodes = new Set<string>();

	for (const date of dates) {
		const report = auditSnapshot(date, prevCodes);
		reports.push(report);
		prevCodes = new Set(
			JSON.parse(readFileSync(join(BORDERS_DIR, `${date}.json`), 'utf8')).geojson.features
				.map((f: Feature) => String(f.properties?.countryCode ?? '').toUpperCase())
				.filter(Boolean)
		);
	}

	const hardFailures = reports.flatMap((r) =>
		r.issues.filter((i) => i.kind === 'missing_flag_asset' || i.kind === 'invalid_geometry')
	);

	const flagGaps = reports.flatMap((r) => r.issues.filter((i) => i.kind === 'missing_flagId'));
	const labelIssues = reports.flatMap((r) => r.issues.filter((i) => i.kind === 'label_outside'));

	console.log(`Audited ${reports.length} border snapshots`);
	console.log(
		`Hard failures: ${hardFailures.length} (missing assets / invalid geometry)`
	);
	console.log(`Missing flagId: ${flagGaps.length}`);
	console.log(`Label outside polygon: ${labelIssues.length}`);

	const ww2Dates = ['1939-09-01', '1940-06-22', '1941-06-22', '1941-07-01', '1943-09-08', '1944-08-01'];
	for (const date of ww2Dates) {
		const r = reports.find((x) => x.date === date);
		if (!r) continue;
		const issueSummary = r.issues.length
			? r.issues.map((i) => `${i.featureId}:${i.kind}`).join(', ')
			: 'ok';
		console.log(`  ${date}: ${r.featureCount} features — ${issueSummary}`);
	}

	if (hardFailures.length > 0) {
		console.error('\nSample hard failures:');
		for (const issue of hardFailures.slice(0, 20)) {
			console.error(`  ${issue.date} ${issue.featureId}: ${issue.detail}`);
		}
		process.exit(1);
	}

	if (flagGaps.length > 0) {
		console.warn('\nSnapshots with missing flagId (first 15):');
		for (const issue of flagGaps.slice(0, 15)) {
			console.warn(`  ${issue.date} ${issue.featureId}`);
		}
	}

	console.log('✓ Snapshot quality audit passed (no missing flag assets or invalid geometry)');
}

main();
