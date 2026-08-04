import type { MapEntity } from '../../src/lib/types/data.js';

import { EUROPEAN_WARS } from './european-wars.js';

/** War container entities with theater metadata — granularity rules are derived from these at build. */
export const CURATED_WARS: MapEntity[] = [
	...EUROPEAN_WARS,
	{
		id: 'war-us-civil-war',
		type: 'war',
		name: 'American Civil War',
		position: { lon: -86.5, lat: 35.0 },
		validFrom: '1861-04-12',
		validTo: '1865-05-26',
		wikidataId: 'Q8676',
		card: {
			title: 'American Civil War',
			summary:
				'Four years of war between the United States (Union) and the seceded Confederate States over slavery, union, and the meaning of the republic. More than 600,000 soldiers died; the Union victory preserved the nation and triggered Reconstruction.',
			dateLabel: '12 Apr 1861 – 26 May 1865',
			wikidataUrl: 'https://www.wikidata.org/wiki/Q8676',
			war: {
				theater: {
					bbox: [-99, 23, -73, 44],
					label: 'Eastern and Western theaters of the United States'
				},
				belligerents: [
					{ side: 'union', name: 'United States (Union)', color: '#5b8def' },
					{ side: 'confederacy', name: 'Confederate States', color: '#d45b5b' }
				],
				phases: [
					{
						id: 'cw-opening',
						name: 'Opening campaigns',
						start: '1861-04-12',
						end: '1862-02-28',
						summary:
							'Fort Sumter to the collapse of Union offensives in the East; the war becomes total.'
					},
					{
						id: 'cw-1862',
						name: 'Peninsula & West',
						start: '1862-03-01',
						end: '1862-12-31',
						summary:
							'Shiloh, the Peninsula campaign, Antietam, and the Emancipation Proclamation.'
					},
					{
						id: 'cw-1863',
						name: 'Turning point',
						start: '1863-01-01',
						end: '1863-12-31',
						summary:
							'Gettysburg and Vicksburg mark the strategic turn toward Union victory.'
					},
					{
						id: 'cw-1864',
						name: 'Overland & attrition',
						start: '1864-01-01',
						end: '1864-12-31',
						summary:
							'Grant’s Overland campaign, Sherman’s March to the Sea, and grinding attrition.'
					},
					{
						id: 'cw-1865',
						name: 'Fall of the Confederacy',
						start: '1865-01-01',
						end: '1865-05-26',
						summary:
							'Appomattox, the assassination of Lincoln, and the final Confederate surrenders.'
					}
				],
				stepDays: 7
			}
		}
	},
	{
		id: 'war-ww1',
		type: 'war',
		name: 'World War I',
		position: { lon: 10.0, lat: 48.0 },
		validFrom: '1914-07-28',
		validTo: '1918-11-11',
		wikidataId: 'Q361',
		card: {
			title: 'World War I',
			summary:
				'The Great War drew every major European power into a continent-wide conflict of industrial slaughter. Four empires collapsed and more than 16 million people died before the armistice of 11 November 1918 ended fighting on the Western Front.',
			dateLabel: '28 Jul 1914 – 11 Nov 1918',
			wikidataUrl: 'https://www.wikidata.org/wiki/Q361',
			war: {
				theater: {
					bbox: [-10, 35, 45, 65],
					label: 'European theater (Western, Eastern, and Gallipoli fronts)'
				},
				belligerents: [
					{ side: 'allies', name: 'Allied Powers', color: '#5b8def' },
					{ side: 'central-powers', name: 'Central Powers', color: '#e07040' }
				],
				phases: [
					{
						id: 'ww1-opening',
						name: 'Opening Moves / War of Movement',
						start: '1914-07-28',
						end: '1914-11-30',
						summary:
							'Mobilization and the Schlieffen Plan brought rapid advances through Belgium and France before the Marne halted the German drive on Paris.'
					},
					{
						id: 'ww1-trench',
						name: 'Trench Stalemate',
						start: '1914-12-01',
						end: '1916-12-31',
						summary:
							'Both sides dug in along hundreds of miles of trenches; offensives at Verdun, the Somme, and Passchendaele consumed millions of lives for minimal gain.'
					},
					{
						id: 'ww1-attrition',
						name: 'Attrition',
						start: '1917-01-01',
						end: '1917-12-31',
						summary:
							'The United States entered the war, Russia collapsed in revolution, and Italy suffered disaster at Caporetto while the Western Front ground on.'
					},
					{
						id: 'ww1-hundred-days',
						name: 'The Hundred Days / Final Offensives',
						start: '1918-01-01',
						end: '1918-11-11',
						summary:
							'Germany’s Spring Offensives failed, and Allied counterattacks in the Hundred Days drove the Central Powers to seek an armistice.'
					}
				],
				stepDays: 7
			}
		}
	},
	{
		id: 'war-ww2',
		type: 'war',
		name: 'World War II',
		position: { lon: 15.0, lat: 50.0 },
		validFrom: '1939-09-01',
		validTo: '1945-09-02',
		wikidataId: 'Q362',
		card: {
			title: 'World War II',
			summary:
				'The deadliest conflict in human history pitted the Axis powers against the Allies across Europe, North Africa, and the Atlantic. This theater view covers the European and Mediterranean fronts only; the Pacific war is out of scope for v1. Tens of millions died before Axis surrender in May 1945.',
			dateLabel: '1 Sep 1939 – 2 Sep 1945',
			wikidataUrl: 'https://www.wikidata.org/wiki/Q362',
			war: {
				theater: {
					bbox: [-30, 25, 60, 72],
					label: 'European and North African theater (v1 — Pacific excluded)'
				},
				belligerents: [
					{ side: 'allies', name: 'Allies', color: '#5b8def' },
					{ side: 'axis', name: 'Axis', color: '#d45b5b' }
				],
				phases: [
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
				],
				stepDays: 7
			}
		}
	}
];
