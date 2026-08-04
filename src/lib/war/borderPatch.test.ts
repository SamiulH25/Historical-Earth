import { describe, it, expect, beforeEach } from 'vitest';
import {
	borderSnapshotOpacityMultiplier,
	getActiveWarBorderPatch,
	setActiveWarBorderPatch
} from './borderPatch';

describe('borderPatch registry', () => {
	beforeEach(() => {
		setActiveWarBorderPatch(null);
	});

	it('returns 1 when no patch is active', () => {
		expect(borderSnapshotOpacityMultiplier('1942-01-01')).toBe(1);
	});

	it('supersedes matching snapshot dates', () => {
		setActiveWarBorderPatch({
			warId: 'war-ww2',
			snapshotDates: ['1942-01-01', '1943-01-01'],
			mode: 'supersede'
		});
		expect(borderSnapshotOpacityMultiplier('1942-01-01')).toBe(0);
		expect(borderSnapshotOpacityMultiplier('1940-01-01')).toBe(1);
	});

	it('keeps borders visible in align mode', () => {
		setActiveWarBorderPatch({
			warId: 'war-ww2',
			snapshotDates: ['1942-01-01'],
			mode: 'align'
		});
		expect(borderSnapshotOpacityMultiplier('1942-01-01')).toBe(1);
	});

	it('clears active patch', () => {
		setActiveWarBorderPatch({
			warId: 'war-ww2',
			snapshotDates: ['1942-01-01'],
			mode: 'supersede'
		});
		setActiveWarBorderPatch(null);
		expect(getActiveWarBorderPatch()).toBeNull();
	});
});
