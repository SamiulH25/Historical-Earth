import { z } from 'zod';
import { cropRegionSchema, mapProjectionSchema } from '../types.js';

export { mapProjectionSchema };

export const paletteRegionSchema = z.object({
	id: z.string().min(1),
	rgb: z.tuple([
		z.number().int().min(0).max(255),
		z.number().int().min(0).max(255),
		z.number().int().min(0).max(255)
	]),
	label: z.string().optional(),
	side: z.string().optional()
});

export const paletteFileSchema = z.object({
	ignore: z.array(z.string().regex(/^#[0-9a-fA-F]{6}$/)).default([]),
	regions: z.array(paletteRegionSchema).min(1)
});

export const pipelineConfigSchema = z.object({
	image: z.string().default('map.png'),
	crop: cropRegionSchema,
	points: z.string().default('points.json'),
	palette: z.string().default('palette.json'),
	useContentBounds: z.boolean().default(false),
	geographicBounds: z
		.object({
			west: z.number(),
			east: z.number(),
			north: z.number(),
			south: z.number()
		})
		.optional(),
	projection: mapProjectionSchema.default('webMercator'),
	maxGeorefResidualKm: z.number().positive().default(80),
	minRegionPixels: z.number().int().positive().default(1500),
	simplifyToleranceDeg: z.number().positive().default(0.025),
	mergeAdjacent: z.boolean().default(true)
});

export type PaletteRegion = z.infer<typeof paletteRegionSchema>;
export type PaletteFile = z.infer<typeof paletteFileSchema>;
export type PipelineConfig = z.infer<typeof pipelineConfigSchema>;
