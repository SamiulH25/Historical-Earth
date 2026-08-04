import { z } from 'zod';
import type { WarTheaterArtifact } from '$lib/war/model';
import { WAR_THEATER_ARTIFACT_VERSION } from '$lib/war/model';
import { isoDateSchema } from './data.js';

const theaterBBoxSchema = z.tuple([
	z.number().min(-180).max(180),
	z.number().min(-90).max(90),
	z.number().min(-180).max(180),
	z.number().min(-90).max(90)
]);

const lonLatSchema = z.tuple([z.number().min(-180).max(180), z.number().min(-90).max(90)]);

function ringIsClosed(ring: [number, number][]): boolean {
	if (ring.length < 4) return false;
	const [lon0, lat0] = ring[0]!;
	const [lonN, latN] = ring[ring.length - 1]!;
	return Math.abs(lon0 - lonN) < 1e-4 && Math.abs(lat0 - latN) < 1e-4;
}

const closedRingSchema = z
	.array(lonLatSchema)
	.min(4)
	.refine(ringIsClosed, 'Polygon ring must be closed (first vertex equals last)');

const warSideSchema = z.object({
	id: z.string().min(1),
	name: z.string().min(1),
	color: z.string().regex(/^#[0-9a-fA-F]{6}$/),
	opposes: z.array(z.string().min(1))
});

const warPhaseSchema = z.object({
	id: z.string().min(1),
	name: z.string().min(1),
	start: isoDateSchema,
	end: isoDateSchema,
	summary: z.string().optional()
});

const warResampleCountsSchema = z.object({
	front: z.number().int().positive(),
	ring: z.number().int().positive()
});

const warControlAreaSchema = z.object({
	id: z.string().min(1),
	side: z.string().min(1),
	rings: z.array(closedRingSchema).min(1),
	holes: z.array(closedRingSchema).optional()
});

const warFrontSchema = z.object({
	id: z.string().min(1),
	sides: z.tuple([z.string().min(1), z.string().min(1)]),
	samples: z.array(lonLatSchema).min(2)
});

const warMorphMapsSchema = z.object({
	control: z.record(z.string(), z.string()),
	fronts: z.record(z.string(), z.string())
});

const warBorderPatchRefSchema = z.object({
	snapshotDates: z.array(isoDateSchema).min(1),
	mode: z.enum(['align', 'supersede'])
});

const warKeyframeSchema = z.object({
	date: isoDateSchema,
	label: z.string().optional(),
	control: z.array(warControlAreaSchema),
	fronts: z.array(warFrontSchema),
	frontOverrides: z.array(warFrontSchema).optional(),
	borderPatch: warBorderPatchRefSchema.optional(),
	morph: warMorphMapsSchema.optional()
});

export const warTheaterArtifactSchema = z
	.object({
		version: z.literal(WAR_THEATER_ARTIFACT_VERSION),
		warId: z.string().min(1),
		name: z.string().min(1),
		dateRange: z.object({
			from: isoDateSchema,
			to: isoDateSchema
		}),
		theater: z.object({
			bbox: theaterBBoxSchema,
			label: z.string().optional()
		}),
		sides: z.array(warSideSchema).min(2),
		phases: z.array(warPhaseSchema).min(1),
		stepDays: z.number().int().positive().optional(),
		battleEntityIds: z.array(z.string().min(1)).optional(),
		resampleCounts: warResampleCountsSchema,
		keyframes: z.array(warKeyframeSchema).min(1)
	})
	.superRefine((artifact, ctx) => {
		const sideIds = new Set(artifact.sides.map((side) => side.id));

		for (const side of artifact.sides) {
			for (const opposed of side.opposes) {
				if (!sideIds.has(opposed)) {
					ctx.addIssue({
						code: z.ZodIssueCode.custom,
						message: `Side ${side.id} opposes unknown side ${opposed}`,
						path: ['sides']
					});
				}
			}
		}

		for (const phase of artifact.phases) {
			if (phase.start > phase.end) {
				ctx.addIssue({
					code: z.ZodIssueCode.custom,
					message: `Phase ${phase.id} start must be <= end`,
					path: ['phases']
				});
			}
			if (phase.start < artifact.dateRange.from || phase.end > artifact.dateRange.to) {
				ctx.addIssue({
					code: z.ZodIssueCode.custom,
					message: `Phase ${phase.id} outside war date range`,
					path: ['phases']
				});
			}
		}

		let prevDate = '';
		for (let i = 0; i < artifact.keyframes.length; i++) {
			const keyframe = artifact.keyframes[i]!;
			if (keyframe.date <= prevDate) {
				ctx.addIssue({
					code: z.ZodIssueCode.custom,
					message: `Keyframe dates must be strictly ascending at ${keyframe.date}`,
					path: ['keyframes', i, 'date']
				});
			}
			prevDate = keyframe.date;

			if (keyframe.date < artifact.dateRange.from || keyframe.date > artifact.dateRange.to) {
				ctx.addIssue({
					code: z.ZodIssueCode.custom,
					message: `Keyframe ${keyframe.date} outside war date range`,
					path: ['keyframes', i, 'date']
				});
			}

			for (const area of keyframe.control) {
				if (!sideIds.has(area.side)) {
					ctx.addIssue({
						code: z.ZodIssueCode.custom,
						message: `Control area ${area.id} references unknown side ${area.side}`,
						path: ['keyframes', i, 'control']
					});
				}
			}

			for (const front of [...keyframe.fronts, ...(keyframe.frontOverrides ?? [])]) {
				if (!sideIds.has(front.sides[0]) || !sideIds.has(front.sides[1])) {
					ctx.addIssue({
						code: z.ZodIssueCode.custom,
						message: `Front ${front.id} references unknown sides`,
						path: ['keyframes', i, 'fronts']
					});
				}
				if (front.samples.length !== artifact.resampleCounts.front) {
					ctx.addIssue({
						code: z.ZodIssueCode.custom,
						message: `Front ${front.id} has ${front.samples.length} samples, expected ${artifact.resampleCounts.front}`,
						path: ['keyframes', i, 'fronts']
					});
				}
			}

			for (const area of keyframe.control) {
				for (const ring of area.rings) {
					if (ring.length !== artifact.resampleCounts.ring + 1) {
						ctx.addIssue({
							code: z.ZodIssueCode.custom,
							message: `Control ${area.id} ring has ${ring.length} vertices, expected ${artifact.resampleCounts.ring + 1}`,
							path: ['keyframes', i, 'control']
						});
					}
				}
			}

			if (i < artifact.keyframes.length - 1 && !keyframe.morph) {
				ctx.addIssue({
					code: z.ZodIssueCode.custom,
					message: `Missing morph map before ${artifact.keyframes[i + 1]!.date}`,
					path: ['keyframes', i, 'morph']
				});
			}

			if (keyframe.morph && i < artifact.keyframes.length - 1) {
				const next = artifact.keyframes[i + 1]!;
				const controlIds = new Set(keyframe.control.map((c) => c.id));
				const nextControlIds = new Set(next.control.map((c) => c.id));
				const frontIds = new Set(keyframe.fronts.map((f) => f.id));
				const nextFrontIds = new Set(next.fronts.map((f) => f.id));

				for (const [fromId, toId] of Object.entries(keyframe.morph.control)) {
					if (!controlIds.has(fromId)) {
						ctx.addIssue({
							code: z.ZodIssueCode.custom,
							message: `Morph control source missing: ${fromId}`,
							path: ['keyframes', i, 'morph', 'control']
						});
					}
					if (!nextControlIds.has(toId)) {
						ctx.addIssue({
							code: z.ZodIssueCode.custom,
							message: `Morph control target missing: ${toId}`,
							path: ['keyframes', i, 'morph', 'control']
						});
					}
				}
				for (const [fromId, toId] of Object.entries(keyframe.morph.fronts)) {
					if (!frontIds.has(fromId)) {
						ctx.addIssue({
							code: z.ZodIssueCode.custom,
							message: `Morph front source missing: ${fromId}`,
							path: ['keyframes', i, 'morph', 'fronts']
						});
					}
					if (!nextFrontIds.has(toId)) {
						ctx.addIssue({
							code: z.ZodIssueCode.custom,
							message: `Morph front target missing: ${toId}`,
							path: ['keyframes', i, 'morph', 'fronts']
						});
					}
				}
			}
		}
	}) satisfies z.ZodType<WarTheaterArtifact>;

export function parseWarTheaterArtifact(data: unknown): WarTheaterArtifact {
	return warTheaterArtifactSchema.parse(data);
}
