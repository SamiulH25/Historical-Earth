import { z } from 'zod';
import { isoDateSchema } from '../../src/lib/schemas/data.js';

export const mapProjectionSchema = z.enum(['equirectangular', 'webMercator']);

export const lonLatSchema = z.tuple([
	z.number().min(-180).max(180),
	z.number().min(-90).max(90)
]);

export const controlPointSchema = z.object({
	pixel: z.tuple([z.number(), z.number()]),
	lonlat: lonLatSchema
});

export const controlPointsFileSchema = z.object({
	points: z.array(controlPointSchema).min(3)
});

export const affineTransformSchema = z.object({
	type: z.literal('affine'),
	/** Row-major 2×3 matrix: lon = m[0][0]*x + m[0][1]*y + m[0][2], lat = m[1][0]*x + m[1][1]*y + m[1][2] */
	forward: z.tuple([
		z.tuple([z.number(), z.number(), z.number()]),
		z.tuple([z.number(), z.number(), z.number()])
	]),
	/** Inverse 2×3 matrix: pixel from lonlat */
	inverse: z.tuple([
		z.tuple([z.number(), z.number(), z.number()]),
		z.tuple([z.number(), z.number(), z.number()])
	])
});

export const georefResidualSchema = z.object({
	pixel: z.tuple([z.number(), z.number()]),
	expected: lonLatSchema,
	fitted: lonLatSchema,
	errorKm: z.number()
});

export const cropRegionSchema = z.object({
	x: z.number().int().min(0),
	y: z.number().int().min(0),
	width: z.number().int().positive(),
	height: z.number().int().positive()
});

export const georefRefSchema = z.object({
	image: z.string(),
	width: z.number().int().positive(),
	height: z.number().int().positive(),
	transform: affineTransformSchema,
	/** Optional row-major 3×3 homography (pixel → lon/lat); used when fitted. */
	projective: z
		.tuple([
			z.tuple([z.number(), z.number(), z.number()]),
			z.tuple([z.number(), z.number(), z.number()]),
			z.tuple([z.number(), z.number(), z.number()])
		])
		.optional(),
	projection: mapProjectionSchema.default('equirectangular'),
	contentBounds: cropRegionSchema.optional(),
	residuals: z.object({
		maxKm: z.number(),
		meanKm: z.number(),
		rmsKm: z.number(),
		points: z.array(georefResidualSchema)
	})
});

export const rgbTupleSchema = z.tuple([
	z.number().int().min(0).max(255),
	z.number().int().min(0).max(255),
	z.number().int().min(0).max(255)
]);

export const extractConfigSchema = z.object({
	targetColor: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional(),
	colorRange: z
		.object({
			rgbMin: rgbTupleSchema,
			rgbMax: rgbTupleSchema
		})
		.optional(),
	tolerance: z.number().min(0).max(255).default(40),
	minComponentPixels: z.number().int().positive().default(8),
	simplifyToleranceDeg: z.number().positive().default(0.01),
	crop: cropRegionSchema.optional()
});

export const frontMetaEntrySchema = z.object({
	id: z.string().min(1),
	sides: z.tuple([z.string().min(1), z.string().min(1)]),
	featureIndex: z.number().int().min(0).optional()
});

export const frontMetaSchema = z.object({
	fronts: z.array(frontMetaEntrySchema).min(1)
});

export const mapKeyframeFragmentSchema = z.object({
	date: isoDateSchema,
	label: z.string().optional(),
	frontOverrides: z.array(
		z.object({
			id: z.string().min(1),
			sides: z.tuple([z.string().min(1), z.string().min(1)]),
			line: z.array(lonLatSchema).min(2)
		})
	).min(1),
	borderPatch: z
		.object({
			snapshotDates: z.array(isoDateSchema).min(1),
			mode: z.enum(['align', 'supersede'])
		})
		.optional()
});

export const colorRegionSchema = z.object({
	id: z.string().min(1),
	label: z.string().optional(),
	targetColor: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional(),
	colorRange: z
		.object({
			rgbMin: rgbTupleSchema,
			rgbMax: rgbTupleSchema
		})
		.optional(),
	tolerance: z.number().min(0).max(255).optional(),
	side: z.string().optional(),
	polityIds: z.array(z.string()).optional()
});

export const boundaryExtractConfigSchema = z.object({
	regions: z.array(colorRegionSchema).min(1),
	minRegionPixels: z.number().int().positive().default(500),
	simplifyToleranceDeg: z.number().positive().default(0.03),
	mergeAdjacent: z.boolean().default(true),
	skipBackground: z.boolean().default(true),
	crop: cropRegionSchema.optional()
});

export type ControlPoint = z.infer<typeof controlPointSchema>;
export type AffineTransform = z.infer<typeof affineTransformSchema>;
export type GeorefRef = z.infer<typeof georefRefSchema>;
export type ExtractConfig = z.infer<typeof extractConfigSchema>;
export type ColorRegion = z.infer<typeof colorRegionSchema>;
export type BoundaryExtractConfig = z.infer<typeof boundaryExtractConfigSchema>;
export type MapKeyframeFragment = z.infer<typeof mapKeyframeFragmentSchema>;
