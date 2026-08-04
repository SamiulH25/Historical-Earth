import type { MapEntity } from '../../src/lib/types/data.js';

const WAR_ID = 'war-us-civil-war';

interface BattleSpec {
	id: string;
	name: string;
	lon: number;
	lat: number;
	from: string;
	to: string;
	wikidataId: string;
	side: 'union' | 'confederacy';
	summary: string;
}

const BATTLE_SPECS: BattleSpec[] = [
	{
		id: 'fort-sumter',
		name: 'Battle of Fort Sumter',
		lon: -79.8747,
		lat: 32.7523,
		from: '1861-04-12',
		to: '1861-04-14',
		wikidataId: 'Q32098',
		side: 'confederacy',
		summary:
			'Confederate artillery opened fire on the federal garrison in Charleston harbor — the opening engagement of the Civil War.'
	},
	{
		id: 'first-bull-run',
		name: 'First Battle of Bull Run',
		lon: -77.5239,
		lat: 38.8152,
		from: '1861-07-21',
		to: '1861-07-21',
		wikidataId: 'Q752219',
		side: 'confederacy',
		summary:
			'The first major battle shattered Union hopes of a quick war; Confederate victory near Manassas stunned the North.'
	},
	{
		id: 'shiloh',
		name: 'Battle of Shiloh',
		lon: -88.3269,
		lat: 35.1429,
		from: '1862-04-06',
		to: '1862-04-07',
		wikidataId: 'Q391167',
		side: 'union',
		summary:
			'A bloody two-day Union victory in Tennessee that secured the West and stunned both sides with its casualties.'
	},
	{
		id: 'second-bull-run',
		name: 'Second Battle of Bull Run',
		lon: -77.5239,
		lat: 38.8152,
		from: '1862-08-28',
		to: '1862-08-30',
		wikidataId: 'Q1419392',
		side: 'confederacy',
		summary:
			'Lee routed a Union army under Pope, clearing the way for his invasion of Maryland.'
	},
	{
		id: 'antietam',
		name: 'Battle of Antietam',
		lon: -77.741,
		lat: 39.4687,
		from: '1862-09-17',
		to: '1862-09-17',
		wikidataId: 'Q219551',
		side: 'union',
		summary:
			'The single bloodiest day in American military history — a tactical draw that enabled the Emancipation Proclamation.'
	},
	{
		id: 'fredericksburg',
		name: 'Battle of Fredericksburg',
		lon: -77.4608,
		lat: 38.3032,
		from: '1862-12-11',
		to: '1862-12-15',
		wikidataId: 'Q694817',
		side: 'confederacy',
		summary:
			'A devastating Union frontal assault on Marye’s Heights cost thousands of lives and humiliated Burnside’s army.'
	},
	{
		id: 'chancellorsville',
		name: 'Battle of Chancellorsville',
		lon: -77.6553,
		lat: 38.3119,
		from: '1863-04-30',
		to: '1863-05-06',
		wikidataId: 'Q212898',
		side: 'confederacy',
		summary:
			'Lee’s audacious victory against a larger Union army — his greatest gamble, won at the cost of Stonewall Jackson.'
	},
	{
		id: 'gettysburg',
		name: 'Battle of Gettysburg',
		lon: -77.2311,
		lat: 39.8309,
		from: '1863-07-01',
		to: '1863-07-03',
		wikidataId: 'Q151865',
		side: 'union',
		summary:
			'The war’s largest battle and the high-water mark of the Confederacy; Lee’s invasion of Pennsylvania was repulsed.'
	},
	{
		id: 'vicksburg',
		name: 'Siege of Vicksburg',
		lon: -90.885,
		lat: 32.3526,
		from: '1863-05-18',
		to: '1863-07-04',
		wikidataId: 'Q578249',
		side: 'union',
		summary:
			'Grant’s siege split the Confederacy, opening the Mississippi and delivering the war’s decisive Western victory.'
	},
	{
		id: 'chattanooga',
		name: 'Battle of Chattanooga',
		lon: -85.3097,
		lat: 35.0456,
		from: '1863-11-23',
		to: '1863-11-25',
		wikidataId: 'Q2062208',
		side: 'union',
		summary:
			'Union forces stormed Missionary Ridge, breaking the Confederate siege and opening the road to Atlanta.'
	},
	{
		id: 'wilderness',
		name: 'Battle of the Wilderness',
		lon: -77.7556,
		lat: 38.315,
		from: '1864-05-05',
		to: '1864-05-07',
		wikidataId: 'Q1190134',
		side: 'union',
		summary:
			'The first clash of Grant’s Overland campaign — a brutal forest battle that ended not in retreat but in continued advance.'
	},
	{
		id: 'spotsylvania',
		name: 'Battle of Spotsylvania Court House',
		lon: -77.59,
		lat: 38.1977,
		from: '1864-05-08',
		to: '1864-05-21',
		wikidataId: 'Q2108913',
		side: 'union',
		summary:
			'Two weeks of trench-like fighting, including the horrific fighting at the “Bloody Angle.”'
	},
	{
		id: 'cold-harbor',
		name: 'Battle of Cold Harbor',
		lon: -77.29,
		lat: 37.5869,
		from: '1864-05-31',
		to: '1864-06-12',
		wikidataId: 'Q1513981',
		side: 'confederacy',
		summary:
			'A frontal Union assault was slaughtered in minutes — Grant later called it his worst mistake of the war.'
	},
	{
		id: 'petersburg',
		name: 'Siege of Petersburg',
		lon: -77.4044,
		lat: 37.2279,
		from: '1864-06-15',
		to: '1865-04-02',
		wikidataId: 'Q1551639',
		side: 'union',
		summary:
			'A ten-month siege that pinned Lee’s army to Richmond and ended with the fall of the Confederate capital.'
	},
	{
		id: 'atlanta',
		name: 'Battle of Atlanta',
		lon: -84.388,
		lat: 33.749,
		from: '1864-07-22',
		to: '1864-07-22',
		wikidataId: 'Q1538272',
		side: 'union',
		summary:
			'Sherman’s capture of Atlanta secured Lincoln’s re-election and broke Confederate morale.'
	},
	{
		id: 'nashville',
		name: 'Battle of Nashville',
		lon: -86.7816,
		lat: 36.1627,
		from: '1864-12-15',
		to: '1864-12-16',
		wikidataId: 'Q2349339',
		side: 'union',
		summary:
			'The crushing Union victory that effectively destroyed the Confederate Army of Tennessee.'
	},
	{
		id: 'appomattox',
		name: 'Battle of Appomattox Court House',
		lon: -78.7982,
		lat: 37.3775,
		from: '1865-04-09',
		to: '1865-04-09',
		wikidataId: 'Q47949',
		side: 'union',
		summary:
			'The final engagement of Lee’s army — his surrender to Grant ended major fighting in the East.'
	}
];

function buildBattle(spec: BattleSpec): MapEntity {
	return {
		id: `battle-cw-${spec.id}`,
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

export const CURATED_CIVIL_WAR_BATTLES: MapEntity[] = BATTLE_SPECS.map(buildBattle);
