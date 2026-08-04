import type { FeatureCollection, Geometry } from 'geojson';
import type { GovernmentType, PolityType } from '$lib/polity/governmentTypes';
import type { WarMetadata } from '$lib/war/types';

/** ISO 8601 calendar date, e.g. "2010-06-15" */
export type ISODate = string;

/** Properties attached to border GeoJSON features for nation overlays. */
export interface PolityProperties {
	name: string;
	polity: string;
	countryCode?: string;
	governmentType: GovernmentType;
	polityType: PolityType;
	historicalEarthId: string;
	leaderName?: string;
	leaderTitle?: string;
	labelCentroidLon?: number;
	labelCentroidLat?: number;
	flagId?: string;
	snapshotYear?: number;
	simplified?: boolean;
	simplifyToleranceDeg?: number;
	source?: string;
}

export interface BorderSnapshot {
	/** Valid-from date for this border topology snapshot */
	date: ISODate;
	geojson: FeatureCollection;
	/** Wikidata Q-id, dataset id, or provenance label */
	source: string;
}

export type MapEntityType =
	| 'city'
	| 'conflict'
	| 'event'
	| 'leader'
	| 'route'
	| 'geography';

export interface MapEntity {
	id: string;
	type: MapEntityType;
	name: string;
	position: { lon: number; lat: number };
	geometry?: Geometry;
	validFrom?: ISODate;
	validTo?: ISODate;
	wikidataId?: string;
	card: RichCardContent;
}

export interface RichCardContent {
	title: string;
	/** 2–4 sentences for v1 */
	summary: string;
	dateLabel: string;
	governmentType?: GovernmentType | string;
	polityType?: PolityType | string;
	leaderName?: string;
	leaderTitle?: string;
	imageUrl?: string;
	wikidataUrl?: string;
	relatedEntityIds?: string[];
	war?: WarMetadata;
	warId?: string;
	side?: string;
	color?: string;
}

export interface GranularityRule {
	regionId: string;
	from: ISODate;
	to: ISODate;
	/** Adaptive timeline step size in days */
	stepDays: number;
	reason?: string;
}

export interface DataManifest {
	version: string;
	generatedAt: string;
	region: string;
	dateRange: { from: ISODate; to: ISODate };
	sources: DataSourceRef[];
	files: {
		entities: string;
		granularity: string;
		borders: BorderFileRef[];
		warTheaters?: WarTheaterFileRef[];
		warTheatersV2?: WarTheaterV2FileRef[];
	};
	entityCounts?: Record<string, number>;
}

export interface DataSourceRef {
	id: string;
	name: string;
	url?: string;
	license?: string;
}

export interface BorderFileRef {
	date: ISODate;
	path: string;
}

export interface WarTheaterFileRef {
	warId: string;
	path: string;
}

export interface WarTheaterV2FileRef {
	warId: string;
	path: string;
	version: 2;
}
