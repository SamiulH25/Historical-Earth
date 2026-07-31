#!/usr/bin/env node
import { readFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import Database from 'better-sqlite3';
import {
	borderSnapshotSchema,
	dataManifestSchema,
	granularityRulesSchema,
	mapEntitiesSchema,
	relationsFileSchema
} from '../src/lib/schemas/data.js';
import { DATA_DB_FILENAME } from '../src/lib/data/schema.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, '..');
const DATA_DIR = join(ROOT, 'static', 'data');

function readJson(path: string): unknown {
	return JSON.parse(readFileSync(path, 'utf8'));
}

function validateDatabase(dbPath: string): void {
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

	console.log(`  entities: ${entityCount.count}`);
	console.log(`  granularity rules: ${granularityCount.count}`);
	console.log(`  border snapshots: ${borderCount.count}`);
	console.log(`  trade routes: ${routeCount.count}`);
	console.log(`  conflict zones: ${zoneCount.count}`);

	const borderDates = db
		.prepare(`SELECT date, geojson_json FROM border_snapshots ORDER BY date`)
		.all() as { date: string; geojson_json: string }[];

	for (const row of borderDates) {
		borderSnapshotSchema.parse({
			date: row.date,
			source: 'natural-earth-50m',
			geojson: JSON.parse(row.geojson_json)
		});
		console.log(`  ✓ border snapshot ${row.date}`);
	}

	db.close();
}

function main(): void {
	console.log('Validating Historical Earth static data…');

	const dbPath = join(DATA_DIR, DATA_DB_FILENAME);
	if (!existsSync(dbPath)) {
		throw new Error(`Missing ${DATA_DB_FILENAME} — run npm run data:build`);
	}
	validateDatabase(dbPath);

	const manifestPath = join(DATA_DIR, 'manifest.json');
	if (existsSync(manifestPath)) {
		const manifest = dataManifestSchema.parse(readJson(manifestPath));
		console.log(`✓ manifest.json (v${manifest.version}, region: ${manifest.region})`);

		const entitiesPath = join(DATA_DIR, manifest.files.entities);
		if (existsSync(entitiesPath)) {
			const entities = mapEntitiesSchema.parse(readJson(entitiesPath));
			console.log(`✓ ${manifest.files.entities} (${entities.length} entities)`);
		}

		const granularityPath = join(DATA_DIR, manifest.files.granularity);
		if (existsSync(granularityPath)) {
			const rules = granularityRulesSchema.parse(readJson(granularityPath));
			console.log(`✓ ${manifest.files.granularity} (${rules.length} rules)`);
		}
	}

	const relationsPath = join(DATA_DIR, 'relations.json');
	if (existsSync(relationsPath)) {
		const relations = relationsFileSchema.parse(readJson(relationsPath));
		console.log(
			`✓ relations.json (${relations.tradeRoutes.length} routes, ${relations.conflictZones.length} zones)`
		);
	}

	console.log('All data files passed validation.');
}

main();
