import { describe, it, expect, beforeEach } from 'vitest';
import {
	DEFAULT_STEP_DAYS,
	GRANULARITY_RULES,
	getStepDays,
	stepForward,
	stepBackward,
	clampDate
} from './granularity';
import { TIME_RANGE_START } from '$lib/stores/timeStore';
import { activeRegionId } from '$lib/stores/regionStore';

describe('granularity', () => {
	beforeEach(() => {
		activeRegionId.set('world');
	});

	describe('getStepDays', () => {
		it('returns default step outside curated windows', () => {
			expect(getStepDays('2015-06-15')).toBe(DEFAULT_STEP_DAYS);
		});

		it('returns finest step among overlapping curated windows for a region', () => {
			activeRegionId.set('us-canada');
			expect(getStepDays('2001-09-15')).toBe(1);
			expect(getStepDays('2005-08-29')).toBe(1);
			expect(getStepDays('2009-03-01')).toBe(30);
			expect(getStepDays('2020-04-01')).toBe(7);
		});

		it('loads rules from bundled granularity data', () => {
			expect(GRANULARITY_RULES.length).toBeGreaterThan(0);
			expect(GRANULARITY_RULES.some((r) => r.label?.includes('September 11'))).toBe(true);
		});

		it('uses monthly steps only during the Civil War combat window', () => {
			activeRegionId.set('us-canada');
			expect(getStepDays('1861-04-12')).toBe(30);
			expect(getStepDays('1863-07-01')).toBe(30);
			expect(getStepDays('1865-04-09')).toBe(30);
			expect(getStepDays('1860-06-01')).toBe(365);
			expect(getStepDays('1865-06-01')).toBe(365);
		});
	});

	describe('stepForward / stepBackward', () => {
		it('steps by default granularity in open range', () => {
			expect(stepForward('2015-01-01')).toBe('2016-01-01');
			expect(stepBackward('2016-01-01')).toBe('2015-01-01');
		});

		it('steps by window granularity inside curated periods', () => {
			activeRegionId.set('us-canada');
			expect(stepForward('2001-09-01')).toBe('2001-09-02');
			expect(stepBackward('2001-09-02')).toBe('2001-09-01');
		});

		it('does not step beyond range end', () => {
			const end = clampDate('2099-12-31');
			expect(stepForward(end)).toBe(end);
		});

		it('does not step before range start', () => {
			const start = clampDate(TIME_RANGE_START);
			expect(stepBackward(start)).toBe(start);
		});
	});

	describe('clampDate', () => {
		it('clamps to TIME_RANGE_START and TIME_RANGE_END', () => {
			expect(clampDate('1500-01-01')).toBe('1600-01-01');
			expect(clampDate('2099-01-01')).toMatch(/^\d{4}-\d{2}-\d{2}$/);
		});

		it('returns normalized ISO date for in-range values', () => {
			expect(clampDate('2010-05-20')).toBe('2010-05-20');
		});
	});
});
