/**
 * WW2 front-line snapshots — simplified schematic lines, not survey-grade.
 *
 * Western Front: Channel coast through northern France / Low Countries to the Alps.
 * Eastern Front: Baltic–Black Sea line shifting with Barbarossa, Stalingrad, and Bagration.
 * Italian Front: Alpine–Apennine line from the Gustav Line through the Gothic Line.
 * North African Front: Libyan–Egyptian desert axis, then Tunisia.
 */
import type { MapEntity } from '../../src/lib/types/data.js';

const WAR_ID = 'war-ww2';
const ALLIES_COLOR = '#5b8def';
const AXIS_COLOR = '#e07040';

interface FrontSpec {
	id: string;
	side: 'allies' | 'axis';
	from: string;
	to: string;
	/** Front line coordinates [lon, lat]. */
	line: [number, number][];
	label: string;
	summary: string;
}

const FRONT_SPECS: FrontSpec[] = [
	// —— Western Front ——
	{
		id: 'ww2-west-1940-06',
		side: 'axis',
		from: '1940-06-22',
		to: '1941-06-21',
		line: [
			[-1.5, 49.5],
			[0.5, 49.0],
			[2.0, 47.5],
			[3.5, 46.0],
			[5.0, 45.0],
			[6.5, 44.0],
			[7.5, 43.8]
		],
		label: 'Western Front — armistice / occupation (1940)',
		summary:
			'After the Fall of France the demarcation line split occupied northern France from Vichy; the Channel and Atlantic coasts were under German control.'
	},
	{
		id: 'ww2-west-1944-06',
		side: 'allies',
		from: '1944-06-06',
		to: '1944-08-24',
		line: [
			[-1.5, 49.4],
			[-0.5, 49.2],
			[0.5, 49.0],
			[1.5, 48.8],
			[2.2, 48.5]
		],
		label: 'Western Front — Normandy bridgehead (Jun–Aug 1944)',
		summary:
			'Allied forces expanded the Normandy lodgement before the breakout toward Paris and the Seine.'
	},
	{
		id: 'ww2-west-1944-12',
		side: 'allies',
		from: '1944-08-25',
		to: '1944-12-15',
		line: [
			[2.5, 51.0],
			[4.0, 50.5],
			[5.5, 49.5],
			[6.5, 48.5],
			[7.5, 47.5],
			[7.8, 47.0]
		],
		label: 'Western Front — approaches to the Rhine (late 1944)',
		summary:
			'Allied armies reached the German frontier; the Ardennes counteroffensive briefly bent the line in December 1944.'
	},
	{
		id: 'ww2-west-1945-03',
		side: 'allies',
		from: '1944-12-16',
		to: '1945-05-08',
		line: [
			[6.0, 53.0],
			[7.5, 52.0],
			[8.5, 51.0],
			[9.5, 50.0],
			[10.5, 49.0],
			[11.5, 48.0],
			[12.5, 47.5]
		],
		label: 'Western Front — advance into Germany (1945)',
		summary:
			'After Remagen and the Ruhr encirclement, Allied forces drove deep into Germany toward the Elbe and Austria.'
	},

	// —— Eastern Front ——
	{
		id: 'ww2-east-1941-07',
		side: 'axis',
		from: '1941-06-22',
		to: '1941-09-30',
		line: [
			[27.0, 58.0],
			[28.0, 56.0],
			[29.0, 54.0],
			[30.0, 52.0],
			[31.0, 50.0],
			[32.0, 48.0],
			[33.0, 46.0]
		],
		label: 'Eastern Front — Barbarossa advance (summer 1941)',
		summary:
			'Operation Barbarossa drove Axis armies deep into the western USSR along the Baltic–Black Sea axis.'
	},
	{
		id: 'ww2-east-1941-12',
		side: 'axis',
		from: '1941-10-01',
		to: '1942-06-27',
		line: [
			[30.0, 60.0],
			[32.0, 57.0],
			[35.0, 55.0],
			[36.5, 54.0],
			[37.5, 52.0],
			[38.0, 50.0],
			[39.0, 48.0],
			[40.0, 46.0]
		],
		label: 'Eastern Front — approaches to Moscow (1941–42)',
		summary:
			'German Army Group Centre reached the outskirts of Moscow before the Soviet winter counteroffensive.'
	},
	{
		id: 'ww2-east-1942-11',
		side: 'axis',
		from: '1942-06-28',
		to: '1943-02-02',
		line: [
			[30.0, 60.0],
			[32.0, 57.0],
			[35.0, 54.0],
			[38.0, 51.0],
			[42.0, 49.0],
			[44.5, 48.7],
			[45.0, 47.0],
			[44.0, 45.0]
		],
		label: 'Eastern Front — Stalingrad (1942–43)',
		summary:
			'Case Blue carried Axis forces to the Volga at Stalingrad; the Soviet encirclement ended in February 1943.'
	},
	{
		id: 'ww2-east-1943-08',
		side: 'allies',
		from: '1943-02-03',
		to: '1943-12-31',
		line: [
			[30.0, 60.0],
			[31.0, 57.0],
			[32.0, 54.0],
			[34.0, 52.0],
			[35.0, 50.0],
			[36.0, 48.0],
			[37.0, 46.0]
		],
		label: 'Eastern Front — post-Kursk (1943)',
		summary:
			'After Kursk the Red Army seized the strategic initiative, pushing Axis forces west through Ukraine.'
	},
	{
		id: 'ww2-east-1944-07',
		side: 'allies',
		from: '1944-01-01',
		to: '1944-12-31',
		line: [
			[24.0, 60.0],
			[25.0, 57.0],
			[26.0, 54.0],
			[27.0, 52.0],
			[28.0, 50.0],
			[29.0, 48.0],
			[30.0, 46.0]
		],
		label: 'Eastern Front — Bagration / Poland (1944)',
		summary:
			'Operation Bagration destroyed Army Group Centre; Soviet forces reached the Vistula and the Balkans.'
	},
	{
		id: 'ww2-east-1945-04',
		side: 'allies',
		from: '1945-01-01',
		to: '1945-05-08',
		line: [
			[14.0, 54.0],
			[14.5, 52.5],
			[13.5, 52.0],
			[13.0, 51.0],
			[14.0, 50.0],
			[15.0, 49.0],
			[16.0, 48.0]
		],
		label: 'Eastern Front — Berlin / Prague (1945)',
		summary:
			'Soviet armies closed on Berlin and Prague; Germany’s eastern front collapsed in spring 1945.'
	},

	// —— Italian Front ——
	{
		id: 'ww2-italy-1943-10',
		side: 'allies',
		from: '1943-09-08',
		to: '1944-05-17',
		line: [
			[13.5, 41.5],
			[14.0, 41.4],
			[14.5, 41.3],
			[15.0, 41.2],
			[15.5, 41.4]
		],
		label: 'Italian Front — Gustav Line (1943–44)',
		summary:
			'After the armistice, Allied forces stalled against the Gustav Line anchored on Monte Cassino.'
	},
	{
		id: 'ww2-italy-1944-09',
		side: 'allies',
		from: '1944-05-18',
		to: '1945-04-08',
		line: [
			[10.0, 44.2],
			[11.0, 44.1],
			[12.0, 44.0],
			[13.0, 44.1],
			[14.0, 44.2]
		],
		label: 'Italian Front — Gothic Line (1944–45)',
		summary:
			'Rome fell in June 1944; the Gothic Line across the northern Apennines held until the final spring offensive.'
	},
	{
		id: 'ww2-italy-1945-04',
		side: 'allies',
		from: '1945-04-09',
		to: '1945-05-08',
		line: [
			[9.0, 45.5],
			[10.5, 45.4],
			[11.5, 45.5],
			[12.5, 45.6],
			[13.5, 45.7]
		],
		label: 'Italian Front — Po Valley (Apr 1945)',
		summary:
			'The Allied spring offensive broke into the Po Valley; German forces in Italy surrendered in early May.'
	},

	// —— North African Front ——
	{
		id: 'ww2-na-1941',
		side: 'axis',
		from: '1941-03-01',
		to: '1942-06-30',
		line: [
			[24.0, 32.0],
			[24.5, 31.5],
			[25.0, 31.0],
			[25.5, 30.5]
		],
		label: 'North African Front — Cyrenaica / Egypt (1941–42)',
		summary:
			'Rommel’s Afrika Korps and Commonwealth forces traded Cyrenaica; the front hovered near the Egyptian frontier.'
	},
	{
		id: 'ww2-na-1942-11',
		side: 'allies',
		from: '1942-07-01',
		to: '1942-11-07',
		line: [
			[28.0, 31.2],
			[28.5, 30.8],
			[29.0, 30.5],
			[29.5, 30.2]
		],
		label: 'North African Front — El Alamein (1942)',
		summary:
			'The Second Battle of El Alamein halted the Axis drive on Alexandria and began the westward retreat.'
	},
	{
		id: 'ww2-na-1943',
		side: 'allies',
		from: '1942-11-08',
		to: '1943-05-13',
		line: [
			[9.5, 37.0],
			[10.0, 36.5],
			[10.5, 36.0],
			[11.0, 35.5]
		],
		label: 'North African Front — Tunisia (1942–43)',
		summary:
			'Torch landings and Eighth Army converged on Tunisia; Axis forces in Africa surrendered in May 1943.'
	}
];

function buildFront(spec: FrontSpec): MapEntity {
	const mid = spec.line[Math.floor(spec.line.length / 2)];

	return {
		id: `front-${spec.id}`,
		type: 'front',
		name: spec.label,
		position: { lon: mid[0], lat: mid[1] },
		geometry: { type: 'LineString', coordinates: spec.line },
		validFrom: spec.from,
		validTo: spec.to,
		card: {
			title: spec.label,
			summary: spec.summary,
			dateLabel: `${spec.from} – ${spec.to}`,
			warId: WAR_ID,
			side: spec.side,
			color: spec.side === 'allies' ? ALLIES_COLOR : AXIS_COLOR
		}
	};
}

export const CURATED_WW2_FRONTS: MapEntity[] = FRONT_SPECS.map(buildFront);
