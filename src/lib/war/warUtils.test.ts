import { describe, it, expect } from 'vitest';
import type { MapEntity } from '$lib/layers/types';
import {
	activeWarPhase,
	compareWarSpecificity,
	hasWarDisplayData,
	isMajorBattle,
	isMinorBattle,
	isWithinWar,
	mostSpecificWarAtDate,
	resolveWarStepDays,
	snapToWarStep,
	warBBox,
	warDateFromPosition,
	warDurationDays,
	warPositionFromDate,
	warPromptAtDate
} from './warUtils';

const WAR: MapEntity = {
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
				{
					id: 'cw-opening',
					name: 'Opening campaigns',
					start: '1861-04-12',
					end: '1862-02-28'
				},
				{
					id: 'cw-1863',
					name: 'Turning point',
					start: '1863-01-01',
					end: '1863-12-31'
				}
			],
			stepDays: 7
		}
	}
};

describe('warUtils', () => {
	describe('isWithinWar', () => {
		it('returns true inside the war window', () => {
			expect(isWithinWar('1863-07-01', WAR)).toBe(true);
			expect(isWithinWar('1861-04-12', WAR)).toBe(true);
			expect(isWithinWar('1865-05-26', WAR)).toBe(true);
		});

		it('returns false outside the window', () => {
			expect(isWithinWar('1861-04-11', WAR)).toBe(false);
			expect(isWithinWar('1865-05-27', WAR)).toBe(false);
			expect(isWithinWar('2020-01-01', WAR)).toBe(false);
		});
	});

	describe('warPositionFromDate / warDateFromPosition', () => {
		it('maps the start to 0 and end to 1', () => {
			expect(warPositionFromDate('1861-04-12', WAR)).toBe(0);
			expect(warPositionFromDate('1865-05-26', WAR)).toBe(1);
		});

		it('round-trips a mid date', () => {
			const date = '1863-07-01';
			const pos = warPositionFromDate(date, WAR);
			const back = warDateFromPosition(pos, WAR);
			expect(back).toBe(date);
		});

		it('clamps positions to [0, 1]', () => {
			expect(warDateFromPosition(-1, WAR)).toBe('1861-04-12');
			expect(warDateFromPosition(2, WAR)).toBe('1865-05-26');
		});
	});

	describe('activeWarPhase', () => {
		it('returns the phase containing the date', () => {
			expect(activeWarPhase('1861-06-01', WAR)?.id).toBe('cw-opening');
			expect(activeWarPhase('1863-07-01', WAR)?.id).toBe('cw-1863');
		});

		it('returns null outside all phases', () => {
			expect(activeWarPhase('1862-03-15', WAR)).toBeNull();
		});
	});

	describe('snapToWarStep', () => {
		it('snaps to 7-day grid from war start', () => {
			expect(snapToWarStep('1861-04-15', WAR)).toBe('1861-04-12');
			expect(snapToWarStep('1861-04-18', WAR)).toBe('1861-04-19');
		});

		it('clamps to war bounds', () => {
			expect(snapToWarStep('1860-01-01', WAR)).toBe('1861-04-12');
			expect(snapToWarStep('1870-01-01', WAR)).toBe('1865-05-26');
		});
	});

	describe('isMajorBattle / isMinorBattle', () => {
		it('identifies curated vs waratlas battles by id prefix', () => {
			const majors: MapEntity[] = [
				{
					id: 'battle-cw-gettysburg',
					type: 'battle',
					name: 'Gettysburg',
					position: { lon: 0, lat: 0 },
					card: { title: '', summary: '', dateLabel: '' }
				},
				{
					id: 'battle-ww1-somme',
					type: 'battle',
					name: 'Somme',
					position: { lon: 0, lat: 0 },
					card: { title: '', summary: '', dateLabel: '' }
				},
				{
					id: 'battle-ww2-stalingrad',
					type: 'battle',
					name: 'Stalingrad',
					position: { lon: 0, lat: 0 },
					card: { title: '', summary: '', dateLabel: '' }
				},
				{
					id: 'battle-tyw-white-mountain',
					type: 'battle',
					name: 'White Mountain',
					position: { lon: 0, lat: 0 },
					card: { title: '', summary: '', dateLabel: '' }
				}
			];
			const minor: MapEntity = {
				id: 'battle-waratlas-foo',
				type: 'battle',
				name: 'Skirmish',
				position: { lon: 0, lat: 0 },
				card: { title: '', summary: '', dateLabel: '' }
			};
			for (const major of majors) {
				expect(isMajorBattle(major)).toBe(true);
				expect(isMinorBattle(major)).toBe(false);
			}
			expect(isMajorBattle(minor)).toBe(false);
			expect(isMinorBattle(minor)).toBe(true);
		});
	});

	describe('warBBox', () => {
		it('returns the theater bbox', () => {
			expect(warBBox(WAR)).toEqual([-99, 23, -73, 44]);
		});
	});
});

function stubWar(id: string, validFrom: string, validTo: string): MapEntity {
	return {
		id,
		type: 'war',
		name: id,
		position: { lon: 0, lat: 0 },
		validFrom,
		validTo,
		card: {
			title: id,
			summary: '',
			dateLabel: '',
			war: {
				theater: { bbox: [-10, -10, 10, 10] },
				belligerents: [],
				phases: [],
				stepDays: 7
			}
		}
	};
}

const THIRTY_YEARS_WAR = stubWar('war-thirty-years', '1618-05-23', '1648-10-24');
const ENGLISH_CIVIL_WAR = stubWar('war-english-civil', '1642-08-22', '1648-08-28');
const GREAT_NORTHERN_WAR = stubWar('war-great-northern', '1700-02-22', '1721-09-10');
const SPANISH_SUCCESSION = stubWar('war-spanish-succession', '1701-05-18', '1714-09-07');
const ITALIAN_UNIFICATION = stubWar('war-italian-unification', '1848-03-22', '1871-03-17');
const CRIMEAN_WAR = stubWar('war-crimean', '1853-10-04', '1856-03-30');
const AUSTRO_PRUSSIAN_WAR = stubWar('war-austro-prussian', '1866-06-14', '1866-08-23');
const FRANCO_PRUSSIAN_WAR = stubWar('war-franco-prussian', '1870-07-19', '1871-05-10');

describe('overlap priority (mostSpecificWarAtDate)', () => {
	const overlapWars = [
		THIRTY_YEARS_WAR,
		ENGLISH_CIVIL_WAR,
		GREAT_NORTHERN_WAR,
		SPANISH_SUCCESSION,
		ITALIAN_UNIFICATION,
		CRIMEAN_WAR,
		AUSTRO_PRUSSIAN_WAR,
		FRANCO_PRUSSIAN_WAR
	];

	it('prefers English Civil War over Thirty Years War (1642–1648)', () => {
		expect(mostSpecificWarAtDate('1645-06-01', overlapWars)?.id).toBe('war-english-civil');
	});

	it('prefers War of the Spanish Succession over Great Northern War (1701–1714)', () => {
		expect(mostSpecificWarAtDate('1705-01-01', overlapWars)?.id).toBe('war-spanish-succession');
	});

	it('prefers Crimean War over Italian Unification (1853–1856)', () => {
		expect(mostSpecificWarAtDate('1854-06-01', overlapWars)?.id).toBe('war-crimean');
	});

	it('prefers Austro-Prussian War over Italian Unification (1866)', () => {
		expect(mostSpecificWarAtDate('1866-07-01', overlapWars)?.id).toBe('war-austro-prussian');
	});

	it('prefers Franco-Prussian War over Italian Unification (1870–1871)', () => {
		expect(mostSpecificWarAtDate('1870-09-01', overlapWars)?.id).toBe('war-franco-prussian');
	});

	it('returns only matching war when there is no overlap', () => {
		expect(mostSpecificWarAtDate('1863-07-01', [WAR])?.id).toBe('war-us-civil-war');
	});

	it('sorts by shortest duration, then latest validFrom', () => {
		const shortLate = stubWar('short-late', '1700-01-01', '1700-12-31');
		const shortEarly = stubWar('short-early', '1699-01-01', '1699-12-31');
		expect(compareWarSpecificity(shortLate, shortEarly)).toBeLessThan(0);
		expect(warDurationDays(shortLate)).toBeLessThan(warDurationDays(THIRTY_YEARS_WAR));
	});
});

describe('warPromptAtDate dismissal fallback', () => {
	const overlapWars = [THIRTY_YEARS_WAR, ENGLISH_CIVIL_WAR];

	it('falls back to the broader war when the most specific prompt was dismissed', () => {
		expect(warPromptAtDate('1645-06-01', overlapWars, 'war-english-civil')?.id).toBe(
			'war-thirty-years'
		);
	});

	it('shows the most specific war when only the broader war was dismissed', () => {
		expect(warPromptAtDate('1645-06-01', overlapWars, 'war-thirty-years')?.id).toBe(
			'war-english-civil'
		);
	});

	it('skips wars without display data and registered artifacts', () => {
		const bareWar = {
			...stubWar('war-bare', '1645-01-01', '1645-12-31'),
			card: { title: 'bare', summary: '', dateLabel: '' }
		};
		expect(warPromptAtDate('1645-06-01', [bareWar, ENGLISH_CIVIL_WAR])?.id).toBe(
			'war-english-civil'
		);
		expect(warPromptAtDate('1645-06-01', [bareWar])).toBeNull();
	});
});

describe('hasWarDisplayData', () => {
	it('accepts card metadata and registered artifact ids', () => {
		expect(hasWarDisplayData(WAR)).toBe(true);
		expect(hasWarDisplayData(stubWar('x', '1700-01-01', '1701-01-01'), new Set(['x']))).toBe(
			true
		);
		expect(
			hasWarDisplayData({
				...stubWar('y', '1700-01-01', '1701-01-01'),
				card: { title: 'y', summary: '', dateLabel: '' }
			})
		).toBe(false);
	});
});

describe('resolveWarStepDays', () => {
	it('prefers artifact stepDays over card metadata', () => {
		expect(
			resolveWarStepDays(WAR, {
				version: 2,
				warId: WAR.id,
				name: WAR.name,
				dateRange: { from: '1861-04-12', to: '1865-05-26' },
				theater: { bbox: [-99, 23, -73, 44] },
				sides: [],
				phases: [],
				resampleCounts: { front: 0, ring: 0 },
				keyframes: [],
				stepDays: 3
			})
		).toBe(3);
	});
});
