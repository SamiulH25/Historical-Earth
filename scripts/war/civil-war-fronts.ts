import type { MapEntity } from '../../src/lib/types/data.js';

const WAR_ID = 'war-us-civil-war';
const UNION_COLOR = '#5b8def';
const CONFEDERACY_COLOR = '#d45b5b';

interface FrontSpec {
	id: string;
	side: 'union' | 'confederacy';
	from: string;
	to: string;
	/** Eastern theater front line (approx), from the Appalachians to the Atlantic. */
	east: [number, number][];
	/** Western theater front line (approx), along the Mississippi/Ohio axis. */
	west?: [number, number][];
	label: string;
	summary: string;
}

const FRONT_SPECS: FrontSpec[] = [
	{
		id: 'cw-front-1861-q4',
		side: 'confederacy',
		from: '1861-07-01',
		to: '1862-01-31',
		east: [
			[-82.8, 36.7],
			[-80.5, 37.4],
			[-77.6, 38.8],
			[-77.3, 38.4],
			[-76.5, 37.1]
		],
		west: [
			[-89.2, 36.9],
			[-88.3, 35.2],
			[-87.9, 34.6],
			[-86.6, 33.8]
		],
		label: 'Front line — late 1861',
		summary:
			'After Bull Run, the front stabilized along northern Virginia and the upper Mississippi, with both sides building up for 1862.'
	},
	{
		id: 'cw-front-1862-q2',
		side: 'confederacy',
		from: '1862-02-01',
		to: '1862-06-30',
		east: [
			[-82.8, 36.7],
			[-80.5, 37.4],
			[-78.5, 38.3],
			[-77.4, 37.6],
			[-76.8, 37.1]
		],
		west: [
			[-89.0, 36.4],
			[-88.7, 35.1],
			[-88.0, 34.6],
			[-85.6, 33.0]
		],
		label: 'Front line — spring 1862',
		summary:
			'Union offensives in the West (Fort Henry, Donelson, Shiloh) pushed the front deep into Tennessee while McClellan’s Peninsula campaign pressed toward Richmond.'
	},
	{
		id: 'cw-front-1862-q4',
		side: 'confederacy',
		from: '1862-07-01',
		to: '1863-03-31',
		east: [
			[-82.6, 36.8],
			[-80.4, 37.5],
			[-77.8, 38.7],
			[-77.4, 38.3],
			[-76.6, 37.0]
		],
		west: [
			[-89.3, 36.0],
			[-88.6, 34.9],
			[-87.9, 34.4],
			[-85.9, 33.2]
		],
		label: 'Front line — fall 1862',
		summary:
			'After Antietam and the Union repulse at Fredericksburg, the eastern front returned to the Rappahannock while the West settled along Tennessee.'
	},
	{
		id: 'cw-front-1863-q3',
		side: 'union',
		from: '1863-04-01',
		to: '1863-10-31',
		east: [
			[-82.6, 36.8],
			[-80.6, 37.4],
			[-78.2, 38.5],
			[-77.5, 38.4],
			[-76.7, 37.1]
		],
		west: [
			[-90.5, 32.5],
			[-89.8, 32.9],
			[-88.9, 34.2],
			[-86.8, 33.5]
		],
		label: 'Front line — summer 1863',
		summary:
			'Vicksburg opened the Mississippi and Chattanooga fell to Union armies, splitting the Confederacy and setting up the 1864 campaigns.'
	},
	{
		id: 'cw-front-1864-q2',
		side: 'union',
		from: '1863-11-01',
		to: '1864-06-30',
		east: [
			[-83.5, 36.2],
			[-80.8, 37.2],
			[-78.4, 38.4],
			[-77.5, 38.2],
			[-76.7, 37.2]
		],
		west: [
			[-90.0, 31.9],
			[-89.4, 33.2],
			[-87.6, 33.9],
			[-85.9, 33.9]
		],
		label: 'Front line — spring 1864',
		summary:
			'Grant’s Overland campaign and Sherman’s Atlanta campaign ground forward through Virginia and Georgia.'
	},
	{
		id: 'cw-front-1864-q4',
		side: 'union',
		from: '1864-07-01',
		to: '1864-12-31',
		east: [
			[-82.2, 36.9],
			[-80.9, 37.3],
			[-78.6, 38.1],
			[-77.9, 37.5],
			[-77.4, 37.4],
			[-77.2, 37.2]
		],
		west: [
			[-88.4, 32.1],
			[-87.4, 33.2],
			[-86.2, 33.8],
			[-84.4, 33.7]
		],
		label: 'Front line — late 1864',
		summary:
			'Atlanta fell and Sherman marched to the sea while Grant pinned Lee at Petersburg through the winter.'
	},
	{
		id: 'cw-front-1865-q1',
		side: 'union',
		from: '1865-01-01',
		to: '1865-05-26',
		east: [
			[-81.6, 37.5],
			[-80.4, 37.8],
			[-78.9, 37.6],
			[-78.5, 37.4],
			[-77.6, 37.3],
			[-77.3, 37.2]
		],
		west: [
			[-87.3, 32.2],
			[-86.5, 33.2],
			[-85.5, 33.9],
			[-84.0, 33.9]
		],
		label: 'Front line — final months',
		summary:
			'Richmond and Petersburg fell in April; Lee surrendered at Appomattox and remaining Confederate forces laid down arms by late May.'
	}
];

function buildFront(spec: FrontSpec): MapEntity {
	const lines = [spec.east, spec.west].filter(Boolean) as [number, number][][];
	const geometry =
		lines.length === 1
			? { type: 'LineString' as const, coordinates: lines[0] }
			: { type: 'MultiLineString' as const, coordinates: lines };

	const mid = spec.east[Math.floor(spec.east.length / 2)];

	return {
		id: `front-${spec.id}`,
		type: 'front',
		name: spec.label,
		position: { lon: mid[0], lat: mid[1] },
		geometry,
		validFrom: spec.from,
		validTo: spec.to,
		card: {
			title: spec.label,
			summary: spec.summary,
			dateLabel: `${spec.from} – ${spec.to}`,
			warId: WAR_ID,
			side: spec.side,
			color: spec.side === 'union' ? UNION_COLOR : CONFEDERACY_COLOR
		}
	};
}

export const CURATED_CIVIL_WAR_FRONTS: MapEntity[] = FRONT_SPECS.map(buildFront);
