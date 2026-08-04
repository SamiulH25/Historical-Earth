import { describe, it, expect } from 'vitest';
import type { MapEntity } from '$lib/layers/types';
import { resolveWarRenderTargets, styleForMode } from './displayMode';

function stubWar(id: string, from: string, to: string): MapEntity {
	return {
		id,
		type: 'war',
		name: id,
		position: { lon: 0, lat: 0 },
		validFrom: from,
		validTo: to,
		card: { title: id, summary: '', dateLabel: '' }
	};
}

const CIVIL_WAR = stubWar('war-us-civil-war', '1861-04-12', '1865-05-26');
const WW2 = stubWar('war-ww2', '1939-09-01', '1945-09-02');

describe('resolveWarRenderTargets', () => {
	it('returns quiet mode for all active wars on the global timeline', () => {
		const targets = resolveWarRenderTargets('1863-07-01', [CIVIL_WAR, WW2], null);
		expect(targets).toHaveLength(1);
		expect(targets[0]!.war.id).toBe('war-us-civil-war');
		expect(targets[0]!.mode).toBe('quiet');
	});

	it('returns focused mode only for the selected war', () => {
		const targets = resolveWarRenderTargets('1943-06-01', [CIVIL_WAR, WW2], 'war-ww2');
		expect(targets).toHaveLength(1);
		expect(targets[0]!.war.id).toBe('war-ww2');
		expect(targets[0]!.mode).toBe('focused');
	});

	it('returns empty when selected war is not active on the date', () => {
		expect(resolveWarRenderTargets('1863-07-01', [WW2], 'war-ww2')).toEqual([]);
	});

	it('returns empty when no wars are active', () => {
		expect(resolveWarRenderTargets('2020-01-01', [CIVIL_WAR, WW2], null)).toEqual([]);
	});
});

describe('styleForMode', () => {
	it('hides battles in quiet mode', () => {
		expect(styleForMode('quiet').showBattles).toBe(false);
	});

	it('shows battles in focused mode', () => {
		expect(styleForMode('focused').showBattles).toBe(true);
	});
});
