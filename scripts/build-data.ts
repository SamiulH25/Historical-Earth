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
	resolveBorderSnapshotDates
} from './geo/world-borders.js';
import { BORDER_SNAPSHOT_MIN_YEAR } from './geo/border-era.js';
import { loadMergedRegionalData } from './geo/regions/merge.js';
import { buildAllGranularityRules } from '../src/lib/data/granularityGlobal.js';
import { fetchNorthAmericanCities } from './wikidata/fetch-cities.js';
import { fetchEventsFromWikipediaArticles } from './wikimedia/fetch-events.js';
import { CURATED_WARS } from './war/curated-wars.js';
import { CURATED_CIVIL_WAR_BATTLES } from './war/civil-war-battles.js';
import { CURATED_CIVIL_WAR_FRONTS } from './war/civil-war-fronts.js';
import { CURATED_WW1_BATTLES } from './war/ww1-battles.js';
import { CURATED_WW1_FRONTS } from './war/ww1-fronts.js';
import { CURATED_WW2_BATTLES } from './war/ww2-battles.js';
import { CURATED_WW2_FRONTS } from './war/ww2-fronts.js';
import { CURATED_EUROPEAN_BATTLES } from './war/european-battles.js';
import { deriveWarGranularityRules } from './war/derive-war-rules.js';
import { buildAllWarTheatersV2 } from './war/v2/build-theater.js';
import {
	assertRequiredSubYearSnapshotsPresent,
	buildBorderSnapshotGranularityRules
} from './lib/border-snapshot-granularity.js';
import {
	dedupeBattles,
	importWarAtlasConflicts,
	loadWarAtlasConflicts,
	type WarAtlasImportConfig,
	WARATLAS_SOURCE_ID
} from './waratlas/import-waratlas.js';
import {
	borderSnapshotSchema,
	dataManifestSchema,
	granularityRulesSchema,
	mapEntitiesSchema,
	relationsFileSchema
} from '../src/lib/schemas/data.js';
import { DATA_DB_FILENAME } from '../src/lib/data/schema.js';
import { writeHistoricalEarthDatabase } from './lib/write-database.js';
import { generateBorderPreviews } from './generate-border-previews.js';
import { generateBorderAtlas } from './generate-border-atlas.js';
import { generateBorderScrubSource } from './generate-border-scrub-source.js';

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

interface WarBuildEntry {
	label: string;
	warConfig: WarAtlasImportConfig;
	curatedBattles: MapEntity[];
	curatedFronts: MapEntity[];
}

const WAR_BUILD_ENTRIES: WarBuildEntry[] = [
	// Shorter / narrower wars first — each WarAtlas conflict is claimed by at most one entry.
	{
		label: 'Franco-Dutch War',
		warConfig: {
			warId: 'franco-dutch-war',
			startYear: 1672,
			endYear: 1678,
			bbox: [-5, 48, 10, 54],
			warEntityId: 'war-franco-dutch'
		},
		curatedBattles: CURATED_EUROPEAN_BATTLES.filter((b) => b.card.warId === 'war-franco-dutch'),
		curatedFronts: []
	},
	{
		label: 'Austro-Prussian War',
		warConfig: {
			warId: 'austro-prussian-war',
			startYear: 1866,
			endYear: 1866,
			bbox: [8, 48, 18, 54],
			warEntityId: 'war-austro-prussian'
		},
		curatedBattles: CURATED_EUROPEAN_BATTLES.filter((b) => b.card.warId === 'war-austro-prussian'),
		curatedFronts: []
	},
	{
		label: 'Franco-Prussian War',
		warConfig: {
			warId: 'franco-prussian-war',
			startYear: 1870,
			endYear: 1871,
			bbox: [-1, 47, 10, 51],
			warEntityId: 'war-franco-prussian'
		},
		curatedBattles: CURATED_EUROPEAN_BATTLES.filter((b) => b.card.warId === 'war-franco-prussian'),
		curatedFronts: []
	},
	{
		label: 'Crimean War',
		warConfig: {
			warId: 'crimean-war',
			startYear: 1853,
			endYear: 1856,
			bbox: [28, 44, 40, 48],
			warEntityId: 'war-crimean'
		},
		curatedBattles: CURATED_EUROPEAN_BATTLES.filter((b) => b.card.warId === 'war-crimean'),
		curatedFronts: []
	},
	{
		label: 'Balkan Wars',
		warConfig: {
			warId: 'balkan-wars',
			startYear: 1912,
			endYear: 1913,
			bbox: [19, 39, 29, 44],
			warEntityId: 'war-balkan'
		},
		curatedBattles: CURATED_EUROPEAN_BATTLES.filter((b) => b.card.warId === 'war-balkan'),
		curatedFronts: []
	},
	{
		label: 'English Civil War',
		warConfig: {
			warId: 'english-civil-war',
			startYear: 1642,
			endYear: 1651,
			bbox: [-6, 50, 2, 56],
			warEntityId: 'war-english-civil-war'
		},
		curatedBattles: CURATED_EUROPEAN_BATTLES.filter((b) => b.card.warId === 'war-english-civil-war'),
		curatedFronts: []
	},
	{
		label: 'War of the Austrian Succession',
		warConfig: {
			warId: 'war-of-austrian-succession',
			startYear: 1740,
			endYear: 1748,
			bbox: [-5, 45, 20, 55],
			warEntityId: 'war-austrian-succession'
		},
		curatedBattles: CURATED_EUROPEAN_BATTLES.filter((b) => b.card.warId === 'war-austrian-succession'),
		curatedFronts: []
	},
	{
		label: 'Greek War of Independence',
		warConfig: {
			warId: 'greek-independence-war',
			startYear: 1821,
			endYear: 1829,
			bbox: [19, 35, 28, 42],
			warEntityId: 'war-greek-independence'
		},
		curatedBattles: CURATED_EUROPEAN_BATTLES.filter((b) => b.card.warId === 'war-greek-independence'),
		curatedFronts: []
	},
	{
		label: 'Great Turkish War',
		warConfig: {
			warId: 'great-turkish-war',
			startYear: 1683,
			endYear: 1699,
			bbox: [15, 40, 30, 50],
			warEntityId: 'war-great-turkish'
		},
		curatedBattles: CURATED_EUROPEAN_BATTLES.filter((b) => b.card.warId === 'war-great-turkish'),
		curatedFronts: []
	},
	{
		label: "Seven Years' War",
		warConfig: {
			warId: 'seven-years-war',
			startYear: 1756,
			endYear: 1763,
			bbox: [-10, 45, 25, 55],
			warEntityId: 'war-seven-years'
		},
		curatedBattles: CURATED_EUROPEAN_BATTLES.filter((b) => b.card.warId === 'war-seven-years'),
		curatedFronts: []
	},
	{
		label: 'French Revolutionary Wars',
		warConfig: {
			warId: 'french-revolution-wars',
			startYear: 1792,
			endYear: 1802,
			bbox: [-10, 40, 20, 55],
			warEntityId: 'war-french-revolutionary'
		},
		curatedBattles: CURATED_EUROPEAN_BATTLES.filter((b) => b.card.warId === 'war-french-revolutionary'),
		curatedFronts: []
	},
	{
		label: 'Napoleonic Wars',
		warConfig: {
			warId: 'napoleonic-wars',
			startYear: 1803,
			endYear: 1815,
			bbox: [-10, 40, 30, 55],
			warEntityId: 'war-napoleonic'
		},
		curatedBattles: CURATED_EUROPEAN_BATTLES.filter((b) => b.card.warId === 'war-napoleonic'),
		curatedFronts: []
	},
	{
		label: 'War of the Spanish Succession',
		warConfig: {
			warId: 'war-of-spanish-succession',
			startYear: 1701,
			endYear: 1714,
			bbox: [-10, 40, 15, 52],
			warEntityId: 'war-spanish-succession'
		},
		curatedBattles: CURATED_EUROPEAN_BATTLES.filter((b) => b.card.warId === 'war-spanish-succession'),
		curatedFronts: []
	},
	{
		label: 'Great Northern War',
		warConfig: {
			warId: 'great-northern-war',
			startYear: 1700,
			endYear: 1721,
			bbox: [15, 54, 35, 66],
			warEntityId: 'war-great-northern'
		},
		curatedBattles: CURATED_EUROPEAN_BATTLES.filter((b) => b.card.warId === 'war-great-northern'),
		curatedFronts: []
	},
	{
		label: 'Wars of Italian Unification',
		warConfig: {
			warId: 'wars-of-italian-unification',
			startYear: 1848,
			endYear: 1871,
			bbox: [6, 37, 18, 47],
			warEntityId: 'war-italian-unification'
		},
		curatedBattles: CURATED_EUROPEAN_BATTLES.filter((b) => b.card.warId === 'war-italian-unification'),
		curatedFronts: []
	},
	{
		label: "Thirty Years' War",
		warConfig: {
			warId: 'thirty-years-war',
			startYear: 1618,
			endYear: 1648,
			bbox: [-5, 45, 25, 55],
			warEntityId: 'war-thirty-years-war'
		},
		curatedBattles: CURATED_EUROPEAN_BATTLES.filter((b) => b.card.warId === 'war-thirty-years-war'),
		curatedFronts: []
	},
	{
		label: 'American Civil War',
		warConfig: {
			warId: 'us-civil-war',
			startYear: 1861,
			endYear: 1865,
			bbox: [-99, 23, -73, 44],
			warEntityId: 'war-us-civil-war'
		},
		curatedBattles: CURATED_CIVIL_WAR_BATTLES,
		curatedFronts: CURATED_CIVIL_WAR_FRONTS
	},
	{
		label: 'World War I',
		warConfig: {
			warId: 'world-war-1',
			startYear: 1914,
			endYear: 1918,
			bbox: [-10, 35, 45, 65],
			warEntityId: 'war-ww1'
		},
		curatedBattles: CURATED_WW1_BATTLES,
		curatedFronts: CURATED_WW1_FRONTS
	},
	{
		label: 'World War II',
		warConfig: {
			warId: 'world-war-2',
			startYear: 1939,
			endYear: 1945,
			bbox: [-30, 25, 60, 72],
			warEntityId: 'war-ww2'
		},
		curatedBattles: CURATED_WW2_BATTLES,
		curatedFronts: CURATED_WW2_FRONTS
	}
];

function buildWarEntities(): {
	wars: MapEntity[];
	battles: MapEntity[];
	fronts: MapEntity[];
} {
	const wars = CURATED_WARS.map((e) => ({ ...e }));
	const allBattles: MapEntity[] = [];
	const allFronts: MapEntity[] = [];

	try {
		const conflicts = loadWarAtlasConflicts();
		/** Each WarAtlas conflict id joins at most one war — earliest/most-specific entry wins. */
		const claimedWarAtlasConflictIds = new Set<string>();

		for (const entry of WAR_BUILD_ENTRIES) {
			const curatedBattles = entry.curatedBattles.map((e) => ({ ...e }));
			allFronts.push(...entry.curatedFronts.map((e) => ({ ...e })));

			const imported = importWarAtlasConflicts(conflicts, entry.warConfig).filter((item) => {
				if (claimedWarAtlasConflictIds.has(item.source.id)) return false;
				claimedWarAtlasConflictIds.add(item.source.id);
				return true;
			});
			const waratlasBattles = dedupeBattles(
				imported.map((i) => i.entity),
				curatedBattles
			);
			console.log(
				`WarAtlas (${entry.label}): imported ${imported.length} in-theater conflicts, ${waratlasBattles.length} kept after dedupe.`
			);
			allBattles.push(...curatedBattles, ...waratlasBattles);
		}
	} catch (error) {
		const message = error instanceof Error ? error.message : String(error);
		console.warn(`WarAtlas import failed — continuing without curated WarAtlas battles. ${message}`);
		for (const entry of WAR_BUILD_ENTRIES) {
			allBattles.push(...entry.curatedBattles.map((e) => ({ ...e })));
			allFronts.push(...entry.curatedFronts.map((e) => ({ ...e })));
		}
	}

	return { wars, battles: allBattles, fronts: allFronts };
}

async function main(): Promise<void> {
	console.log('Building Historical Earth data bundles…');

	const skipWikidata =
		process.env.SKIP_WIKIDATA === '1' || process.env.SKIP_WIKIDATA === 'true';

	const { wars, battles, fronts } = buildWarEntities();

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

	// Append war theater data (wars, battles, fronts) — wars flow into the DB.
	entities = [...entities, ...wars, ...battles, ...fronts];

	const validatedEntities = mapEntitiesSchema.parse(entities);
	const entityCounts = countByType(validatedEntities);

	writeJson(join(DATA_DIR, 'entities.json'), validatedEntities);
	console.log(`Wrote entities.json (${validatedEntities.length} entities).`);

	console.log('Building world border snapshots (era-stratified: Cliopatria / CShapes / Natural Earth)…');
	const borderSnapshotDates = await resolveBorderSnapshotDates();
	console.log(`Border snapshot dates: ${borderSnapshotDates.length} (${borderSnapshotDates[0]} – ${borderSnapshotDates.at(-1)})`);
	const borderSnapshots = await buildAllBorderSnapshots(borderSnapshotDates);
	const borderRefs: DataManifest['files']['borders'] = [];
	for (const snapshot of borderSnapshots) {
		const validated = borderSnapshotSchema.parse(snapshot);
		const relativePath = `borders/${validated.date}.json`;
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

	const previewStats = generateBorderPreviews();
	console.log(
		`Wrote ${previewStats.count} border previews (${(previewStats.totalBytes / 1024 / 1024).toFixed(1)} MB, ${previewStats.reductionRatio.toFixed(1)}× smaller than full).`
	);

	const atlasStats = generateBorderAtlas();
	console.log(
		`Wrote ${atlasStats.chunkCount} border atlas chunks (${(atlasStats.totalBytes / 1024 / 1024).toFixed(2)} MB, ${atlasStats.reductionRatio.toFixed(1)}× smaller than full).`
	);

	const scrubStats = generateBorderScrubSource();
	console.log(
		`Wrote ${scrubStats.snapshotCount} scrub snapshot indices, ${scrubStats.featureCount} features (${(scrubStats.totalBytes / 1024 / 1024).toFixed(2)} MB filter sources).`
	);

	const regionalData = await loadMergedRegionalData();
	const warRules = deriveWarGranularityRules(wars);
	const borderSnapshotDatesFromRefs = borderRefs.map((ref) => ref.date);
	assertRequiredSubYearSnapshotsPresent(borderSnapshotDatesFromRefs);
	const borderSnapshotRules = buildBorderSnapshotGranularityRules(borderSnapshotDatesFromRefs);
	const granularity = granularityRulesSchema.parse([
		...buildAllGranularityRules(regionalData.granularityRules),
		...borderSnapshotRules,
		...warRules
	]);
	writeJson(join(DATA_DIR, 'granularity.json'), granularity);
	console.log(`Wrote granularity.json (${granularity.length} rules, ${warRules.length} from wars).`);

	const relations = buildRelationsFromEntities(validatedEntities);
	writeJson(join(DATA_DIR, 'relations.json'), relations);
	console.log(
		`Wrote relations.json (${relations.tradeRoutes.length} routes, ${relations.conflictZones.length} conflict zones).`
	);

	const generatedAt = new Date().toISOString();
	const warTheaterV2Builds = buildAllWarTheatersV2();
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
			{
				id: 'medieval-placeholders',
				name: 'Historical Earth medieval placeholders — hand-authored with open source refinement',
				url: 'https://github.com/SamiulH25/Historical-Earth/blob/main/scripts/geo/medieval-placeholders.ts',
				license: 'MIT (in-repo; derives from CC0/CC BY-SA sources, see file header)'
			},
			{
				id: 'native-land-digital',
				name: 'Native Land Digital — Indigenous territories (CC0)',
				url: 'https://native-land.ca/',
				license: 'CC0 1.0'
			},
			{
				id: 'nimuendaju-2017',
				name: 'Nimuendajú (2017) Mapa Etno-Histórico — via Barsanetti & Ferreira (2024) Zenodo 12772630',
				url: 'https://zenodo.org/records/12772630',
				license: 'Academic not-for-profit (reference only; polygon is hand-simplified)'
			},
			{
				id: WARATLAS_SOURCE_ID,
				name: 'WarAtlas — named conflicts catalog (conflicts.json)',
				url: 'https://github.com/jtroll/waratlas',
				license: 'CC BY-SA 4.0 (data); MIT (code)'
			},
		],
		files: {
			entities: 'entities.json',
			granularity: 'granularity.json',
			borders: borderRefs,
			warTheatersV2: warTheaterV2Builds.map((entry) => ({
				warId: entry.warId,
				path: entry.path,
				version: 2 as const
			}))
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
