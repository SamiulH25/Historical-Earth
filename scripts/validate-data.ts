#!/usr/bin/env node
import { readFileSync, existsSync, readdirSync, statSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import Database from 'better-sqlite3';
import {
	borderSnapshotSchema,
	dataManifestSchema,
	granularityRulesSchema,
	mapEntitiesSchema,
	relationsFileSchema
} from '../src/lib/schemas/data.js';
import { warTheaterArtifactSchema } from '../src/lib/schemas/warTheater.js';
import { DATA_DB_FILENAME } from '../src/lib/data/schema.js';
import { computePreviewStats } from './generate-border-previews.js';
import { computeAtlasStats } from './generate-border-atlas.js';
import { ATLAS_ERAS } from '../src/lib/data/borderAtlasSchema.js';
import {
	assertRequiredSubYearSnapshotsPresent,
	REQUIRED_SUB_YEAR_BORDER_SNAPSHOTS
} from './lib/border-snapshot-granularity.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, '..');
const DATA_DIR = join(ROOT, 'static', 'data');
const BORDERS_DIR = join(DATA_DIR, 'borders');
const PREVIEW_DIR = join(DATA_DIR, 'borders-preview');
const ATLAS_DIR = join(DATA_DIR, 'borders-atlas');
const SCRUB_DIR = join(DATA_DIR, 'borders-scrub');

function readJson(path: string): unknown {
	return JSON.parse(readFileSync(path, 'utf8'));
}

function validateBorderPreviews(borderDates: string[]): void {
	if (!existsSync(PREVIEW_DIR)) {
		throw new Error('Missing borders-preview/ — run npm run data:previews:build');
	}

	const previewSizes: number[] = [];
	let fullTotalBytes = 0;

	for (const date of borderDates) {
		const file = `${date}.json`;
		const fullPath = join(BORDERS_DIR, file);
		const previewPath = join(PREVIEW_DIR, file);

		if (!existsSync(fullPath)) {
			throw new Error(`Missing full border snapshot: ${file}`);
		}
		if (!existsSync(previewPath)) {
			throw new Error(`Missing border preview for ${date} — run npm run data:previews:build`);
		}

		fullTotalBytes += statSync(fullPath).size;
		const previewRaw = readJson(previewPath);
		const preview = borderSnapshotSchema.parse(previewRaw);
		if (preview.date !== date) {
			throw new Error(`Preview date mismatch for ${file}: ${preview.date}`);
		}
		if (!preview.geojson.features.length) {
			throw new Error(`Preview ${file} has no features`);
		}

		const previewBytes = statSync(previewPath).size;
		if (previewBytes > 1024 * 1024) {
			throw new Error(`Preview ${file} exceeds 1MB (${previewBytes} bytes)`);
		}
		previewSizes.push(previewBytes);
	}

	const stats = computePreviewStats(previewSizes, fullTotalBytes);
	console.log(
		`✓ borders-preview/ (${stats.count} files, ${(stats.totalBytes / 1024 / 1024).toFixed(1)} MB, ${stats.reductionRatio.toFixed(1)}× smaller than full)`
	);
	console.log(
		`  preview sizes — median: ${(stats.medianBytes / 1024).toFixed(0)} KB, p95: ${(stats.p95Bytes / 1024).toFixed(0)} KB, max: ${(stats.maxBytes / 1024).toFixed(0)} KB`
	);

	const previewFiles = readdirSync(PREVIEW_DIR).filter((f) => f.endsWith('.json'));
	const expected = new Set(borderDates.map((d) => `${d}.json`));
	for (const file of previewFiles) {
		if (!expected.has(file)) {
			throw new Error(`Stale preview file without matching full snapshot: ${file}`);
		}
	}
}

function validateBorderAtlas(borderDates: string[]): void {
	if (!existsSync(ATLAS_DIR)) {
		throw new Error('Missing borders-atlas/ — run npm run data:atlas:build');
	}

	const atlasDates = new Set<string>();
	const chunkBytes: Record<string, number> = {};
	const snapshotBytes: number[] = [];
	let fullTotalBytes = 0;

	for (const era of ATLAS_ERAS) {
		const chunkPath = join(ATLAS_DIR, `${era}.json`);
		if (!existsSync(chunkPath)) {
			throw new Error(`Missing atlas chunk ${era}.json — run npm run data:atlas:build`);
		}
		chunkBytes[era] = statSync(chunkPath).size;
		const chunk = readJson(chunkPath) as {
			era: string;
			dates: string[];
			snapshots: Record<string, unknown[]>;
		};
		if (chunk.era !== era) {
			throw new Error(`Atlas chunk era mismatch: ${chunk.era} !== ${era}`);
		}
		for (const date of chunk.dates) {
			atlasDates.add(date);
			const polities = chunk.snapshots[date];
			if (!polities?.length) {
				throw new Error(`Atlas chunk ${era} missing polities for ${date}`);
			}
			snapshotBytes.push(Buffer.byteLength(JSON.stringify(polities), 'utf8'));
		}
	}

	for (const date of borderDates) {
		const fullPath = join(BORDERS_DIR, `${date}.json`);
		fullTotalBytes += statSync(fullPath).size;
		if (!atlasDates.has(date)) {
			throw new Error(`Missing atlas entry for ${date}`);
		}
	}

	const stats = computeAtlasStats(chunkBytes, snapshotBytes, fullTotalBytes);
	if (stats.totalBytes > 25 * 1024 * 1024) {
		throw new Error(`Atlas total size ${stats.totalBytes} exceeds 25MB budget`);
	}

	console.log(
		`✓ borders-atlas/ (${stats.snapshotCount} snapshots, ${(stats.totalBytes / 1024 / 1024).toFixed(2)} MB, ${stats.reductionRatio.toFixed(1)}× smaller than full)`
	);
	console.log(
		`  atlas per-snapshot — median: ${(stats.medianSnapshotBytes / 1024).toFixed(0)} KB, p95: ${(stats.p95SnapshotBytes / 1024).toFixed(0)} KB, max: ${(stats.maxSnapshotBytes / 1024).toFixed(0)} KB`
	);
}

function validateBorderScrub(borderDates: string[]): void {
	if (!existsSync(SCRUB_DIR)) {
		throw new Error('Missing borders-scrub/ — run npm run data:scrub:build');
	}

	const indexPath = join(SCRUB_DIR, 'index.json');
	if (!existsSync(indexPath)) {
		throw new Error('Missing borders-scrub/index.json — run npm run data:scrub:build');
	}

	const index = readJson(indexPath) as {
		dates: string[];
		dateToIndex: Record<string, number>;
		eraRanges: Record<string, [number, number]>;
		eras: string[];
	};

	if (index.dates.length !== borderDates.length) {
		throw new Error(
			`Scrub index has ${index.dates.length} dates, expected ${borderDates.length}`
		);
	}

	for (const date of borderDates) {
		const idx = index.dateToIndex[date];
		if (typeof idx !== 'number') {
			throw new Error(`Missing scrub index entry for ${date}`);
		}
		if (index.dates[idx] !== date) {
			throw new Error(`Scrub index mismatch at ${idx}: ${index.dates[idx]} !== ${date}`);
		}
	}

	let totalBytes = statSync(indexPath).size;
	const eraFeatureCounts: Record<string, number> = {};
	const snapshotIndices = new Set<number>();

	for (const era of ATLAS_ERAS) {
		const geoPath = join(SCRUB_DIR, `${era}.geojson`);
		if (!existsSync(geoPath)) {
			throw new Error(`Missing scrub GeoJSON ${era}.geojson — run npm run data:scrub:build`);
		}
		totalBytes += statSync(geoPath).size;
		const fc = readJson(geoPath) as { features: Array<{ properties?: { si?: number } }> };
		eraFeatureCounts[era] = fc.features.length;
		for (const feature of fc.features) {
			const si = feature.properties?.si;
			if (typeof si !== 'number') {
				throw new Error(`Scrub feature missing si in ${era}`);
			}
			snapshotIndices.add(si);
		}
	}

	if (snapshotIndices.size !== borderDates.length) {
		throw new Error(
			`Scrub sources cover ${snapshotIndices.size} snapshot indices, expected ${borderDates.length}`
		);
	}

	if (totalBytes > 40 * 1024 * 1024) {
		throw new Error(`Scrub total size ${totalBytes} exceeds 40MB budget`);
	}

	console.log(
		`✓ borders-scrub/ (${index.dates.length} snapshots, ${(totalBytes / 1024 / 1024).toFixed(2)} MB, ${Object.values(eraFeatureCounts).reduce((a, b) => a + b, 0)} features)`
	);
}

function validateDatabase(dbPath: string): string[] {
	const db = new Database(dbPath, { readonly: true });

	const meta = db
		.prepare(
			`SELECT version, generated_at, region, date_from, date_to FROM dataset_meta WHERE id = 1`
		)
		.get() as
		| { version: string; generated_at: string; region: string; date_from: string; date_to: string }
		| undefined;

	if (!meta) {
		throw new Error(`${DATA_DB_FILENAME}: missing dataset_meta row`);
	}

	console.log(
		`✓ ${DATA_DB_FILENAME} (v${meta.version}, region: ${meta.region}, ${meta.date_from} → ${meta.date_to})`
	);

	const entityCount = db.prepare(`SELECT COUNT(*) AS count FROM entities`).get() as { count: number };
	const granularityCount = db
		.prepare(`SELECT COUNT(*) AS count FROM granularity_rules`)
		.get() as { count: number };
	const borderCount = db
		.prepare(`SELECT COUNT(*) AS count FROM border_snapshots`)
		.get() as { count: number };
	const routeCount = db.prepare(`SELECT COUNT(*) AS count FROM trade_routes`).get() as { count: number };
	const zoneCount = db.prepare(`SELECT COUNT(*) AS count FROM conflict_zones`).get() as { count: number };

	const warCount = db
		.prepare(`SELECT COUNT(*) AS count FROM entities WHERE type = 'war'`)
		.get() as { count: number };
	const battleCount = db
		.prepare(`SELECT COUNT(*) AS count FROM entities WHERE type = 'battle'`)
		.get() as { count: number };
	const frontCount = db
		.prepare(`SELECT COUNT(*) AS count FROM entities WHERE type = 'front'`)
		.get() as { count: number };

	console.log(`  entities: ${entityCount.count}`);
	console.log(`    wars: ${warCount.count}`);
	console.log(`    battles: ${battleCount.count}`);
	console.log(`    fronts: ${frontCount.count}`);
	console.log(`  granularity rules: ${granularityCount.count}`);
	console.log(`  border snapshots: ${borderCount.count}`);
	console.log(`  trade routes: ${routeCount.count}`);
	console.log(`  conflict zones: ${zoneCount.count}`);

	const warEntities = db
		.prepare(`SELECT id, card_json FROM entities WHERE type = 'war'`)
		.all() as { id: string; card_json: string }[];
	for (const war of warEntities) {
		const card = JSON.parse(war.card_json) as { war?: unknown };
		if (!card.war) {
			throw new Error(`War entity ${war.id} missing card.war metadata`);
		}
	}
	if (warCount.count > 0) {
		console.log(`  ✓ ${warCount.count} war entities carry theater metadata`);
	}

	const borderDates = db
		.prepare(`SELECT date FROM border_snapshots ORDER BY date`)
		.all()
		.map((row) => String((row as { date: string }).date));

	assertRequiredSubYearSnapshotsPresent(borderDates);

	for (const date of REQUIRED_SUB_YEAR_BORDER_SNAPSHOTS) {
		if (!existsSync(join(BORDERS_DIR, `${date}.json`))) {
			throw new Error(`Missing required sub-year border snapshot file: ${date}.json`);
		}
		if (!existsSync(join(PREVIEW_DIR, `${date}.json`))) {
			throw new Error(`Missing required sub-year border preview: ${date}.json`);
		}
		const idx = borderDates.indexOf(date);
		if (idx < 0) {
			throw new Error(`Required sub-year snapshot ${date} missing from border_snapshots table`);
		}
	}

	console.log(
		`✓ required sub-year border snapshots (${REQUIRED_SUB_YEAR_BORDER_SNAPSHOTS.length} dates in manifest, atlas, scrub, and SQLite)`
	);

	db.close();
	return borderDates;
}

function main(): void {
	console.log('Validating Historical Earth static data…');

	const dbPath = join(DATA_DIR, DATA_DB_FILENAME);
	if (!existsSync(dbPath)) {
		throw new Error(`Missing ${DATA_DB_FILENAME} — run npm run data:build`);
	}
	const borderDates = validateDatabase(dbPath);
	validateBorderPreviews(borderDates);
	validateBorderAtlas(borderDates);
	validateBorderScrub(borderDates);

	const manifestPath = join(DATA_DIR, 'manifest.json');
	if (existsSync(manifestPath)) {
		const manifest = dataManifestSchema.parse(readJson(manifestPath));
		console.log(`✓ manifest.json (v${manifest.version}, region: ${manifest.region})`);

		const entitiesPath = join(DATA_DIR, manifest.files.entities);
		if (existsSync(entitiesPath)) {
			const entities = mapEntitiesSchema.parse(readJson(entitiesPath));
			console.log(`✓ ${manifest.files.entities} (${entities.length} entities)`);

			const ids = entities.map((e) => e.id);
			const seen = new Set<string>();
			const duplicates: string[] = [];
			for (const id of ids) {
				if (seen.has(id)) duplicates.push(id);
				seen.add(id);
			}
			if (duplicates.length > 0) {
				throw new Error(`Duplicate entity IDs: ${[...new Set(duplicates)].join(', ')}`);
			}
			console.log(`  ✓ ${ids.length} unique entity ids`);

			const warEntities = entities.filter((e) => e.type === 'war');
			if (warEntities.length !== 19) {
				throw new Error(`Expected 19 war entities, found ${warEntities.length}`);
			}
		}

		const granularityPath = join(DATA_DIR, manifest.files.granularity);
		if (existsSync(granularityPath)) {
			const rules = granularityRulesSchema.parse(readJson(granularityPath));
			console.log(`✓ ${manifest.files.granularity} (${rules.length} rules)`);
		}

		if (manifest.files.warTheatersV2?.length) {
			for (const ref of manifest.files.warTheatersV2) {
				const artifactPath = join(DATA_DIR, ref.path);
				if (!existsSync(artifactPath)) {
					throw new Error(`Missing war theater artifact: ${ref.path}`);
				}
				const artifact = warTheaterArtifactSchema.parse(readJson(artifactPath));
				if (artifact.warId !== ref.warId) {
					throw new Error(
						`War theater warId mismatch in ${ref.path}: expected ${ref.warId}, got ${artifact.warId}`
					);
				}
				console.log(
					`✓ ${ref.path} (${artifact.keyframes.length} keyframes, version ${artifact.version})`
				);
			}
		}
	}

	const relationsPath = join(DATA_DIR, 'relations.json');
	if (existsSync(relationsPath)) {
		const relations = relationsFileSchema.parse(readJson(relationsPath));
		console.log(
			`✓ relations.json (${relations.tradeRoutes.length} routes, ${relations.conflictZones.length} conflict zones)`
		);
	}

	console.log('All data files passed validation.');

	// Snapshot quality: missing flag assets and invalid geometry are hard failures.
	const audit = spawnSync('tsx', [join(__dirname, 'audit-snapshot-quality.ts')], {
		cwd: ROOT,
		encoding: 'utf8'
	});
	if (audit.stdout) process.stdout.write(audit.stdout);
	if (audit.stderr) process.stderr.write(audit.stderr);
	if (audit.status !== 0) {
		throw new Error('Snapshot quality audit failed — run npm run data:audit:snapshots');
	}
}

main();
