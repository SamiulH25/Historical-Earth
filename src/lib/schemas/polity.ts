import { z } from 'zod';

export const governmentTypeSchema = z.enum([
	'federal_republic',
	'republic',
	'constitutional_monarchy',
	'monarchy',
	'federation',
	'commune'
]);

export const polityTypeSchema = z.enum([
	'nation',
	'empire',
	'kingdom',
	'duchy',
	'colony',
	'territory',
	'dependency',
	'constituent_country',
	'overseas_collectivity',
	'overseas_region'
]);

export const polityPropertiesSchema = z
	.object({
		name: z.string().min(1),
		polity: z.string().min(1),
		countryCode: z.string().min(2).max(3).optional(),
		governmentType: governmentTypeSchema,
		polityType: polityTypeSchema,
		historicalEarthId: z.string().min(1),
		leaderName: z.string().min(1).optional(),
		leaderTitle: z.string().min(1).optional(),
		labelCentroidLon: z.number().min(-180).max(180).optional(),
		labelCentroidLat: z.number().min(-90).max(90).optional(),
		snapshotYear: z.number().int().optional(),
		simplified: z.boolean().optional(),
		simplifyToleranceDeg: z.number().optional(),
		source: z.string().optional()
	})
	.passthrough();
