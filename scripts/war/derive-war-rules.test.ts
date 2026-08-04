import { describe, it, expect } from 'vitest';
import type { MapEntity } from '../../src/lib/types/data.js';
import { deriveWarGranularityRules } from './derive-war-rules.js';

function warEntity(overrides: Partial<MapEntity> = {}): MapEntity {
	return {
		id: 'war-us-civil-war',
		type: 'war',
		name: 'American Civil War',
		position: { lon: -86.5, lat: 35.0 },
		validFrom: '1861-04-12',
		validTo: '1865-05-26',
		card: {
			title: 'American Civil War',
			summary: '',
			dateLabel: '',
			war: {
				theater: { bbox: [-99, 23, -73, 44] },
				belligerents: [
					{ side: 'union', name: 'United States (Union)', color: '#5b8def' },
					{ side: 'confederacy', name: 'Confederate States', color: '#d45b5b' }
				],
				phases: [
					{ id: 'p1', name: 'Phase one', start: '1861-04-12', end: '1862-12-31' }
				],
				stepDays: 7
			}
		},
		...overrides
	};
}

describe('deriveWarGranularityRules', () => {
	it('derives a rule per theater war with the war cadence', () => {
		const rules = deriveWarGranularityRules([warEntity()]);
		expect(rules).toHaveLength(1);
		expect(rules[0]).toMatchObject({
			regionId: 'war:war-us-civil-war',
			from: '1861-04-12',
			to: '1865-05-26',
			stepDays: 7,
			reason: 'American Civil War'
		});
	});

	it('skips wars without theater metadata', () => {
		const noTheater = warEntity({
			card: {
				title: 'No theater',
				summary: '',
				dateLabel: ''
			}
		});
		expect(deriveWarGranularityRules([noTheater])).toHaveLength(0);
	});

	it('skips wars with no valid window', () => {
		expect(deriveWarGranularityRules([warEntity({ validFrom: undefined })])).toHaveLength(0);
	});

	it('skips wars with inverted windows', () => {
		expect(
			deriveWarGranularityRules([warEntity({ validFrom: '1865-01-01', validTo: '1861-01-01' })])
		).toHaveLength(0);
	});
});
