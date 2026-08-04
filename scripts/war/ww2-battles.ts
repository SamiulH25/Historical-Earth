import type { MapEntity } from '../../src/lib/types/data.js';

const WAR_ID = 'war-ww2';

interface BattleSpec {
	id: string;
	name: string;
	lon: number;
	lat: number;
	from: string;
	to: string;
	wikidataId: string;
	side: 'allies' | 'axis';
	summary: string;
}

const BATTLE_SPECS: BattleSpec[] = [
	{
		id: 'invasion-poland',
		name: 'Invasion of Poland',
		lon: 21.0122,
		lat: 52.2297,
		from: '1939-09-01',
		to: '1939-10-06',
		wikidataId: 'Q7163',
		side: 'axis',
		summary:
			'Germany’s blitzkrieg and the Soviet invasion from the east crushed Poland in five weeks, opening the European theater of World War II.'
	},
	{
		id: 'battle-france',
		name: 'Battle of France',
		lon: 4.8357,
		lat: 45.764,
		from: '1940-05-10',
		to: '1940-06-25',
		wikidataId: 'Q36246',
		side: 'axis',
		summary:
			'German forces bypassed the Maginot Line through the Ardennes and overwhelmed France in six weeks; Paris fell on 14 June.'
	},
	{
		id: 'dunkirk',
		name: 'Battle of Dunkirk',
		lon: 2.3768,
		lat: 51.0342,
		from: '1940-05-26',
		to: '1940-06-04',
		wikidataId: 'Q130993',
		side: 'allies',
		summary:
			'A desperate evacuation by sea rescued over 330,000 Allied soldiers trapped on the beaches, preserving an army to fight again.'
	},
	{
		id: 'battle-britain',
		name: 'Battle of Britain',
		lon: 0.1276,
		lat: 51.5074,
		from: '1940-07-10',
		to: '1940-10-31',
		wikidataId: 'Q329888',
		side: 'allies',
		summary:
			'The RAF defeated the Luftwaffe in the skies over southern England, forestalling a German invasion and marking the first major Axis defeat.'
	},
	{
		id: 'barbarossa',
		name: 'Operation Barbarossa',
		lon: 23.7,
		lat: 52.1,
		from: '1941-06-22',
		to: '1941-12-05',
		wikidataId: 'Q8602',
		side: 'axis',
		summary:
			'Germany’s invasion of the Soviet Union opened the largest and deadliest front of the war, advancing deep into Russia before winter halted the drive.'
	},
	{
		id: 'leningrad',
		name: 'Siege of Leningrad',
		lon: 30.3351,
		lat: 59.9343,
		from: '1941-09-08',
		to: '1944-01-27',
		wikidataId: 'Q152004',
		side: 'allies',
		summary:
			'Nazi forces encircled Leningrad for 872 days; over a million civilians died from starvation, bombardment, and cold before the siege was lifted.'
	},
	{
		id: 'moscow',
		name: 'Battle of Moscow',
		lon: 37.6173,
		lat: 55.7558,
		from: '1941-10-02',
		to: '1942-01-07',
		wikidataId: 'Q128329',
		side: 'allies',
		summary:
			'Soviet defenses and a brutal winter stopped the Wehrmacht at the gates of Moscow — the first major German defeat on the Eastern Front.'
	},
	{
		id: 'el-alamein',
		name: 'Second Battle of El Alamein',
		lon: 30.8333,
		lat: 30.8333,
		from: '1942-10-23',
		to: '1942-11-11',
		wikidataId: 'Q151316',
		side: 'allies',
		summary:
			'Montgomery’s Eighth Army broke Rommel’s Afrika Korps, turning the tide in North Africa and securing the Mediterranean flank.'
	},
	{
		id: 'stalingrad',
		name: 'Battle of Stalingrad',
		lon: 44.5018,
		lat: 48.7194,
		from: '1942-08-23',
		to: '1943-02-02',
		wikidataId: 'Q130342',
		side: 'allies',
		summary:
			'The encirclement and surrender of the German Sixth Army marked the strategic turning point of the war on the Eastern Front.'
	},
	{
		id: 'tunisia',
		name: 'Tunisia Campaign',
		lon: 10.1815,
		lat: 36.8065,
		from: '1942-11-17',
		to: '1943-05-13',
		wikidataId: 'Q151316',
		side: 'allies',
		summary:
			'Allied forces trapped and destroyed the remaining Axis armies in North Africa, securing the southern Mediterranean for the invasion of Italy.'
	},
	{
		id: 'kursk',
		name: 'Battle of Kursk',
		lon: 36.2,
		lat: 51.7,
		from: '1943-07-05',
		to: '1943-08-23',
		wikidataId: 'Q151316',
		side: 'allies',
		summary:
			'The largest tank battle in history ended in a decisive Soviet victory, after which Germany never regained the strategic initiative in the East.'
	},
	{
		id: 'sicily',
		name: 'Allied Invasion of Sicily',
		lon: 14.0154,
		lat: 37.5079,
		from: '1943-07-09',
		to: '1943-08-17',
		wikidataId: 'Q151316',
		side: 'allies',
		summary:
			'Operation Husky drove Axis forces from Sicily and triggered the fall of Mussolini, opening the road to mainland Italy.'
	},
	{
		id: 'normandy',
		name: 'Normandy Landings (D-Day)',
		lon: -0.8719,
		lat: 49.4144,
		from: '1944-06-06',
		to: '1944-06-06',
		wikidataId: 'Q151316',
		side: 'allies',
		summary:
			'The largest amphibious invasion in history established a Western Front in France, beginning the liberation of occupied Europe.'
	},
	{
		id: 'market-garden',
		name: 'Operation Market Garden',
		lon: 5.8987,
		lat: 51.9851,
		from: '1944-09-17',
		to: '1944-09-25',
		wikidataId: 'Q151316',
		side: 'allies',
		summary:
			'An ambitious airborne assault to seize bridges in the Netherlands failed at Arnhem, delaying the Allied advance into Germany.'
	},
	{
		id: 'bulge',
		name: 'Battle of the Bulge',
		lon: 6.0,
		lat: 50.2,
		from: '1944-12-16',
		to: '1945-01-25',
		wikidataId: 'Q151316',
		side: 'allies',
		summary:
			'Germany’s last major Western offensive in the Ardennes was contained at heavy cost, exhausting reserves needed for the final defense of the Reich.'
	},
	{
		id: 'vistula-oder',
		name: 'Vistula–Oder Offensive',
		lon: 19.5,
		lat: 52.0,
		from: '1945-01-12',
		to: '1945-02-02',
		wikidataId: 'Q151316',
		side: 'allies',
		summary:
			'Red Army forces advanced from the Vistula to the Oder in weeks, placing Berlin within artillery range and shattering German defenses in the East.'
	},
	{
		id: 'rhine-crossing',
		name: 'Crossing of the Rhine',
		lon: 7.2,
		lat: 50.8,
		from: '1945-03-23',
		to: '1945-03-27',
		wikidataId: 'Q151316',
		side: 'allies',
		summary:
			'Allied forces crossed the Rhine at Remagen and elsewhere, breaching Germany’s last natural barrier and accelerating the collapse of the West.'
	},
	{
		id: 'berlin',
		name: 'Battle of Berlin',
		lon: 13.405,
		lat: 52.52,
		from: '1945-04-16',
		to: '1945-05-02',
		wikidataId: 'Q151316',
		side: 'allies',
		summary:
			'Soviet forces encircled and captured Berlin; Hitler’s suicide and the city’s surrender ended the war in Europe.'
	}
];

function buildBattle(spec: BattleSpec): MapEntity {
	return {
		id: `battle-ww2-${spec.id}`,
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

export const CURATED_WW2_BATTLES: MapEntity[] = BATTLE_SPECS.map(buildBattle);
