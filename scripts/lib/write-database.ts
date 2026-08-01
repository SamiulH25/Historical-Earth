import Database from 'better-sqlite3';
import { mkdirSync, unlinkSync } from 'node:fs';
import { dirname } from 'node:path';
import type { BorderSnapshot, DataManifest, GranularityRule, MapEntity } from '../../src/lib/types/data.js';
import type { RelationsFile } from '../../src/lib/layers/types.js';
import { CREATE_SCHEMA_SQL } from '../../src/lib/data/schema.js';

export interface DatabaseWriteInput {
	manifest: DataManifest;
	entities: MapEntity[];
	granularity: GranularityRule[];
	relations: RelationsFile;
	borderSnapshots: BorderSnapshot[];
}

export function writeHistoricalEarthDatabase(dbPath: string, input: DatabaseWriteInput): void {
	mkdirSync(dirname(dbPath), { recursive: true });

	try {
		unlinkSync(dbPath);
	} catch {
		// fresh build
	}

	const db = new Database(dbPath);
	db.exec(CREATE_SCHEMA_SQL);

	const insertMeta = db.prepare(
		`INSERT INTO dataset_meta (id, version, generated_at, region, date_from, date_to)
     VALUES (1, ?, ?, ?, ?, ?)`
	);
	insertMeta.run(
		input.manifest.version,
		input.manifest.generatedAt,
		input.manifest.region,
		input.manifest.dateRange.from,
		input.manifest.dateRange.to
	);

	const insertSource = db.prepare(
		`INSERT INTO data_sources (id, name, url, license) VALUES (?, ?, ?, ?)`
	);
	for (const source of input.manifest.sources) {
		insertSource.run(source.id, source.name, source.url ?? null, source.license ?? null);
	}

	const insertEntity = db.prepare(
		`INSERT INTO entities (
      id, type, name, lon, lat, geometry_json, valid_from, valid_to, wikidata_id, card_json
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
	);
	for (const entity of input.entities) {
		insertEntity.run(
			entity.id,
			entity.type,
			entity.name,
			entity.position.lon,
			entity.position.lat,
			entity.geometry ? JSON.stringify(entity.geometry) : null,
			entity.validFrom ?? null,
			entity.validTo ?? null,
			entity.wikidataId ?? null,
			JSON.stringify(entity.card)
		);
	}

	const insertRoute = db.prepare(
		`INSERT INTO trade_routes (id, name, coordinates_json, valid_from, valid_to, card_json)
     VALUES (?, ?, ?, ?, ?, ?)`
	);
	for (const route of input.relations.tradeRoutes) {
		insertRoute.run(
			route.id,
			route.name,
			JSON.stringify(route.coordinates),
			route.validFrom ?? null,
			route.validTo ?? null,
			route.card ? JSON.stringify(route.card) : null
		);
	}

	const insertZone = db.prepare(
		`INSERT INTO conflict_zones (id, name, geometry_json, valid_from, valid_to, card_json)
     VALUES (?, ?, ?, ?, ?, ?)`
	);
	for (const zone of input.relations.conflictZones) {
		insertZone.run(
			zone.id,
			zone.name,
			JSON.stringify(zone.geometry),
			zone.validFrom ?? null,
			zone.validTo ?? null,
			zone.card ? JSON.stringify(zone.card) : null
		);
	}

	const insertBorder = db.prepare(
		`INSERT INTO border_snapshots (date, source, json_path) VALUES (?, ?, ?)`
	);
	for (const snapshot of input.borderSnapshots) {
		const year = snapshot.date.slice(0, 4);
		insertBorder.run(snapshot.date, snapshot.source, `borders/${year}.json`);
	}

	const insertGranularity = db.prepare(
		`INSERT INTO granularity_rules (region_id, date_from, date_to, step_days, reason)
     VALUES (?, ?, ?, ?, ?)`
	);
	for (const rule of input.granularity) {
		insertGranularity.run(
			rule.regionId,
			rule.from,
			rule.to,
			rule.stepDays,
			rule.reason ?? null
		);
	}

	db.close();
}
