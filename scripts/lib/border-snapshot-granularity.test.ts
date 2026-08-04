import { describe, expect, it } from 'vitest';
import {
	assertRequiredSubYearSnapshotsPresent,
	buildBorderSnapshotGranularityRules
} from './border-snapshot-granularity.js';

describe('border-snapshot-granularity', () => {
	it('creates daily world stepping windows for sub-year snapshots', () => {
		const rules = buildBorderSnapshotGranularityRules([
			'1919-06-28',
			'1920-06-04',
			'1921-01-01'
		]);
		const trianon = rules.find((r) => r.from === '1920-06-04');
		expect(trianon).toMatchObject({
			regionId: 'world',
			from: '1920-06-04',
			to: '1920-12-31',
			stepDays: 1
		});
	});

	it('flags missing required sub-year snapshots', () => {
		expect(() =>
			assertRequiredSubYearSnapshotsPresent(['1918-11-11', '1919-06-28'])
		).toThrow(/1920-06-04/);
	});
});
