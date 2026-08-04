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
const borderPreviewByDate = new Map<string, BorderSnapshot>();
const borderSnapshotDateByActiveDate = new Map<string, string>();
const inflightBorderFetches = new Map<
	string,
	{ controller: AbortController; promise: Promise<BorderSnapshot> }
>();
const inflightBorderPreviewFetches = new Map<
	string,
	{ controller: AbortController; promise: Promise<BorderSnapshot> }
>();
const entitiesByDate = new Map<string, MapEntity[]>();
const relationsByDate = new Map<string, RelationsFile>();
const QUERY_CACHE_MAX = 64;
const BORDER_SNAPSHOT_CACHE_MAX = 96;

function trimCache<T>(cache: Map<string, T>): void {
	if (cache.size <= QUERY_CACHE_MAX) return;
	const oldest = cache.keys().next().value;
	if (oldest) cache.delete(oldest);
}

function trimBorderSnapshotCache(): void {
	if (borderSnapshotByDate.size <= BORDER_SNAPSHOT_CACHE_MAX) return;
	const oldest = borderSnapshotByDate.keys().next().value;
	if (oldest) borderSnapshotByDate.delete(oldest);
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
		notifyStoreReady();
	})();

	return initPromise;
}

const readyListeners = new Set<() => void>();

export function onDataStoreReady(listener: () => void): () => void {
	readyListeners.add(listener);
	if (db) {
		// Already initialized — fire immediately.
		listener();
	}
	return () => {
		readyListeners.delete(listener);
	};
}

function notifyStoreReady(): void {
	for (const listener of readyListeners) {
		listener();
	}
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
	jsonPath: string,
	signal?: AbortSignal
): Promise<BorderSnapshot> {
	const response = await fetch(`/data/${jsonPath}`, { signal });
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

function lookupBorderSnapshotRow(snapshotDate: string): {
	date: string;
	source: string;
	jsonPath: string;
} | null {
	const { columns, values } = queryRows(
		`SELECT date, source, json_path FROM border_snapshots WHERE date = ? LIMIT 1`,
		[snapshotDate]
	);
	if (!values.length) return null;
	const row: Record<string, SqlValue> = {};
	for (let i = 0; i < columns.length; i++) {
		row[columns[i]] = values[0][i];
	}
	const date = cellString(row.date) ?? snapshotDate;
	const source = cellString(row.source) ?? '';
	const jsonPath = cellString(row.json_path);
	if (!jsonPath) return null;
	return { date, source, jsonPath };
}

/** Fetch a border snapshot by its canonical date key (skips floor lookup). */
export async function queryBorderSnapshotBySnapshotDate(
	snapshotDate: string,
	signal?: AbortSignal
): Promise<BorderSnapshot | null> {
	const cached = borderSnapshotByDate.get(snapshotDate);
	if (cached) return cached;

	const inflight = inflightBorderFetches.get(snapshotDate);
	if (inflight) {
		if (signal?.aborted) {
			throw new DOMException('Aborted', 'AbortError');
		}
		return new Promise<BorderSnapshot>((resolve, reject) => {
			const onAbort = () => reject(new DOMException('Aborted', 'AbortError'));
			signal?.addEventListener('abort', onAbort, { once: true });
			inflight.promise
				.then(resolve, reject)
				.finally(() => signal?.removeEventListener('abort', onAbort));
		});
	}

	const row = lookupBorderSnapshotRow(snapshotDate);
	if (!row) return null;

	const controller = new AbortController();
	if (signal) {
		if (signal.aborted) {
			throw new DOMException('Aborted', 'AbortError');
		}
		signal.addEventListener('abort', () => controller.abort(), { once: true });
	}

	const promise = fetchBorderSnapshotFromPath(
		row.date,
		row.source,
		row.jsonPath,
		controller.signal
	).then((snapshot) => {
	borderSnapshotByDate.set(snapshot.date, snapshot);
trimBorderSnapshotCache();
		return snapshot;
	});

	inflightBorderFetches.set(snapshotDate, { controller, promise });
	try {
		return await promise;
	} finally {
		inflightBorderFetches.delete(snapshotDate);
	}
}

export function isBorderPreviewCached(snapshotDate: string): boolean {
	return borderPreviewByDate.has(snapshotDate);
}

async function fetchBorderPreviewFromPath(
	date: string,
	signal?: AbortSignal
): Promise<BorderSnapshot> {
	const jsonPath = `borders-preview/${date}.json`;
	const response = await fetch(`/data/${jsonPath}`, { signal });
	if (!response.ok) {
		throw new Error(`Failed to load border preview ${jsonPath}: ${response.status}`);
	}
	const data = (await response.json()) as BorderSnapshot;
	return {
		date: data.date ?? date,
		source: data.source ?? 'preview',
		geojson: data.geojson ?? { type: 'FeatureCollection', features: [] }
	};
}

/** Fetch compact scrub-preview geometry for a snapshot date. */
export async function queryBorderPreviewBySnapshotDate(
	snapshotDate: string,
	signal?: AbortSignal
): Promise<BorderSnapshot | null> {
	const cached = borderPreviewByDate.get(snapshotDate);
	if (cached) return cached;

	const inflight = inflightBorderPreviewFetches.get(snapshotDate);
	if (inflight) {
		if (signal?.aborted) {
			throw new DOMException('Aborted', 'AbortError');
		}
		return new Promise<BorderSnapshot>((resolve, reject) => {
			const onAbort = () => reject(new DOMException('Aborted', 'AbortError'));
			signal?.addEventListener('abort', onAbort, { once: true });
			inflight.promise
				.then(resolve, reject)
				.finally(() => signal?.removeEventListener('abort', onAbort));
		});
	}

	const controller = new AbortController();
	if (signal) {
		if (signal.aborted) {
			throw new DOMException('Aborted', 'AbortError');
		}
		signal.addEventListener('abort', () => controller.abort(), { once: true });
	}

	const promise = fetchBorderPreviewFromPath(snapshotDate, controller.signal).then((snapshot) => {
		borderPreviewByDate.set(snapshot.date, snapshot);
		trimBorderPreviewCache();
		return snapshot;
	});

	inflightBorderPreviewFetches.set(snapshotDate, { controller, promise });
	try {
		return await promise;
	} finally {
		inflightBorderPreviewFetches.delete(snapshotDate);
	}
}

function trimBorderPreviewCache(): void {
	if (borderPreviewByDate.size <= BORDER_SNAPSHOT_CACHE_MAX) return;
	const oldest = borderPreviewByDate.keys().next().value;
	if (oldest) borderPreviewByDate.delete(oldest);
}

export function isBorderSnapshotCached(snapshotDate: string): boolean {
	return borderSnapshotByDate.has(snapshotDate);
}

export async function queryBorderSnapshotForDate(
	activeDate: string,
	signal?: AbortSignal
): Promise<BorderSnapshot | null> {
	const snapshotDate = queryBorderSnapshotDateForDate(activeDate);
	if (!snapshotDate) return null;
	return queryBorderSnapshotBySnapshotDate(snapshotDate, signal);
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

const entityByIdCache = new Map<string, MapEntity>();

export function queryEntityById(id: string): MapEntity | undefined {
	if (!db) return undefined;

	const cached = entityByIdCache.get(id);
	if (cached) return cached;

	const { columns, values } = queryRows(
		`SELECT id, type, name, lon, lat, geometry_json, valid_from, valid_to, wikidata_id, card_json
     FROM entities
     WHERE id = ?`,
		[id]
	);

	if (!values.length) return undefined;

	const entity = rowToEntity(columns, values[0]);
	entityByIdCache.set(id, entity);
	if (entityByIdCache.size > QUERY_CACHE_MAX) {
		const oldest = entityByIdCache.keys().next().value;
		if (oldest) entityByIdCache.delete(oldest);
	}
	return entity;
}

export function queryAllWars(): MapEntity[] {
	if (!db) return [];

	const { columns, values } = queryRows(
		`SELECT id, type, name, lon, lat, geometry_json, valid_from, valid_to, wikidata_id, card_json
     FROM entities
     WHERE type = 'war'
     ORDER BY valid_from`
	);

	return values.map((row) => rowToEntity(columns, row));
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
	borderPreviewByDate.clear();
	borderSnapshotDateByActiveDate.clear();
	for (const { controller } of inflightBorderFetches.values()) {
		controller.abort();
	}
	inflightBorderFetches.clear();
	for (const { controller } of inflightBorderPreviewFetches.values()) {
		controller.abort();
	}
	inflightBorderPreviewFetches.clear();
	entitiesByDate.clear();
	relationsByDate.clear();
	entityByIdCache.clear();
	if (db) {
		db.close();
		db = null;
	}
	initPromise = null;
}
