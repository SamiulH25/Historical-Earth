import { describe, it, expect } from 'vitest';
import { warTheaterArtifactSchema } from '../../../src/lib/schemas/warTheater.js';
import { WAR_THEATER_ARTIFACT_VERSION } from '../../../src/lib/war/model.js';

const minimalValid = {
	version: WAR_THEATER_ARTIFACT_VERSION,
	warId: 'war-test',
	name: 'Test War',
	dateRange: { from: '1900-01-01', to: '1900-12-31' },
	theater: { bbox: [-10, 40, 10, 50] as const },
	sides: [
		{ id: 'a', name: 'A', color: '#111111', opposes: ['b'] },
		{ id: 'b', name: 'B', color: '#222222', opposes: ['a'] }
	],
	phases: [{ id: 'p1', name: 'Phase', start: '1900-01-01', end: '1900-12-31' }],
	resampleCounts: { front: 4, ring: 4 },
	keyframes: [
		{
			date: '1900-01-01',
			control: [
				{
					id: 'a-0',
					side: 'a',
					rings: [
						[
							[0, 45],
							[1, 45],
							[2, 45],
							[3, 45],
							[0, 45]
						]
					]
				}
			],
			fronts: [
				{
					id: 'a|b-west',
					sides: ['a', 'b'] as [string, string],
					samples: [
						[0, 45],
						[2, 45],
						[4, 45],
						[5, 45]
					]
				}
			],
			morph: { control: { 'a-0': 'a-0' }, fronts: { 'a|b-west': 'a|b-west' } }
		},
		{
			date: '1900-06-01',
			control: [
				{
					id: 'a-0',
					side: 'a',
					rings: [
						[
							[0, 45],
							[1, 45],
							[2, 45],
							[3, 45],
							[0, 45]
						]
					]
				}
			],
			fronts: [
				{
					id: 'a|b-west',
					sides: ['a', 'b'] as [string, string],
					samples: [
						[0, 45],
						[2, 45],
						[4, 45],
						[5, 45]
					]
				}
			]
		}
	]
};

describe('warTheaterArtifactSchema', () => {
	it('accepts a minimal valid artifact', () => {
		const parsed = warTheaterArtifactSchema.parse(minimalValid);
		expect(parsed.version).toBe(2);
		expect(parsed.keyframes).toHaveLength(2);
	});

	it('rejects non-ascending keyframe dates', () => {
		const bad = structuredClone(minimalValid);
		bad.keyframes[1]!.date = '1899-01-01';
		expect(() => warTheaterArtifactSchema.parse(bad)).toThrow(/strictly ascending/);
	});

	it('rejects unclosed polygon rings', () => {
		const bad = structuredClone(minimalValid);
		bad.keyframes[0]!.control[0]!.rings[0] = [
			[0, 45],
			[5, 45],
			[5, 48],
			[0, 48]
		];
		expect(() => warTheaterArtifactSchema.parse(bad)).toThrow(/closed/);
	});

	it('rejects unknown control side ids', () => {
		const bad = structuredClone(minimalValid);
		bad.keyframes[0]!.control[0]!.side = 'unknown';
		expect(() => warTheaterArtifactSchema.parse(bad)).toThrow(/unknown side/);
	});

	it('rejects missing morph map on non-terminal keyframe', () => {
		const bad = structuredClone(minimalValid);
		delete bad.keyframes[0]!.morph;
		expect(() => warTheaterArtifactSchema.parse(bad)).toThrow(/Missing morph map/);
	});
});
