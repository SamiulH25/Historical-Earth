import { describe, it, expect, beforeEach, vi } from 'vitest';
import { get, writable } from 'svelte/store';
import type { MapEntity } from '$lib/layers/types';

const CIVIL_WAR: MapEntity = {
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
			belligerents: [],
			phases: [],
			stepDays: 7
		}
	}
};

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

const mockWars: MapEntity[] = [CIVIL_WAR];

const mockActiveDate = writable('1600-01-01');

vi.mock('$lib/stores/timeStore', () => ({
	activeDate: mockActiveDate
}));

vi.mock('$lib/data/store', () => ({
	queryAllWars: () => mockWars,
	onDataStoreReady: (cb: () => void) => {
		cb();
		return () => {};
	}
}));

vi.mock('$lib/time/granularity', () => ({
	setWarStepOverride: vi.fn()
}));

vi.mock('$lib/war/theaterLoader', () => ({
	peekRegisteredArtifactWarIds: () => new Set<string>(),
	ensureArtifactRegistryLoaded: () => Promise.resolve(new Set<string>()),
	loadWarTheaterArtifact: vi.fn()
}));

describe('warStore opt-in semantics', () => {
	beforeEach(async () => {
		const { resetWarStore } = await import('$lib/stores/warStore');
		resetWarStore();
		mockWars.length = 0;
		mockWars.push(CIVIL_WAR);
		mockActiveDate.set('1600-01-01');
	});

	it('does not auto-activate war mode when the date enters a war window', async () => {
		const { activeWar, warPrompt } = await import('$lib/stores/warStore');
		mockActiveDate.set('1863-07-01');
		expect(get(activeWar)).toBeNull();
		expect(get(warPrompt)?.id).toBe('war-us-civil-war');
	});

	it('activates war mode only after explicit selectWar', async () => {
		const { activeWar, selectWar } = await import('$lib/stores/warStore');
		mockActiveDate.set('1863-07-01');
		selectWar('war-us-civil-war');
		expect(get(activeWar)?.id).toBe('war-us-civil-war');
	});

	it('hides the prompt while war mode is active', async () => {
		const { warPrompt, selectWar } = await import('$lib/stores/warStore');
		mockActiveDate.set('1863-07-01');
		selectWar('war-us-civil-war');
		expect(get(warPrompt)).toBeNull();
	});

	it('exitWarMode clears active war without blocking future prompts', async () => {
		const { activeWar, warPrompt, selectWar, exitWarMode } = await import(
			'$lib/stores/warStore'
		);
		mockActiveDate.set('1863-07-01');
		selectWar('war-us-civil-war');
		exitWarMode();
		expect(get(activeWar)).toBeNull();
		expect(get(warPrompt)?.id).toBe('war-us-civil-war');
	});

	it('does not show a prompt for wars without theater metadata or artifacts', async () => {
		const { warPrompt } = await import('$lib/stores/warStore');
		mockWars.length = 0;
		mockWars.push({
			id: 'war-empty',
			type: 'war',
			name: 'Empty war',
			position: { lon: 0, lat: 0 },
			validFrom: '1900-01-01',
			validTo: '1901-01-01',
			card: { title: 'Empty war', summary: '', dateLabel: '' }
		});
		mockActiveDate.set('1900-06-01');
		expect(get(warPrompt)).toBeNull();
	});

	it('dismissWarPrompt suppresses the chip until the date leaves and re-enters', async () => {
		const { warPrompt, dismissWarPrompt, initWarStore } = await import(
			'$lib/stores/warStore'
		);
		const cleanup = initWarStore();

		mockActiveDate.set('1863-07-01');
		dismissWarPrompt('war-us-civil-war');
		expect(get(warPrompt)).toBeNull();

		mockActiveDate.set('1870-01-01');
		mockActiveDate.set('1864-01-01');
		expect(get(warPrompt)?.id).toBe('war-us-civil-war');

		cleanup();
	});
});

describe('warStore overlap resolution', () => {
	beforeEach(async () => {
		const { resetWarStore } = await import('$lib/stores/warStore');
		resetWarStore();
		mockWars.length = 0;
		mockWars.push(
			THIRTY_YEARS_WAR,
			ENGLISH_CIVIL_WAR,
			GREAT_NORTHERN_WAR,
			SPANISH_SUCCESSION,
			ITALIAN_UNIFICATION,
			CRIMEAN_WAR,
			AUSTRO_PRUSSIAN_WAR,
			FRANCO_PRUSSIAN_WAR
		);
		mockActiveDate.set('1600-01-01');
	});

	it('availableWar picks the most specific overlapping war', async () => {
		const { availableWar } = await import('$lib/stores/warStore');
		mockActiveDate.set('1645-06-01');
		expect(get(availableWar)?.id).toBe('war-english-civil');
		mockActiveDate.set('1705-01-01');
		expect(get(availableWar)?.id).toBe('war-spanish-succession');
		mockActiveDate.set('1854-06-01');
		expect(get(availableWar)?.id).toBe('war-crimean');
		mockActiveDate.set('1866-07-01');
		expect(get(availableWar)?.id).toBe('war-austro-prussian');
		mockActiveDate.set('1870-09-01');
		expect(get(availableWar)?.id).toBe('war-franco-prussian');
	});

	it('falls back to the broader war prompt after dismissing the specific one', async () => {
		const { warPrompt, dismissWarPrompt } = await import('$lib/stores/warStore');
		mockActiveDate.set('1645-06-01');
		expect(get(warPrompt)?.id).toBe('war-english-civil');
		dismissWarPrompt('war-english-civil');
		expect(get(warPrompt)?.id).toBe('war-thirty-years');
	});

	it('re-arms a dismissed war when the date leaves that war window', async () => {
		const { warPrompt, dismissWarPrompt, initWarStore } = await import(
			'$lib/stores/warStore'
		);
		const cleanup = initWarStore();

		mockActiveDate.set('1645-06-01');
		dismissWarPrompt('war-english-civil');
		expect(get(warPrompt)?.id).toBe('war-thirty-years');

		mockActiveDate.set('1650-01-01');
		mockActiveDate.set('1645-06-01');
		expect(get(warPrompt)?.id).toBe('war-english-civil');

		cleanup();
	});
});
