#!/usr/bin/env node
/**
 * CI validator for early-modern (1600–1800) border snapshot overlaps and metadata.
 *
 * Run after `npm run data:build` — exits non-zero on overlap violations or
 * missing metadata for major sovereign polities.
 */
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { area, bbox, intersect, type Feature } from '@turf/turf';
import type { FeatureCollection } from 'geojson';
import { EARLY_MODERN_FROM, EARLY_MODERN_TO } from './geo/era-rules/overlaps.js';
import { borderSnapshotSchema } from '../src/lib/schemas/data.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, '..');
const BORDERS_DIR = join(ROOT, 'static', 'data', 'borders');

/** Sorted pair key for tolerable overlap whitelist. */
function pairKey(a: string, b: string): string {
	return [a, b].sort().join('|');
}

/**
 * Genuine border fringes, partition overlaps, and irreducible dataset geometry
 * where parent+child or rival claims legitimately share area.
 */
const KNOWN_TOLERABLE_OVERLAPS = new Set<string>([
	pairKey('Habsburg Monarchy', 'Venice'),
	pairKey('Kingdom of Georgia', 'Ottoman Empire'),
	pairKey('Kingdom of Georgia', 'Safavid Empire'),
	pairKey('Durrani Empire', 'Mughal Empire'),
	pairKey('Polish-Lithuanian Commonwealth', 'Prussia'),
	pairKey('Polish-Lithuanian Commonwealth', 'Russian Empire'),
	pairKey('Polish–Lithuanian Commonwealth', 'Prussia'),
	pairKey('Polish–Lithuanian Commonwealth', 'Russian Empire')
]);

const INTERSECTION_AREA_THRESHOLD_KM2 = 5_000;
const INTERSECTION_RATIO_THRESHOLD = 0.15;
const UNCODED_BASEMAP_WARN_KM2 = 25_000;

/** ISO codes expected to appear with full metadata in every early-modern snapshot. */
const MAJOR_POWER_CODES = [
	'FR',
	'AT',
	'ES',
	'RU',
	'SE',
	'TR',
	'GB',
	'PL',
	'CN',
	'IN'
] as const;

/** Primary sovereign polity names per code (checked before largest-area fallback). */
const CANONICAL_POLITY_NAMES: Partial<Record<string, readonly string[]>> = {
	CN: ['Ming Chinese Empire', 'Qing Empire', 'China', 'Manchu Empire'],
	PL: [
		'Polish-Lithuanian Commonwealth',
		'Polish–Lithuanian Commonwealth',
		'Poland-Lithuania',
		'Poland-Llituania',
		'Poland'
	],
	GB: ['United Kingdom', 'England and Ireland', 'Kingdom of England', 'Great Britain']
};

function pickMetadataFeature(code: string, matches: Feature[]): Feature {
	const canonical = CANONICAL_POLITY_NAMES[code];
	if (canonical) {
		for (const name of canonical) {
			const hit = matches.find((f) => readPolityLabel(f) === name);
			if (hit) return hit;
		}
	}
	return matches.reduce((best, f) => (area(f) > area(best) ? f : best), matches[0]);
}

function readPolityLabel(feature: Feature): string {
	return String(feature.properties?.polity ?? feature.properties?.name ?? '').trim();
}

function readCountryCode(feature: Feature): string | undefined {
	const code = feature.properties?.countryCode;
	return typeof code === 'string' && code ? code.toUpperCase() : undefined;
}

function isBasemapFeature(feature: Feature): boolean {
	return String(feature.properties?.source ?? '').includes('historical-basemaps');
}

function bboxOverlap(a: Feature, b: Feature): boolean {
	const [ax0, ay0, ax1, ay1] = bbox(a);
	const [bx0, by0, bx1, by1] = bbox(b);
	return ax1 >= bx0 && bx1 >= ax0 && ay1 >= by0 && by1 >= ay0;
}

function intersectionAreaKm2(a: Feature, b: Feature): number {
	if (!bboxOverlap(a, b)) return 0;
	try {
		const inter = intersect({ type: 'FeatureCollection', features: [a, b] });
		if (!inter) return 0;
		return area(inter) / 1e6;
	} catch {
		return 0;
	}
}

function isSignificantOverlap(a: Feature, b: Feature): boolean {
	const ia = intersectionAreaKm2(a, b);
	if (ia < INTERSECTION_AREA_THRESHOLD_KM2) return false;
	const sa = area(a) / 1e6;
	const sb = area(b) / 1e6;
	const min = Math.min(sa, sb);
	return ia > Math.max(min * INTERSECTION_RATIO_THRESHOLD, INTERSECTION_AREA_THRESHOLD_KM2);
}

function snapshotYearFromFilename(filename: string): number {
	return parseInt(filename.slice(0, 4), 10);
}

function listEarlyModernSnapshots(): string[] {
	if (!existsSync(BORDERS_DIR)) {
		throw new Error(`Missing borders directory: ${BORDERS_DIR}`);
	}
	return readdirSync(BORDERS_DIR)
		.filter((f) => f.endsWith('.json'))
		.filter((f) => {
			const year = snapshotYearFromFilename(f);
			return year >= EARLY_MODERN_FROM && year <= EARLY_MODERN_TO;
		})
		.sort();
}

interface OverlapViolation {
	snapshot: string;
	nameA: string;
	nameB: string;
	areaKm2: number;
}

interface MetadataViolation {
	snapshot: string;
	code: string;
	polity?: string;
	missing: string[];
}

interface UncodedWarning {
	snapshot: string;
	name: string;
	areaKm2: number;
}

function validateSnapshot(
	filename: string,
	features: Feature[]
): {
	overlaps: OverlapViolation[];
	metadata: MetadataViolation[];
	uncoded: UncodedWarning[];
} {
	const overlaps: OverlapViolation[] = [];
	const metadata: MetadataViolation[] = [];
	const uncoded: UncodedWarning[] = [];

	for (let i = 0; i < features.length; i++) {
		const feature = features[i];
		const name = readPolityLabel(feature);
		const code = readCountryCode(feature);

		if (!code && isBasemapFeature(feature) && name) {
			const a = area(feature) / 1e6;
			if (a >= UNCODED_BASEMAP_WARN_KM2) {
				uncoded.push({ snapshot: filename, name, areaKm2: a });
			}
		}
	}

	for (let i = 0; i < features.length; i++) {
		for (let j = i + 1; j < features.length; j++) {
			const a = features[i];
			const b = features[j];
			const nameA = readPolityLabel(a);
			const nameB = readPolityLabel(b);
			if (!nameA || !nameB) continue;
			if (!isSignificantOverlap(a, b)) continue;
			if (KNOWN_TOLERABLE_OVERLAPS.has(pairKey(nameA, nameB))) continue;
			const ia = intersectionAreaKm2(a, b);
			overlaps.push({ snapshot: filename, nameA, nameB, areaKm2: ia });
		}
	}

	for (const code of MAJOR_POWER_CODES) {
		const matches = features.filter((f) => readCountryCode(f) === code);
		if (matches.length === 0) continue;
		const best = pickMetadataFeature(code, matches);
		const missing: string[] = [];
		if (!best.properties?.flagId) missing.push('flagId');
		if (!best.properties?.governmentType) missing.push('governmentType');
		if (!best.properties?.leaderName) missing.push('leaderName');
		if (missing.length > 0) {
			metadata.push({
				snapshot: filename,
				code,
				polity: readPolityLabel(best),
				missing
			});
		}
	}

	return { overlaps, metadata, uncoded };
}

function main(): void {
	console.log(`Validating early-modern border overlaps (${EARLY_MODERN_FROM}–${EARLY_MODERN_TO})…`);

	const snapshots = listEarlyModernSnapshots();
	if (snapshots.length === 0) {
		throw new Error('No early-modern border snapshots found');
	}

	const allOverlaps: OverlapViolation[] = [];
	const allMetadata: MetadataViolation[] = [];
	const allUncoded: UncodedWarning[] = [];

	for (const filename of snapshots) {
		const raw = JSON.parse(readFileSync(join(BORDERS_DIR, filename), 'utf8'));
		const snapshot = borderSnapshotSchema.parse(raw);
		const collection = snapshot.geojson as FeatureCollection;
		const features = collection.features as Feature[];
		const result = validateSnapshot(filename, features);
		allOverlaps.push(...result.overlaps);
		allMetadata.push(...result.metadata);
		allUncoded.push(...result.uncoded);
	}

	if (allUncoded.length > 0) {
		console.warn(`⚠ ${allUncoded.length} large uncoded basemap feature(s) (audit nameCountryCode gaps):`);
		for (const w of allUncoded.slice(0, 20)) {
			console.warn(`  ${w.snapshot}: ${w.name} (${w.areaKm2.toFixed(0)} km²)`);
		}
		if (allUncoded.length > 20) {
			console.warn(`  … and ${allUncoded.length - 20} more`);
		}
	}

	if (allOverlaps.length > 0) {
		console.error(`✗ ${allOverlaps.length} significant overlap violation(s):`);
		for (const v of allOverlaps) {
			console.error(
				`  ${v.snapshot}: ${v.nameA} ↔ ${v.nameB} (${v.areaKm2.toFixed(0)} km² intersection)`
			);
		}
	}

	if (allMetadata.length > 0) {
		console.error(`✗ ${allMetadata.length} metadata violation(s) for major powers:`);
		for (const v of allMetadata) {
			console.error(
				`  ${v.snapshot}: ${v.code} (${v.polity ?? '?'}) missing ${v.missing.join(', ')}`
			);
		}
	}

	if (allOverlaps.length === 0 && allMetadata.length === 0) {
		console.log(
			`✓ ${snapshots.length} snapshots — no overlap or metadata violations (${allUncoded.length} uncoded warnings)`
		);
		process.exit(0);
	}

	process.exit(1);
}

main();
