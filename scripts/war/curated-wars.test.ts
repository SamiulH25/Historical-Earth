import { describe, it, expect } from 'vitest';
import type { MapEntity } from '../../src/lib/types/data.js';
import { mapEntitiesSchema } from '../../src/lib/schemas/data.js';
import { CURATED_WARS } from './curated-wars.js';
import { CURATED_CIVIL_WAR_BATTLES } from './civil-war-battles.js';
import { CURATED_CIVIL_WAR_FRONTS } from './civil-war-fronts.js';
import { CURATED_EUROPEAN_BATTLES } from './european-battles.js';
import { CURATED_WW1_BATTLES } from './ww1-battles.js';
import { CURATED_WW1_FRONTS } from './ww1-fronts.js';
import { CURATED_WW2_BATTLES } from './ww2-battles.js';
import { CURATED_WW2_FRONTS } from './ww2-fronts.js';

const BATTLES_BY_WAR: Record<string, MapEntity[]> = {
	'war-us-civil-war': CURATED_CIVIL_WAR_BATTLES,
	'war-ww1': CURATED_WW1_BATTLES,
	'war-ww2': CURATED_WW2_BATTLES
};

for (const battle of CURATED_EUROPEAN_BATTLES) {
	const warId = battle.card.warId!;
	const list = BATTLES_BY_WAR[warId] ?? [];
	list.push(battle);
	BATTLES_BY_WAR[warId] = list;
}

function parseDate(iso: string): number {
	return new Date(iso).getTime();
}

function assertWarPhasesInWindow(war: MapEntity): void {
	const warFrom = war.validFrom!;
	const warTo = war.validTo!;
	const phases = war.card.war!.phases;
	for (const phase of phases) {
		expect(parseDate(phase.start)).toBeGreaterThanOrEqual(parseDate(warFrom));
		expect(parseDate(phase.end)).toBeLessThanOrEqual(parseDate(warTo));
		expect(parseDate(phase.start)).toBeLessThanOrEqual(parseDate(phase.end));
	}
}

function assertBattlesReferenceWar(battles: MapEntity[], warId: string, war: MapEntity): void {
	expect(battles.length).toBeGreaterThanOrEqual(3);
	for (const battle of battles) {
		expect(battle.card.warId).toBe(warId);
		expect(battle.validFrom).toBeDefined();
		if (battle.validFrom && war.validFrom) {
			expect(parseDate(battle.validFrom)).toBeGreaterThanOrEqual(parseDate(war.validFrom));
		}
		if (battle.validTo && war.validTo) {
			expect(parseDate(battle.validTo)).toBeLessThanOrEqual(parseDate(war.validTo));
		}
	}
}

function assertFrontDateSanity(fronts: MapEntity[], war: MapEntity): void {
	for (const front of fronts) {
		expect(front.validFrom).toBeDefined();
		expect(front.validTo).toBeDefined();
		expect(parseDate(front.validFrom!)).toBeLessThanOrEqual(parseDate(front.validTo!));
		if (war.validFrom) {
			expect(parseDate(front.validFrom!)).toBeGreaterThanOrEqual(parseDate(war.validFrom));
		}
		if (war.validTo) {
			expect(parseDate(front.validTo!)).toBeLessThanOrEqual(parseDate(war.validTo));
		}
	}
}

/** Same-side front slices for one theater should not overlap in time. */
function assertNoSameSideFrontOverlap(fronts: MapEntity[]): void {
	const bySide = new Map<string, MapEntity[]>();
	for (const front of fronts) {
		const side = front.card.side ?? 'unknown';
		const list = bySide.get(side) ?? [];
		list.push(front);
		bySide.set(side, list);
	}

	for (const [, sideFronts] of bySide) {
		const sorted = [...sideFronts].sort(
			(a, b) => parseDate(a.validFrom!) - parseDate(b.validFrom!)
		);
		for (let i = 1; i < sorted.length; i++) {
			const prev = sorted[i - 1];
			const curr = sorted[i];
			expect(parseDate(curr.validFrom!)).toBeGreaterThan(parseDate(prev.validTo!));
		}
	}
}

describe('curated war catalog', () => {
	it('parses all wars against the entity schema', () => {
		const parsed = mapEntitiesSchema.parse(CURATED_WARS);
		expect(parsed).toHaveLength(19);
	});

	it('war ids are unique', () => {
		const ids = CURATED_WARS.map((w) => w.id);
		expect(new Set(ids).size).toBe(ids.length);
	});

	it('each war has at least two belligerents, phases, and stepDays', () => {
		for (const war of CURATED_WARS) {
			expect(war.card.war?.belligerents.length).toBeGreaterThanOrEqual(2);
			expect(war.card.war?.phases.length).toBeGreaterThanOrEqual(2);
			expect(war.card.war?.stepDays).toBeGreaterThanOrEqual(7);
			expect(war.card.war?.stepDays).toBeLessThanOrEqual(30);
		}
	});

	it('phase date ranges fall within each war validity window', () => {
		for (const war of CURATED_WARS) {
			assertWarPhasesInWindow(war);
		}
	});

	it('each war has curated battles referencing the correct war id', () => {
		for (const war of CURATED_WARS) {
			const battles = BATTLES_BY_WAR[war.id] ?? [];
			assertBattlesReferenceWar(battles, war.id, war);
			mapEntitiesSchema.parse(battles);
		}
	});

	it('curated battle ids are unique across the catalog', () => {
		const allBattles = Object.values(BATTLES_BY_WAR).flat();
		const ids = allBattles.map((b) => b.id);
		expect(new Set(ids).size).toBe(ids.length);
	});

	it('WW1 front slices have sane dates and no same-side overlap', () => {
		const war = CURATED_WARS.find((w) => w.id === 'war-ww1')!;
		assertFrontDateSanity(CURATED_WW1_FRONTS, war);
		mapEntitiesSchema.parse(CURATED_WW1_FRONTS);

		const western = CURATED_WW1_FRONTS.filter((f) => f.id.includes('west'));
		const eastern = CURATED_WW1_FRONTS.filter((f) => f.id.includes('east'));
		assertNoSameSideFrontOverlap(western);
		assertNoSameSideFrontOverlap(eastern);
	});

	it('WW2 front slices have sane dates and no same-side overlap per theater', () => {
		const war = CURATED_WARS.find((w) => w.id === 'war-ww2')!;
		assertFrontDateSanity(CURATED_WW2_FRONTS, war);
		mapEntitiesSchema.parse(CURATED_WW2_FRONTS);

		expect(CURATED_WW2_FRONTS.some((f) => f.id.includes('west'))).toBe(true);
		expect(CURATED_WW2_FRONTS.some((f) => f.id.includes('east'))).toBe(true);
		expect(CURATED_WW2_FRONTS.some((f) => f.id.includes('italy'))).toBe(true);
		expect(CURATED_WW2_FRONTS.some((f) => f.id.includes('na-'))).toBe(true);

		for (const theater of ['west', 'east', 'italy', 'na-'] as const) {
			assertNoSameSideFrontOverlap(CURATED_WW2_FRONTS.filter((f) => f.id.includes(theater)));
		}
	});

	it('WW2 theater summary notes Pacific is out of scope', () => {
		const ww2 = CURATED_WARS.find((w) => w.id === 'war-ww2')!;
		expect(ww2.card.summary.toLowerCase()).toContain('pacific');
	});
});
