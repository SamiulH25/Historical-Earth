import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { MapEntity } from '../../src/lib/types/data.js';

/**
 * WarAtlas import — reads the vendored conflicts snapshot and produces battle
 * entities for theater wars (window + bbox). Data: CC BY-SA 4.0 (jtroll/waratlas,
 * built on historical-basemaps / Natural Earth / Wikipedia). Code: MIT.
 */

export interface WarAtlasConflict {
	id: string;
	name: string;
	startYear: number;
	endYear: number | null;
	coordinates: [number, number] | null;
	locations?: string[];
	countries?: string[];
	partOf?: string[];
	casualties?: number | null;
	wikipediaUrl?: string | null;
	importance?: number;
	description?: string | null;
}

export const WARATLAS_SOURCE_ID = 'waratlas-conflicts-v1';

const __dirname = dirname(fileURLToPath(import.meta.url));
const SNAPSHOT_PATH = join(__dirname, 'data', 'conflicts.json');

export function loadWarAtlasConflicts(): WarAtlasConflict[] {
	const raw = readFileSync(SNAPSHOT_PATH, 'utf8');
	const stripped = raw.replace(/^\/\/[^\n]*\n/gm, '');
	return JSON.parse(stripped) as WarAtlasConflict[];
}

export interface WarAtlasImportConfig {
	warId: string;
	/** Inclusive year window, e.g. 1861–1865. */
	startYear: number;
	endYear: number;
	/** [west, south, east, north] theater bounding box. */
	bbox: [number, number, number, number];
	/** Entity id of the war container — battles get card.warId pointing here. */
	warEntityId: string;
}

export interface ImportedBattle {
	entity: MapEntity;
	source: WarAtlasConflict;
}

function isInBBox(
	lon: number,
	lat: number,
	bbox: [number, number, number, number]
): boolean {
	const [west, south, east, north] = bbox;
	return lon >= west && lon <= east && lat >= south && lat <= north;
}

function conflictInWindow(conflict: WarAtlasConflict, config: WarAtlasImportConfig): boolean {
	if (conflict.startYear < config.startYear) return false;
	if (conflict.endYear === null || conflict.endYear > config.endYear) return false;
	return true;
}

function conflictIsWarContainer(conflict: WarAtlasConflict, config: WarAtlasImportConfig): boolean {
	return conflict.id === config.warId;
}

function slugify(name: string): string {
	return name
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/(^-|-$)/g, '');
}

	function yearToIso(year: number, endOfYear = false): string {
	if (year <= 0) {
		// BCE — outside the app's supported range; should not reach here for theater wars.
		return endOfYear ? `${String(-year).padStart(4, '0')}-12-31` : `${String(-year).padStart(4, '0')}-01-01`;
	}
	return endOfYear
		? `${String(year).padStart(4, '0')}-12-31`
		: `${String(year).padStart(4, '0')}-01-01`;
}

/** Map a WarAtlas conflict to a battle entity (year-window validity). */
export function conflictToBattleEntity(
	conflict: WarAtlasConflict,
	config: WarAtlasImportConfig
): MapEntity | null {
	if (!conflict.coordinates || conflict.coordinates.length !== 2) return null;
	if (!isInBBox(conflict.coordinates[0], conflict.coordinates[1], config.bbox)) return null;
	if (!conflictInWindow(conflict, config)) return null;
	if (conflictIsWarContainer(conflict, config)) return null;

	const [lon, lat] = conflict.coordinates;
	const year = conflict.startYear;
	const date = yearToIso(year);
	const endDate = yearToIso(conflict.endYear ?? year, true);
	const sides = (conflict.countries ?? []).slice(0, 2);

	return {
		id: `battle-waratlas-${slugify(conflict.id)}`,
		type: 'battle',
		name: conflict.name,
		position: { lon, lat },
		validFrom: date,
		validTo: endDate,
		card: {
			title: conflict.name,
			summary:
				(conflict.description ?? '') ||
				`${conflict.name} (${year}) — imported from WarAtlas.`,
			dateLabel: `${date} – ${endDate}`,
			...(conflict.wikipediaUrl ? { wikidataUrl: conflict.wikipediaUrl } : {}),
			warId: config.warEntityId,
			side: 'unknown',
			color: '#c8daf0'
		}
	};
}

export function importWarAtlasConflicts(
	conflicts: WarAtlasConflict[],
	config: WarAtlasImportConfig
): ImportedBattle[] {
	const imported: ImportedBattle[] = [];
	for (const conflict of conflicts) {
		const entity = conflictToBattleEntity(conflict, config);
		if (entity) imported.push({ entity, source: conflict });
	}
	return imported;
}

/** Dedupe imported battles against curated battles by normalized name token-overlap + year. */
export function dedupeBattles(
	imported: MapEntity[],
	existing: MapEntity[]
): MapEntity[] {
	const existingKeys = existing
		.filter((e) => e.type === 'battle')
		.map((e) => ({
			key: normalizeBattleKey(e.name, e.validFrom),
			tokens: battleTokens(e.name),
			year: e.validFrom ? e.validFrom.slice(0, 4) : ''
		}));

	return imported.filter((entity) => {
		const year = entity.validFrom ? entity.validFrom.slice(0, 4) : '';
		const tokens = battleTokens(entity.name);
		const matchesYear = existingKeys.some((k) => k.year === year && k.tokens.length > 0);
		if (!matchesYear) return true;

		const matchesName = existingKeys.some(
			(k) =>
				k.year === year &&
				k.tokens.length > 0 &&
				tokens.length > 0 &&
				overlapRatio(tokens, k.tokens) >= 0.6
		);
		return !matchesName;
	});
}

function normalizeBattleKey(name: string, date?: string): string {
	const normalized = name
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, '')
		.replace(/^battleof/, '');
	const year = date ? date.slice(0, 4) : '';
	return `${normalized}:${year}`;
}

const STOPWORDS = new Set(['battle', 'siege', 'of', 'the', 'first', 'second']);

function battleTokens(name: string): string[] {
	return name
		.toLowerCase()
		.replace(/[^a-z0-9 ]+/g, ' ')
		.split(/\s+/)
		.filter((word) => word.length > 0 && !STOPWORDS.has(word));
}

function overlapRatio(a: string[], b: string[]): number {
	const set = new Set(b);
	const hits = a.filter((word) => set.has(word)).length;
	return hits / Math.max(1, Math.min(a.length, b.length));
}
