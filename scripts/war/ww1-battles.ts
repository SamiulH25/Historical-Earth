import type { MapEntity } from '../../src/lib/types/data.js';

const WAR_ID = 'war-ww1';

interface BattleSpec {
	id: string;
	name: string;
	lon: number;
	lat: number;
	from: string;
	to: string;
	wikidataId: string;
	side: 'allies' | 'central-powers';
	summary: string;
}

const BATTLE_SPECS: BattleSpec[] = [
	{
		id: 'liege',
		name: 'Battle of Liège',
		lon: 5.5797,
		lat: 50.6326,
		from: '1914-08-04',
		to: '1914-08-16',
		wikidataId: 'Q157005',
		side: 'central-powers',
		summary:
			'German forces stormed Belgian fortifications in the opening days of the war, violating Belgian neutrality and bringing Britain into the conflict.'
	},
	{
		id: 'tannenberg',
		name: 'Battle of Tannenberg',
		lon: 20.0,
		lat: 53.5,
		from: '1914-08-26',
		to: '1914-08-30',
		wikidataId: 'Q154019',
		side: 'central-powers',
		summary:
			'A catastrophic Russian defeat in East Prussia that destroyed the Second Army and made Hindenburg and Ludendorff national heroes.'
	},
	{
		id: 'first-marne',
		name: 'First Battle of the Marne',
		lon: 3.4,
		lat: 48.95,
		from: '1914-09-06',
		to: '1914-09-12',
		wikidataId: 'Q191637',
		side: 'allies',
		summary:
			'The Allied counteroffensive on the Marne halted the German drive on Paris and ended the war of movement on the Western Front.'
	},
	{
		id: 'first-ypres',
		name: 'First Battle of Ypres',
		lon: 2.885,
		lat: 50.851,
		from: '1914-10-19',
		to: '1914-11-22',
		wikidataId: 'Q152675',
		side: 'allies',
		summary:
			'Desperate fighting in Flanders secured the last gap before the Channel ports and fixed the Western Front from the North Sea to Switzerland.'
	},
	{
		id: 'gallipoli',
		name: 'Gallipoli Campaign',
		lon: 26.4,
		lat: 40.2,
		from: '1915-02-19',
		to: '1916-01-09',
		wikidataId: 'Q192518',
		side: 'allies',
		summary:
			'An Allied amphibious campaign to force the Dardanelles failed against Ottoman defenses, costing hundreds of thousands of casualties.'
	},
	{
		id: 'verdun',
		name: 'Battle of Verdun',
		lon: 5.379,
		lat: 49.16,
		from: '1916-02-21',
		to: '1916-12-18',
		wikidataId: 'Q6802',
		side: 'allies',
		summary:
			'Germany’s attempt to “bleed France white” became the longest battle of the war — a symbol of attrition and national sacrifice.'
	},
	{
		id: 'jutland',
		name: 'Battle of Jutland',
		lon: 5.5,
		lat: 56.5,
		from: '1916-05-31',
		to: '1916-06-01',
		wikidataId: 'Q191283',
		side: 'allies',
		summary:
			'The largest naval battle of the war ended inconclusively but kept the German High Seas Fleet bottled up for the rest of the conflict.'
	},
	{
		id: 'somme',
		name: 'Battle of the Somme',
		lon: 2.7,
		lat: 50.0,
		from: '1916-07-01',
		to: '1916-11-18',
		wikidataId: 'Q191288',
		side: 'allies',
		summary:
			'The opening day cost nearly 60,000 British casualties — the battle epitomized the grinding slaughter of trench warfare.'
	},
	{
		id: 'brusilov-offensive',
		name: 'Brusilov Offensive',
		lon: 24.0,
		lat: 49.5,
		from: '1916-06-04',
		to: '1916-09-20',
		wikidataId: 'Q270864',
		side: 'allies',
		summary:
			'Russia’s most successful operation of the war shattered Austro-Hungarian armies in Galicia but could not be sustained.'
	},
	{
		id: 'passchendaele',
		name: 'Battle of Passchendaele',
		lon: 3.0,
		lat: 50.9,
		from: '1917-07-31',
		to: '1917-11-10',
		wikidataId: 'Q191290',
		side: 'allies',
		summary:
			'Third Ypres became synonymous with mud, shellfire, and futility as Allied forces advanced only a few miles at enormous cost.'
	},
	{
		id: 'caporetto',
		name: 'Battle of Caporetto',
		lon: 13.6,
		lat: 46.2,
		from: '1917-10-24',
		to: '1917-11-19',
		wikidataId: 'Q131602',
		side: 'central-powers',
		summary:
			'A combined Austro-German offensive shattered the Italian front, forcing a retreat of over 100 kilometers.'
	},
	{
		id: 'second-marne',
		name: 'Second Battle of the Marne',
		lon: 3.4,
		lat: 49.0,
		from: '1918-07-15',
		to: '1918-08-06',
		wikidataId: 'Q191293',
		side: 'allies',
		summary:
			'Germany’s last major offensive was turned back; the Allied counterattack marked the beginning of the end on the Western Front.'
	},
	{
		id: 'amiens',
		name: 'Battle of Amiens',
		lon: 2.3,
		lat: 49.9,
		from: '1918-08-08',
		to: '1918-08-12',
		wikidataId: 'Q191294',
		side: 'allies',
		summary:
			'Ludendorff called August 8 “the black day of the German Army” — a combined-arms breakthrough that opened the Hundred Days.'
	},
	{
		id: 'meuse-argonne',
		name: 'Meuse–Argonne Offensive',
		lon: 5.1,
		lat: 49.2,
		from: '1918-09-26',
		to: '1918-11-11',
		wikidataId: 'Q191295',
		side: 'allies',
		summary:
			'The largest American operation of the war broke the Hindenburg Line and helped force Germany to seek an armistice.'
	}
];

function buildBattle(spec: BattleSpec): MapEntity {
	return {
		id: `battle-ww1-${spec.id}`,
		type: 'battle',
		name: spec.name,
		position: { lon: spec.lon, lat: spec.lat },
		validFrom: spec.from,
		validTo: spec.to,
		wikidataId: spec.wikidataId,
		card: {
			title: spec.name,
			summary: spec.summary,
			dateLabel:
				spec.from === spec.to
					? spec.from
					: `${spec.from} – ${spec.to}`,
			wikidataUrl: `https://www.wikidata.org/wiki/${spec.wikidataId}`,
			warId: WAR_ID,
			side: spec.side
		}
	};
}

export const CURATED_WW1_BATTLES: MapEntity[] = BATTLE_SPECS.map(buildBattle);
