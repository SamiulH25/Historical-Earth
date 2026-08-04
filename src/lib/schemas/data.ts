import { z } from 'zod';
import type {
	BorderSnapshot,
	DataManifest,
	GranularityRule,
	MapEntity,
	RichCardContent
} from '../types/data.js';
import {
	governmentTypeSchema,
	polityTypeSchema
} from './polity.js';

/** YYYY-MM-DD */
export const isoDateSchema = z
	.string()
	.regex(/^\d{4}-\d{2}-\d{2}$/, 'Expected ISO date YYYY-MM-DD');

const positionSchema = z.object({
	lon: z.number().min(-180).max(180),
	lat: z.number().min(-90).max(90)
});

const geoJsonGeometrySchema = z
	.object({
		type: z.string(),
		coordinates: z.unknown()
	})
	.passthrough();

const geoJsonFeatureSchema = z
	.object({
		type: z.literal('Feature'),
		geometry: geoJsonGeometrySchema.nullable(),
		properties: z.record(z.string(), z.unknown()).nullable().optional(),
		id: z.union([z.string(), z.number()]).optional()
	})
	.passthrough();

export const geoJsonFeatureCollectionSchema = z.object({
	type: z.literal('FeatureCollection'),
	features: z.array(geoJsonFeatureSchema)
});

const theaterBBoxSchema = z.tuple([
	z.number().min(-180).max(180),
	z.number().min(-90).max(90),
	z.number().min(-180).max(180),
	z.number().min(-90).max(90)
]);

const warBelligerentSchema = z.object({
	side: z.string().min(1),
	name: z.string().min(1),
	color: z.string().regex(/^#[0-9a-fA-F]{6}$/)
});

const warPhaseSchema = z.object({
	id: z.string().min(1),
	name: z.string().min(1),
	start: isoDateSchema,
	end: isoDateSchema,
	summary: z.string().optional()
});

const warMetadataSchema = z.object({
	theater: z.object({
		bbox: theaterBBoxSchema,
		label: z.string().optional()
	}),
	belligerents: z.array(warBelligerentSchema).min(2),
	phases: z.array(warPhaseSchema).min(1),
	stepDays: z.number().int().positive(),
	battleEntityIds: z.array(z.string()).optional(),
	frontEntityIds: z.array(z.string()).optional()
});

export const richCardContentSchema = z.object({
	title: z.string().min(1),
	summary: z.string().min(1),
	dateLabel: z.string().min(1),
	governmentType: z.union([governmentTypeSchema, z.string().min(1)]).optional(),
	polityType: z.union([polityTypeSchema, z.string().min(1)]).optional(),
	leaderName: z.string().min(1).optional(),
	leaderTitle: z.string().min(1).optional(),
	imageUrl: z.string().url().optional(),
	wikidataUrl: z.string().url().optional(),
	relatedEntityIds: z.array(z.string()).optional(),
	war: warMetadataSchema.optional(),
	warId: z.string().min(1).optional(),
	side: z.string().min(1).optional(),
	color: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional()
}) satisfies z.ZodType<RichCardContent>;

export const mapEntityTypeSchema = z.enum([
	'city',
	'conflict',
	'event',
	'leader',
	'route',
	'geography',
	'war',
	'battle',
	'front'
]);

export const mapEntitySchema = z.object({
	id: z.string().min(1),
	type: mapEntityTypeSchema,
	name: z.string().min(1),
	position: positionSchema,
	geometry: geoJsonGeometrySchema.optional(),
	validFrom: isoDateSchema.optional(),
	validTo: isoDateSchema.optional(),
	wikidataId: z.string().regex(/^Q\d+$/).optional(),
	card: richCardContentSchema
});

export const mapEntitiesSchema = z.array(mapEntitySchema);

export const borderSnapshotSchema = z.object({
	date: isoDateSchema,
	geojson: geoJsonFeatureCollectionSchema,
	source: z.string().min(1)
});

export const granularityRuleSchema = z.object({
	regionId: z.string().min(1),
	from: isoDateSchema,
	to: isoDateSchema,
	stepDays: z.number().int().positive(),
	reason: z.string().optional()
}) satisfies z.ZodType<GranularityRule>;

export const granularityRulesSchema = z.array(granularityRuleSchema);

const dataSourceRefSchema = z.object({
	id: z.string().min(1),
	name: z.string().min(1),
	url: z.string().url().optional(),
	license: z.string().optional()
});

const borderFileRefSchema = z.object({
	date: isoDateSchema,
	path: z.string().min(1)
});

const warTheaterFileRefSchema = z.object({
	warId: z.string().min(1),
	path: z.string().min(1)
});

const warTheaterV2FileRefSchema = z.object({
	warId: z.string().min(1),
	path: z.string().min(1),
	version: z.literal(2)
});

export const dataManifestSchema = z.object({
	version: z.string().min(1),
	generatedAt: z.string().datetime(),
	region: z.string().min(1),
	dateRange: z.object({
		from: isoDateSchema,
		to: isoDateSchema
	}),
	sources: z.array(dataSourceRefSchema),
	files: z.object({
		entities: z.string().min(1),
		granularity: z.string().min(1),
		borders: z.array(borderFileRefSchema),
		warTheaters: z.array(warTheaterFileRefSchema).optional(),
		warTheatersV2: z.array(warTheaterV2FileRefSchema).optional()
	}),
	entityCounts: z.record(z.string(), z.number().int().nonnegative()).optional()
}) satisfies z.ZodType<DataManifest>;

export function parseMapEntities(data: unknown): MapEntity[] {
	return mapEntitiesSchema.parse(data) as MapEntity[];
}

export function parseBorderSnapshot(data: unknown): BorderSnapshot {
	return borderSnapshotSchema.parse(data) as BorderSnapshot;
}

export function parseGranularityRules(data: unknown): GranularityRule[] {
	return granularityRulesSchema.parse(data);
}

export function parseDataManifest(data: unknown): DataManifest {
	return dataManifestSchema.parse(data);
}

export const tradeRouteSchema = z.object({
	id: z.string().min(1),
	name: z.string().min(1),
	coordinates: z.array(z.tuple([z.number(), z.number()])).min(2),
	validFrom: isoDateSchema.optional(),
	validTo: isoDateSchema.nullable().optional(),
	card: richCardContentSchema.optional()
});

export const conflictZoneSchema = z.object({
	id: z.string().min(1),
	name: z.string().min(1),
	geometry: z.union([
		z.object({ type: z.literal('Polygon'), coordinates: z.array(z.array(z.array(z.number()))) }),
		z.object({
			type: z.literal('MultiPolygon'),
			coordinates: z.array(z.array(z.array(z.array(z.number()))))
		})
	]),
	validFrom: isoDateSchema.optional(),
	validTo: isoDateSchema.nullable().optional(),
	card: richCardContentSchema.optional()
});

export const relationsFileSchema = z.object({
	tradeRoutes: z.array(tradeRouteSchema),
	conflictZones: z.array(conflictZoneSchema)
});

export function parseRelationsFile(data: unknown) {
	return relationsFileSchema.parse(data);
}
