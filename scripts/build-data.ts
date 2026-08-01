#!/usr/bin/env node
import { mkdirSync, readdirSync, unlinkSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { LineString, Polygon } from 'geojson';
import type { DataManifest, MapEntity } from '../src/lib/types/data.js';
import { CURATED_ENTITIES, GRANULARITY_RULES } from './curated/sample-entities.js';
import { AMERICAS_HISTORICAL_EVENTS } from './curated/americas-historical-events.js';
import {
	buildAllBorderSnapshots,
	resolveBorderSnapshotYears
} from './geo/world-borders.js';
import { BORDER_SNAPSHOT_MIN_YEAR } from './geo/border-era.js';
import { loadMergedRegionalData } from './geo/regions/merge.js';
import { buildAllGranularityRules } from '../src/lib/data/granularityGlobal.js';
import { fetchNorthAmericanCities } from './wikidata/fetch-cities.js';
import { fetchEventsFromWikipediaArticles } from './wikimedia/fetch-events.js';
import {
	borderSnapshotSchema,
	dataManifestSchema,
	granularityRulesSchema,
	mapEntitiesSchema,
	relationsFileSchema
} from '../src/lib/schemas/data.js';
import { DATA_DB_FILENAME } from '../src/lib/data/schema.js';
import { writeHistoricalEarthDatabase } from './lib/write-database.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, '..');
const DATA_DIR = join(ROOT, 'static', 'data');

function writeJson(path: string, data: unknown): void {
	mkdirSync(dirname(path), { recursive: true });
	writeFileSync(path, `${JSON.stringify(data, null, 2)}\n`, 'utf8');
}

function isWorldPosition(lon: number, lat: number): boolean {
	return lon >= -180 && lon <= 180 && lat >= -60 && lat <= 85;
}

async function enrichFromWikidata(entities: MapEntity[]): Promise<{
	entities: MapEntity[];
	enriched: number;
	attempted: boolean;
	error?: string;
}> {
	const cities = entities.map((entity) => ({ ...entity }));

	try {
		const qIds = cities.map((e) => e.wikidataId).filter((id): id is string => Boolean(id));
		const rows = await fetchNorthAmericanCities(qIds);
		let enriched = 0;

		for (const row of rows) {
			const matches = cities.filter(
				(entity) => entity.wikidataId === row.wikidataId && entity.type === 'city'
			);
			for (const entity of matches) {
				if (!isWorldPosition(row.lon, row.lat)) {
					console.warn(
						`Wikidata coords for ${entity.name} (${row.lon}, ${row.lat}) outside world bounds — keeping curated position.`
					);
					continue;
				}
				entity.position = { lon: row.lon, lat: row.lat };
				enriched += 1;
			}
		}

		console.log(`Wikidata: enriched coordinates for ${enriched} curated cities.`);
		return { entities: cities, enriched, attempted: true };
	} catch (error) {
		const message = error instanceof Error ? error.message : String(error);
		console.warn(`Wikidata fetch failed — using curated coordinates. ${message}`);
		return { entities: cities, enriched: 0, attempted: true, error: message };
	}
}

async function mergeWikipediaEvents(entities: MapEntity[]): Promise<{
	entities: MapEntity[];
	added: number;
	error?: string;
}> {
	const existingQids = new Set(
		entities.map((entity) => entity.wikidataId).filter((id): id is string => Boolean(id))
	);
	const existingIds = new Set(entities.map((entity) => entity.id));

	try {
		console.log('Importing events from Wikipedia article list → Wikidata…');
		const result = await fetchEventsFromWikipediaArticles();
		const toAdd = result.events.filter((event) => {
			if (existingIds.has(event.id)) return false;
			if (event.wikidataId && existingQids.has(event.wikidataId)) return false;
			existingIds.add(event.id);
			if (event.wikidataId) existingQids.add(event.wikidataId);
			return true;
		});

		if (result.skippedNoQId.length > 0) {
			console.warn(
				`Wikipedia: ${result.skippedNoQId.length} titles had no Wikidata id (e.g. ${result.skippedNoQId.slice(0, 3).join(', ')})`
			);
		}
		if (result.skippedNoCoords.length > 0) {
			console.warn(
				`Wikidata: ${result.skippedNoCoords.length} entities lacked NA coordinates (e.g. ${result.skippedNoCoords.slice(0, 3).join(', ')})`
			);
		}

		console.log(
			`Wikipedia events: resolved ${result.resolved} Q-ids, imported ${toAdd.length} new events (${result.imported} with coords).`
		);

		return { entities: [...entities, ...toAdd], added: toAdd.length };
	} catch (error) {
		const message = error instanceof Error ? error.message : String(error);
		console.warn(`Wikipedia event import failed — continuing with curated only. ${message}`);
		return { entities, added: 0, error: message };
	}
}

function countByType(entities: MapEntity[]): Record<string, number> {
	return entities.reduce<Record<string, number>>((acc, entity) => {
		acc[entity.type] = (acc[entity.type] ?? 0) + 1;
		return acc;
	}, {});
}

function buildRelationsFromEntities(entities: MapEntity[]) {
	const tradeRoutes = entities
		.filter((e) => e.type === 'route' && e.geometry?.type === 'LineString')
		.map((e) => ({
			id: e.id,
			name: e.name,
			coordinates: (e.geometry as LineString).coordinates as [number, number][],
			validFrom: e.validFrom,
			validTo: e.validTo ?? null,
			card: e.card
		}));

	const conflictZones = entities
		.filter((e) => e.type === 'conflict' && e.geometry?.type === 'Polygon')
		.map((e) => ({
			id: e.id,
			name: e.name,
			geometry: e.geometry as Polygon,
			validFrom: e.validFrom,
			validTo: e.validTo ?? null,
			card: e.card
		}));

	return relationsFileSchema.parse({ tradeRoutes, conflictZones });
}

async function main(): Promise<void> {
	console.log('Building Historical Earth data bundles…');

	const skipWikidata =
		process.env.SKIP_WIKIDATA === '1' || process.env.SKIP_WIKIDATA === 'true';

	let entities: MapEntity[];
	let enriched = 0;
	let attempted = false;
	let wikidataError: string | undefined;
	let wikipediaEventsAdded = 0;

	if (skipWikidata) {
		console.log('Skipping Wikidata (SKIP_WIKIDATA set) — using curated coordinates.');
		entities = [...CURATED_ENTITIES, ...AMERICAS_HISTORICAL_EVENTS].map((e) => ({ ...e }));
	} else {
		console.log('Fetching Wikidata coordinates for curated entities (POST batch, 30s timeout)…');
		const baseEntities = [...CURATED_ENTITIES, ...AMERICAS_HISTORICAL_EVENTS];
		const result = await enrichFromWikidata(baseEntities);
		entities = result.entities;
		enriched = result.enriched;
		attempted = result.attempted;
		wikidataError = result.error;

		const eventMerge = await mergeWikipediaEvents(entities);
		entities = eventMerge.entities;
		wikipediaEventsAdded = eventMerge.added;
	}

	const validatedEntities = mapEntitiesSchema.parse(entities);
	const entityCounts = countByType(validatedEntities);

	writeJson(join(DATA_DIR, 'entities.json'), validatedEntities);
	console.log(`Wrote entities.json (${validatedEntities.length} entities).`);

	console.log('Building world border snapshots (era-stratified: Cliopatria / CShapes / Natural Earth)…');
	const borderSnapshotYears = await resolveBorderSnapshotYears();
	console.log(`Border snapshot years: ${borderSnapshotYears.length} (${borderSnapshotYears[0]}–${borderSnapshotYears.at(-1)})`);
	const borderSnapshots = await buildAllBorderSnapshots(borderSnapshotYears);
	const borderRefs: DataManifest['files']['borders'] = [];
	for (const snapshot of borderSnapshots) {
		const validated = borderSnapshotSchema.parse(snapshot);
		const year = validated.date.slice(0, 4);
		const relativePath = `borders/${year}.json`;
		writeJson(join(DATA_DIR, relativePath), validated);
		borderRefs.push({ date: validated.date, path: relativePath });
	}
	console.log(`Wrote ${borderRefs.length} border snapshots.`);

	const bordersDir = join(DATA_DIR, 'borders');
	const activeBorderFiles = new Set(borderRefs.map((ref) => ref.path.split('/').pop()));
	for (const file of readdirSync(bordersDir)) {
		if (!file.endsWith('.json') || activeBorderFiles.has(file)) continue;
		unlinkSync(join(bordersDir, file));
		console.log(`Removed stale border snapshot: ${file}`);
	}

	const regionalData = await loadMergedRegionalData();
	const granularity = granularityRulesSchema.parse(
		buildAllGranularityRules(regionalData.granularityRules)
	);
	writeJson(join(DATA_DIR, 'granularity.json'), granularity);
	console.log(`Wrote granularity.json (${granularity.length} rules).`);

	const relations = buildRelationsFromEntities(validatedEntities);
	writeJson(join(DATA_DIR, 'relations.json'), relations);
	console.log(
		`Wrote relations.json (${relations.tradeRoutes.length} routes, ${relations.conflictZones.length} conflict zones).`
	);

	const generatedAt = new Date().toISOString();
	const manifest = dataManifestSchema.parse({
		version: '1.0.0',
		generatedAt,
		region: 'world',
		dateRange: {
			from: `${BORDER_SNAPSHOT_MIN_YEAR}-01-01`,
			to: new Date().toISOString().slice(0, 10)
		},
		sources: [
			{
				id: 'wikidata',
				name: 'Wikidata',
				url: 'https://www.wikidata.org/',
				license: 'CC0 1.0'
			},
			{
				id: 'wikipedia-en',
				name: 'English Wikipedia (article title resolution)',
				url: 'https://en.wikipedia.org/',
				license: 'CC BY-SA 4.0'
			},
			{
				id: 'curated-v1',
				name: 'Historical Earth curated sample v1',
				license: 'Project sample data'
			},
			{
				id: 'natural-earth-50m',
				name: 'Natural Earth — 50m Admin 0 Countries',
				url: 'https://www.naturalearthdata.com/',
				license: 'Public domain'
			},
			{
				id: 'cshapes-2.1',
				name: 'CShapes 2.1 — global state borders 1886–2019',
				url: 'https://icr.ethz.ch/data/cshapes/beta.html',
				license: 'CC BY-NC-SA 4.0'
			},
			{
				id: 'cliopatria-v0.2.0',
				name: 'Cliopatria — Seshat global polity boundaries',
				url: 'https://github.com/Seshat-Global-History-Databank/cliopatria',
				license: 'CC BY-SA 4.0'
			},
			{
				id: 'historical-basemaps',
				name: 'historical-basemaps — georeferenced world cultural boundaries (legacy supplement)',
				url: 'https://github.com/aourednik/historical-basemaps',
				license: 'CC BY 4.0'
			},
		],
		files: {
			entities: 'entities.json',
			granularity: 'granularity.json',
			borders: borderRefs
		},
		entityCounts
	} satisfies DataManifest);

	if (attempted) {
		console.log(
			`Wikidata status: ${enriched} cities enriched, ${wikipediaEventsAdded} Wikipedia events added${wikidataError ? ` (city fallback: ${wikidataError})` : ''}.`
		);
	}

	writeJson(join(DATA_DIR, 'manifest.json'), manifest);
	console.log('Wrote manifest.json.');

	const dbPath = join(DATA_DIR, DATA_DB_FILENAME);
	writeHistoricalEarthDatabase(dbPath, {
		manifest,
		entities: validatedEntities,
		granularity,
		relations,
		borderSnapshots: borderSnapshots.map((s) => borderSnapshotSchema.parse(s))
	});
	console.log(`Wrote ${DATA_DB_FILENAME}.`);

	console.log('Entity counts by type:', entityCounts);
	console.log('Done.');
}

main().catch((error) => {
	console.error(error);
	process.exit(1);
});
