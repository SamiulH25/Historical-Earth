import type { WarSpec } from '../../adapters.js';
import { nearestBorderSnapshotDate } from '../../land-mask.js';
import { buildWw2ControlAreas } from './seed-areas.js';
import { WW2_THEATER_BBOX, WW2_THEATER_SIDES } from './sides.js';

/** WWII control keyframe dates — 16 keyframes seeded from border snapshots + schematic front cuts. */
export const WW2_KEYFRAME_SPECS = [
	{ date: '1939-09-01', label: 'Invasion of Poland' },
	{ date: '1939-10-28', label: 'Poland partition settled' },
	{ date: '1940-06-22', label: 'Fall of France' },
	{ date: '1941-03-01', label: 'North Africa — Cyrenaica' },
	{ date: '1941-06-22', label: 'Operation Barbarossa' },
	{ date: '1941-12-05', label: 'Approaches to Moscow' },
	{ date: '1942-07-01', label: 'Axis high tide' },
	{ date: '1942-11-19', label: 'Stalingrad' },
	{ date: '1943-02-03', label: 'Post-Stalingrad' },
	{ date: '1943-09-08', label: 'Italian armistice' },
	{ date: '1944-06-06', label: 'Normandy landings' },
	{ date: '1944-08-01', label: 'Western Europe liberated' },
	{ date: '1944-12-16', label: 'Ardennes / Rhine approaches' },
	{ date: '1945-01-17', label: 'Vistula–Oder offensive' },
	{ date: '1945-05-08', label: 'VE Day' },
	{ date: '1945-09-02', label: 'Victory in Europe (formal)' }
] as const;

const WW2_PHASES = [
	{
		id: 'ww2-blitzkrieg',
		name: 'Blitzkrieg',
		start: '1939-09-01',
		end: '1940-12-31',
		summary:
			'Germany overran Poland and then France in lightning campaigns; Britain stood alone after Dunkirk as the Battle of Britain raged in the skies.'
	},
	{
		id: 'ww2-high-tide',
		name: 'Axis High Tide',
		start: '1941-01-01',
		end: '1942-06-30',
		summary:
			'Barbarossa opened the Eastern Front, Rommel advanced in North Africa, and Axis forces reached their farthest extent from the Atlantic to the gates of Moscow.'
	},
	{
		id: 'ww2-turning-point',
		name: 'Turning Point',
		start: '1942-07-01',
		end: '1943-12-31',
		summary:
			'Stalingrad, El Alamein, and Kursk reversed the tide; Allied landings in Sicily and Italy began the rollback of Axis occupation.'
	},
	{
		id: 'ww2-advance',
		name: 'Allied Advance',
		start: '1944-01-01',
		end: '1944-12-31',
		summary:
			'D-Day opened the Western Front in France; Soviet offensives in the East and Allied drives through Italy squeezed Germany from both sides.'
	},
	{
		id: 'ww2-victory',
		name: 'Victory in Europe',
		start: '1945-01-01',
		end: '1945-09-02',
		summary:
			'The final offensives crossed the Rhine and encircled Berlin; Germany surrendered unconditionally in May 1945.'
	}
] as const;

/** Declarative WW2 war spec for the v2 builder. */
export function buildWw2WarSpec(): WarSpec {
	return {
		warId: 'war-ww2',
		name: 'World War II',
		dateRange: { from: '1939-09-01', to: '1945-09-02' },
		theater: {
			bbox: [...WW2_THEATER_BBOX],
			label: 'European and North African theater (v2 — Pacific excluded)'
		},
		sides: WW2_THEATER_SIDES,
		phases: [...WW2_PHASES],
		stepDays: 7,
		keyframes: WW2_KEYFRAME_SPECS.map((spec) => ({
			date: spec.date,
			label: spec.label,
			control: {
				type: 'custom',
				resolve: () => buildWw2ControlAreas(spec.date)
			},
			borderPatch: {
				snapshotDates:
					spec.date === '1942-07-01'
						? ['1942-06-01']
						: [nearestBorderSnapshotDate(spec.date)],
				mode: 'supersede'
			}
		}))
	};
}
