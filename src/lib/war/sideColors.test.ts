import { describe, it, expect } from 'vitest';
import type { MapEntity } from '$lib/layers/types';
import type { WarTheaterArtifact } from './model';
import { buildSideColorLookup, resolveFrontColor, resolveSideColor } from './sideColors';

const WAR: MapEntity = {
	id: 'war-us-civil-war',
	type: 'war',
	name: 'American Civil War',
	position: { lon: 0, lat: 0 },
	card: {
		title: 'American Civil War',
		summary: '',
		dateLabel: '',
		war: {
			theater: { bbox: [-99, 23, -73, 44] },
			belligerents: [
				{ side: 'union', name: 'Union', color: '#111111' },
				{ side: 'confederacy', name: 'Confederacy', color: '#222222' }
			],
			phases: [],
			stepDays: 7
		}
	}
};

const ARTIFACT = {
	sides: [
		{ id: 'union', name: 'Union', color: '#aaaaaa', opposes: ['confederacy'] },
		{ id: 'confederacy', name: 'Confederacy', color: '#bbbbbb', opposes: ['union'] }
	]
} as WarTheaterArtifact;

describe('buildSideColorLookup', () => {
	it('prefers artifact side colors over war belligerents', () => {
		const colors = buildSideColorLookup('war-us-civil-war', ARTIFACT, WAR);
		expect(colors.get('war-us-civil-war:union')).toBe('#aaaaaa');
		expect(colors.get('war-us-civil-war:confederacy')).toBe('#bbbbbb');
	});

	it('falls back to belligerents when no artifact', () => {
		const colors = buildSideColorLookup('war-us-civil-war', null, WAR);
		expect(colors.get('war-us-civil-war:union')).toBe('#111111');
	});
});

describe('resolveSideColor / resolveFrontColor', () => {
	it('returns fallback for unknown sides', () => {
		const colors = new Map<string, string>();
		expect(resolveSideColor(colors, 'war-x', 'unknown')).toBe('#8a8f98');
	});

	it('uses the first side color when both are known', () => {
		const colors = buildSideColorLookup('war-us-civil-war', ARTIFACT, WAR);
		expect(resolveFrontColor(colors, 'war-us-civil-war', ['union', 'confederacy'])).toBe('#aaaaaa');
	});
});
