import { describe, it, expect } from 'vitest';
import { bboxPolygon } from '@turf/turf';
import { warTheaterArtifactSchema } from '../../../src/lib/schemas/warTheater.js';
import { buildWarTheaterFromSpec } from './build-theater.js';
import type { WarSpec } from './adapters.js';

function boxPolygon(w: number, s: number, e: number, n: number) {
	return bboxPolygon([w, s, e, n]).geometry;
}

describe('buildWarTheaterFromSpec', () => {
	it('builds a valid artifact from a minimal synthetic spec', () => {
		const spec: WarSpec = {
			warId: 'war-synthetic',
			name: 'Synthetic War',
			dateRange: { from: '1800-01-01', to: '1800-12-31' },
			theater: { bbox: [-5, 45, 5, 50] },
			sides: [
				{ id: 'north', name: 'North', color: '#3366cc', opposes: ['south'] },
				{ id: 'south', name: 'South', color: '#cc6633', opposes: ['north'] }
			],
			phases: [{ id: 'only', name: 'Campaign', start: '1800-01-01', end: '1800-12-31' }],
			keyframes: [
				{
					date: '1800-01-01',
					control: {
						type: 'explicit',
						areas: [
							{ side: 'north', geometry: boxPolygon(-5, 47.5, 5, 50) },
							{ side: 'south', geometry: boxPolygon(-5, 45, 5, 47.5) }
						]
					}
				},
				{
					date: '1800-06-01',
					control: {
						type: 'explicit',
						areas: [
							{ side: 'north', geometry: boxPolygon(-5, 48, 5, 50) },
							{ side: 'south', geometry: boxPolygon(-5, 45, 5, 48) }
						]
					}
				}
			]
		};

		const artifact = buildWarTheaterFromSpec(spec);
		expect(() => warTheaterArtifactSchema.parse(artifact)).not.toThrow();
		expect(artifact.version).toBe(2);
		expect(artifact.keyframes).toHaveLength(2);
		expect(artifact.keyframes[0]!.morph).toBeDefined();
		expect(artifact.keyframes[0]!.control[0]!.rings[0]).toHaveLength(
			artifact.resampleCounts.ring + 1
		);
	});
});
