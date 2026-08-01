import initSqlJs, { type Database, type SqlValue } from 'sql.js';
import wasmUrl from 'sql.js/dist/sql-wasm.wasm?url';
import type { GranularityRule as DataGranularityRule, BorderSnapshot } from '$lib/types/data';
import type {
	ConflictZone,
	MapEntity,
	RelationsFile,
	TradeRoute
} from '$lib/layers/types';
import { DATA_DB_FILENAME } from './schema';
import { replaceGranularityRules } from '$lib/time/granularity';

let db: Database | null = null;
let initPromise: Promise<void> | null = null;

const borderSnapshotByDate = new Map<string, BorderSnapshot>();
const borderSnapshotDateByActiveDate = new Map<string, string>();
const entitiesByDate = new Map<string, MapEntity[]>();
const relationsByDate = new Map<string, RelationsFile>();
const QUERY_CACHE_MAX = 64;

function trimCache<T>(cache: Map<string, T>): void {
	if (cache.size <= QUERY_CACHE_MAX) return;
	const oldest = cache.keys().next().value;
	if (oldest) cache.delete(oldest);
}

function requireDb(): Database {
	if (!db) {
		throw new Error('Data store not initialized — call initDataStore() first.');
	}
	return db;
}

function cellString(value: SqlValue | undefined): string | undefined {
	if (value === null || value === undefined) return undefined;
	return String(value);
}

function cellNumber(value: SqlValue | undefined): number | undefined {
	if (value === null || value === undefined) return undefined;
	const n = Number(value);
	return Number.isFinite(n) ? n : undefined;
}

function parseJson<T>(raw: SqlValue | undefined): T | undefined {
	const text = cellString(raw);
	if (!text) return undefined;
	return JSON.parse(text) as T;
}

function rowToEntity(columns: string[], values: SqlValue[]): MapEntity {
	const row: Record<string, SqlValue> = {};
	for (let i = 0; i < columns.length; i++) {
		row[columns[i]] = values[i];
	}

	return {
		id: cellString(row.id) ?? '',
		type: cellString(row.type) as MapEntity['type'],
		name: cellString(row.name) ?? '',
		position: {
			lon: cellNumber(row.lon) ?? 0,
			lat: cellNumber(row.lat) ?? 0
		},
		geometry: parseJson(row.geometry_json),
		validFrom: cellString(row.valid_from),
		validTo: cellString(row.valid_to) ?? null,
		wikidataId: cellString(row.wikidata_id),
		card: parseJson(row.card_json) ?? {
			title: cellString(row.name) ?? '',
			summary: '',
			dateLabel: ''
		}
	};
}

function rowToTradeRoute(columns: string[], values: SqlValue[]): TradeRoute {
	const row: Record<string, SqlValue> = {};
	for (let i = 0; i < columns.length; i++) {
		row[columns[i]] = values[i];
	}

	return {
		id: cellString(row.id) ?? '',
		name: cellString(row.name) ?? '',
		coordinates: parseJson(row.coordinates_json) ?? [],
		validFrom: cellString(row.valid_from),
		validTo: cellString(row.valid_to) ?? null,
		card: parseJson(row.card_json)
	};
}

function rowToConflictZone(columns: string[], values: SqlValue[]): ConflictZone {
	const row: Record<string, SqlValue> = {};
	for (let i = 0; i < columns.length; i++) {
		row[columns[i]] = values[i];
	}

	return {
		id: cellString(row.id) ?? '',
		name: cellString(row.name) ?? '',
		geometry: parseJson(row.geometry_json) ?? { type: 'Polygon', coordinates: [] },
		validFrom: cellString(row.valid_from),
		validTo: cellString(row.valid_to) ?? null,
		card: parseJson(row.card_json)
	};
}

function queryRows(sql: string, params: SqlValue[] = []): { columns: string[]; values: SqlValue[][] } {
	const result = requireDb().exec(sql, params);
	if (!result.length) return { columns: [], values: [] };
	return { columns: result[0].columns, values: result[0].values };
}

export function isDataStoreReady(): boolean {
	return db !== null;
}

export async function initDataStore(): Promise<void> {
	if (db) return;
	if (initPromise) return initPromise;

	initPromise = (async () => {
		const SQL = await initSqlJs({ locateFile: () => wasmUrl });
		const response = await fetch(`/data/${DATA_DB_FILENAME}`);
		if (!response.ok) {
			throw new Error(`Failed to load ${DATA_DB_FILENAME}: ${response.status}`);
		}
		const buffer = await response.arrayBuffer();
		db = new SQL.Database(new Uint8Array(buffer));
		replaceGranularityRules(queryGranularityRules());
	})();

	return initPromise;
}

export function queryGranularityRules(): DataGranularityRule[] {
	const { columns, values } = queryRows(
		`SELECT region_id, date_from, date_to, step_days, reason
     FROM granularity_rules
     ORDER BY date_from, date_to`
	);

	return values.map((row) => {
		const record: Record<string, SqlValue> = {};
		for (let i = 0; i < columns.length; i++) {
			record[columns[i]] = row[i];
		}
		return {
			regionId: cellString(record.region_id) ?? 'north-america',
			from: cellString(record.date_from) ?? '',
			to: cellString(record.date_to) ?? '',
			stepDays: cellNumber(record.step_days) ?? 365,
			reason: cellString(record.reason)
		};
	});
}

export function queryBorderSnapshotDates(): string[] {
	const { values } = queryRows(`SELECT date FROM border_snapshots ORDER BY date`);
	return values.map((row) => String(row[0]));
}

/** Lightweight lookup — which border snapshot applies without loading GeoJSON. */
export function queryBorderSnapshotDateForDate(activeDate: string): string | null {
	const cached = borderSnapshotDateByActiveDate.get(activeDate);
	if (cached) return cached;

	const { values } = queryRows(
		`SELECT date FROM border_snapshots WHERE date <= ? ORDER BY date DESC LIMIT 1`,
		[activeDate]
	);

	if (!values.length) return null;

	const snapshotDate = String(values[0][0]);
	borderSnapshotDateByActiveDate.set(activeDate, snapshotDate);
trimCache(borderSnapshotDateByActiveDate);

	return snapshotDate;
}

async function fetchBorderSnapshotFromPath(
	date: string,
	source: string,
	jsonPath: string
): Promise<BorderSnapshot> {
	const response = await fetch(`/data/${jsonPath}`);
	if (!response.ok) {
		throw new Error(`Failed to load border snapshot ${jsonPath}: ${response.status}`);
	}
	const data = (await response.json()) as BorderSnapshot;
	return {
		date: data.date ?? date,
		source: data.source ?? source,
		geojson: data.geojson ?? { type: 'FeatureCollection', features: [] }
	};
}

export async function queryBorderSnapshotForDate(
	activeDate: string
): Promise<BorderSnapshot | null> {
	const cachedActive = borderSnapshotByDate.get(activeDate);
	if (cachedActive) return cachedActive;

	const { columns, values } = queryRows(
		`SELECT date, source, json_path
     FROM border_snapshots
     WHERE date <= ?
     ORDER BY date DESC
     LIMIT 1`,
		[activeDate]
	);

	if (!values.length) return null;

	const row: Record<string, SqlValue> = {};
	for (let i = 0; i < columns.length; i++) {
		row[columns[i]] = values[0][i];
	}

	const date = cellString(row.date) ?? activeDate;
	const source = cellString(row.source) ?? '';
	const jsonPath = cellString(row.json_path);
	if (!jsonPath) return null;

	const snapshot = await fetchBorderSnapshotFromPath(date, source, jsonPath);

	borderSnapshotByDate.set(activeDate, snapshot);
	borderSnapshotByDate.set(snapshot.date, snapshot);
	trimCache(borderSnapshotByDate);

	return snapshot;
}

export function queryEntitiesForDate(activeDate: string): MapEntity[] {
	const cached = entitiesByDate.get(activeDate);
	if (cached) return cached;

	const { columns, values } = queryRows(
		`SELECT id, type, name, lon, lat, geometry_json, valid_from, valid_to, wikidata_id, card_json
     FROM entities
     WHERE (valid_from IS NULL OR valid_from <= ?)
       AND (valid_to IS NULL OR valid_to >= ?)
     ORDER BY type, name`,
		[activeDate, activeDate]
	);

	const entities = values.map((row) => rowToEntity(columns, row));
	entitiesByDate.set(activeDate, entities);
trimCache(entitiesByDate);
	return entities;
}

export function queryRelationsForDate(activeDate: string): RelationsFile {
	const cached = relationsByDate.get(activeDate);
	if (cached) return cached;

	const routeResult = queryRows(
		`SELECT id, name, coordinates_json, valid_from, valid_to, card_json
     FROM trade_routes
     WHERE (valid_from IS NULL OR valid_from <= ?)
       AND (valid_to IS NULL OR valid_to >= ?)`,
		[activeDate, activeDate]
	);

	const zoneResult = queryRows(
		`SELECT id, name, geometry_json, valid_from, valid_to, card_json
     FROM conflict_zones
     WHERE (valid_from IS NULL OR valid_from <= ?)
       AND (valid_to IS NULL OR valid_to >= ?)`,
		[activeDate, activeDate]
	);

	const relations: RelationsFile = {
		tradeRoutes: routeResult.values.map((row) => rowToTradeRoute(routeResult.columns, row)),
		conflictZones: zoneResult.values.map((row) => rowToConflictZone(zoneResult.columns, row))
	};
	relationsByDate.set(activeDate, relations);
trimCache(relationsByDate);
	return relations;
}

export function closeDataStore(): void {
	borderSnapshotByDate.clear();
	borderSnapshotDateByActiveDate.clear();
	entitiesByDate.clear();
	relationsByDate.clear();
	if (db) {
		db.close();
		db = null;
	}
	initPromise = null;
}
