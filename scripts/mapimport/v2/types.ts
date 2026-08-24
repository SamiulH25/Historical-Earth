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
	side: z.string().optional(),
	countryCode: z.string().min(2).max(3).optional(),
	/** Max RGB distance squared for this region (default 55²). */
	maxDistSq: z.number().positive().optional(),
	/** Max CIE Lab Delta E when pipeline colorSpace is "lab" (default 18). */
	maxLabDist: z.number().positive().optional()
});

export const paletteFileSchema = z.object({
	ignore: z.array(z.string().regex(/^#[0-9a-fA-F]{6}$/)).default([]),
	regions: z.array(paletteRegionSchema).min(1)
});

export const pipelineConfigSchema = z.object({
	/** Georef model fitted from GCPs: affine (6-dof) or projective homography (8-dof). */
	transform: z.enum(['affine', 'projective']).default('projective'),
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
	/** Legacy global simplify tolerance in degrees — superseded by pixel-space DP. */
	simplifyToleranceDeg: z.number().nonnegative().default(0.025),
	mergeAdjacent: z.boolean().default(true),
	/** Apply 3×3 majority filter to segmentation labels (off — it erases thin borders). */
	segmentCleanup: z.boolean().default(false),
	/** Douglas-Peucker tolerance in pixels before georeferencing. */
	simplifyPixelRadius: z.number().nonnegative().default(1.5),
	colorSpace: z.enum(['rgb', 'lab']).default('lab'),
	/** Seeded-region-growing radii (palette seed, region mean gate, neighbor step gate). */
	seedDist: z.number().positive().default(12),
	growDist: z.number().positive().default(26),
	flowDist: z.number().positive().default(14),
	morphOpenRadius: z.number().int().min(0).max(5).default(0),
	morphCloseRadius: z.number().int().min(0).max(5).default(0),
	gcpOutlierKm: z.number().positive().optional(),
	spikeWidthPx: z.number().nonnegative().default(0),
	keepHoles: z.boolean().default(false),
	preferMapGeometry: z.boolean().default(false)
});

export type PaletteRegion = z.infer<typeof paletteRegionSchema>;
export type PaletteFile = z.infer<typeof paletteFileSchema>;
export type PipelineConfig = z.infer<typeof pipelineConfigSchema>;
