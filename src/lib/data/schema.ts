/** SQLite schema shared by the build pipeline and runtime validation. */

export const DATA_DB_FILENAME = 'historical-earth.db';

export const CREATE_SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS dataset_meta (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  version TEXT NOT NULL,
  generated_at TEXT NOT NULL,
  region TEXT NOT NULL,
  date_from TEXT NOT NULL,
  date_to TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS data_sources (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  url TEXT,
  license TEXT
);

CREATE TABLE IF NOT EXISTS entities (
  id TEXT PRIMARY KEY,
  type TEXT NOT NULL,
  name TEXT NOT NULL,
  lon REAL NOT NULL,
  lat REAL NOT NULL,
  geometry_json TEXT,
  valid_from TEXT,
  valid_to TEXT,
  wikidata_id TEXT,
  card_json TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_entities_type ON entities(type);
CREATE INDEX IF NOT EXISTS idx_entities_dates ON entities(valid_from, valid_to);

CREATE TABLE IF NOT EXISTS trade_routes (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  coordinates_json TEXT NOT NULL,
  valid_from TEXT,
  valid_to TEXT,
  card_json TEXT
);

CREATE TABLE IF NOT EXISTS conflict_zones (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  geometry_json TEXT NOT NULL,
  valid_from TEXT,
  valid_to TEXT,
  card_json TEXT
);

CREATE TABLE IF NOT EXISTS border_snapshots (
  date TEXT PRIMARY KEY,
  source TEXT NOT NULL,
  geojson_json TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS granularity_rules (
  region_id TEXT NOT NULL,
  date_from TEXT NOT NULL,
  date_to TEXT NOT NULL,
  step_days INTEGER NOT NULL,
  reason TEXT
);

CREATE INDEX IF NOT EXISTS idx_granularity_window ON granularity_rules(date_from, date_to);
`;
