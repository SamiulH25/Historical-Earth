import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import {
	DEFAULT_STEP_DAYS,
	GRANULARITY_RULES,
	getStepDays,
	replaceGranularityRules,
	setWarStepOverride,
	stepForward,
	stepBackward,
	clampDate,
	type GranularityRule
} from './granularity';
import { TIME_RANGE_START } from '$lib/stores/timeStore';
import { activeRegionId } from '$lib/stores/regionStore';
import type { GranularityRule as DataGranularityRule } from '$lib/types/data';

function loadWarRulesFromData(): DataGranularityRule[] {
	const path = join(process.cwd(), 'static/data/granularity.json');
	const rules = JSON.parse(readFileSync(path, 'utf-8')) as DataGranularityRule[];
	return rules.filter((rule) => rule.regionId.startsWith('war:'));
}

function withWarRules(): void {
	const baseRules: DataGranularityRule[] = GRANULARITY_RULES.map((rule) => ({
		regionId: rule.regionId,
		from: rule.start,
		to: rule.end,
		stepDays: rule.stepDays,
		reason: rule.label
	}));
	replaceGranularityRules([...baseRules, ...loadWarRulesFromData()]);
}

describe('granularity', () => {
	let savedRules: GranularityRule[];

	beforeEach(() => {
		savedRules = GRANULARITY_RULES.map((rule) => ({ ...rule }));
		activeRegionId.set('world');
		setWarStepOverride(null);
	});

	afterEach(() => {
		replaceGranularityRules(
			savedRules.map((rule) => ({
				regionId: rule.regionId,
				from: rule.start,
				to: rule.end,
				stepDays: rule.stepDays,
				reason: rule.label
			}))
		);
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

		it('applies the active-war weekly override inside the war window', () => {
			activeRegionId.set('us-canada');
			setWarStepOverride(7);
			expect(getStepDays('1863-07-01')).toBe(7);
			expect(getStepDays('1865-06-01')).toBe(7);
			expect(stepForward('1863-07-01')).toBe('1863-07-08');
		});

		it('clears the override when the war is no longer active', () => {
			activeRegionId.set('us-canada');
			setWarStepOverride(7);
			expect(getStepDays('1863-07-01')).toBe(7);
			setWarStepOverride(null);
			expect(getStepDays('1863-07-01')).toBe(30);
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

	describe('global war-aware stepping', () => {
		beforeEach(() => {
			withWarRules();
		});

		it('reaches the Austro-Prussian War via boundary clamping and uses 7-day steps inside', () => {
			expect(stepForward('1866-06-01')).toBe('1866-06-14');
			expect(getStepDays('1866-07-01')).toBe(7);
			expect(stepForward('1866-07-01')).toBe('1866-07-08');
		});

		it('clamps yearly steps onto short war boundaries', () => {
			replaceGranularityRules([
				{
					regionId: 'world',
					from: '1600-01-01',
					to: '2026-12-31',
					stepDays: 365,
					reason: 'Yearly stepping'
				},
				{
					regionId: 'war:war-austro-prussian',
					from: '1866-06-14',
					to: '1866-08-23',
					stepDays: 7,
					reason: 'Austro-Prussian War'
				}
			]);
			expect(stepForward('1866-01-01')).toBe('1866-06-14');
			expect(stepBackward('1867-01-01')).toBe('1866-08-23');
		});

		it('steps backward onto a short war end from yearly steps', () => {
			replaceGranularityRules([
				{
					regionId: 'world',
					from: '1600-01-01',
					to: '2026-12-31',
					stepDays: 365,
					reason: 'Yearly stepping'
				},
				{
					regionId: 'war:war-austro-prussian',
					from: '1866-06-14',
					to: '1866-08-23',
					stepDays: 7,
					reason: 'Austro-Prussian War'
				}
			]);
			expect(stepBackward('1867-01-01')).toBe('1866-08-23');
		});

		it('clamps backward when a step would cross a short war end', () => {
			replaceGranularityRules([
				{
					regionId: 'world',
					from: '1600-01-01',
					to: '2026-12-31',
					stepDays: 30,
					reason: 'Monthly stepping'
				},
				{
					regionId: 'war:war-austro-prussian',
					from: '1866-06-14',
					to: '1866-08-23',
					stepDays: 7,
					reason: 'Austro-Prussian War'
				}
			]);
			expect(stepBackward('1866-09-15')).toBe('1866-08-23');
		});

		it('uses the finest step when overlapping wars overlap (1642–1648)', () => {
			expect(getStepDays('1645-06-01')).toBe(14);
			expect(stepForward('1645-06-01')).toBe('1645-06-15');
		});

		it('leaves dates outside war windows on the global timeline unchanged', () => {
			expect(getStepDays('1785-01-01')).toBe(DEFAULT_STEP_DAYS);
			expect(stepForward('1785-01-01')).toBe('1786-01-01');
			expect(stepBackward('1786-01-01')).toBe('1785-01-01');
		});

		it('clamps forward across a short war even with finer regional stepping', () => {
			expect(stepForward('1866-06-01')).toBe('1866-06-14');
		});

		it('does not apply war boundary clamping while war mode override is active', () => {
			setWarStepOverride(7);
			replaceGranularityRules([
				{
					regionId: 'world',
					from: '1600-01-01',
					to: '2026-12-31',
					stepDays: 365,
					reason: 'Yearly stepping'
				},
				{
					regionId: 'war:war-austro-prussian',
					from: '1866-06-14',
					to: '1866-08-23',
					stepDays: 7,
					reason: 'Austro-Prussian War'
				}
			]);
			expect(stepForward('1866-01-01')).toBe('1866-01-08');
		});
	});

	describe('clampDate', () => {
		it('clamps to TIME_RANGE_START and TIME_RANGE_END', () => {
			expect(clampDate('0999-01-01')).toBe(TIME_RANGE_START);
			expect(clampDate('2099-01-01')).toMatch(/^\d{4}-\d{2}-\d{2}$/);
		});

		it('returns normalized ISO date for in-range values', () => {
			expect(clampDate('2010-05-20')).toBe('2010-05-20');
		});
	});
});
