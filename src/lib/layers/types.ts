/** Layer-local types aligned with docs/IMPLEMENTATION.md — Phase 2 may formalize these later. */

import type { WarMetadata } from '$lib/war/types';

export type ISODate = string;

export interface RichCardContent {
	title: string;
	summary: string;
	dateLabel: string;
	governmentType?: string;
	polityType?: string;
	leaderName?: string;
	leaderTitle?: string;
	imageUrl?: string;
	wikidataUrl?: string;
	war?: WarMetadata;
	warId?: string;
	side?: string;
	color?: string;
	relatedEntityIds?: string[];
}

export interface MapEntity {
	id: string;
	type: 'city' | 'conflict' | 'event' | 'leader' | 'route' | 'geography' | 'war' | 'battle' | 'front';
	name: string;
	position: { lon: number; lat: number };
	geometry?: GeoJSON.Geometry;
	validFrom?: ISODate;
	validTo?: ISODate | null;
	wikidataId?: string;
	card: RichCardContent;
}

export interface EntitiesFile {
	entities: MapEntity[];
}

export interface BorderSnapshotMeta {
	date: ISODate;
	file: string;
	label?: string;
}

export interface BordersManifest {
	snapshots: BorderSnapshotMeta[];
}

export interface TradeRoute {
	id: string;
	name: string;
	coordinates: [number, number][];
	validFrom?: ISODate;
	validTo?: ISODate | null;
	card?: RichCardContent;
}

export interface ConflictZone {
	id: string;
	name: string;
	geometry: GeoJSON.Polygon | GeoJSON.MultiPolygon;
	validFrom?: ISODate;
	validTo?: ISODate | null;
	card?: RichCardContent;
}

export interface RelationsFile {
	tradeRoutes: TradeRoute[];
	conflictZones: ConflictZone[];
}

export const PICK_ID_PROPERTY = 'historicalEarthId';

export interface LayerHandle {
	destroy(): void;
}
