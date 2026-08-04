/**
 * WW1 front-line snapshots — simplified schematic lines, not survey-grade.
 *
 * Western Front: single LineString per slice from the North Sea (~Nieuwpoort) to the
 * Swiss border, approximating the trench line. Salients (Ypres, Verdun, Somme) are
 * smoothed; the Hindenburg Line pullback (1917) is shown as a modest westward shift.
 *
 * Eastern Front: three coarse snapshots from the Baltic to the Carpathians. The fluid
 * 1914–1917 Eastern Front is reduced to representative positions; Romania’s 1916 entry
 * and the 1917 revolutions are not modeled as separate slices.
 */
import type { MapEntity } from '../../src/lib/types/data.js';

const WAR_ID = 'war-ww1';
const ALLIES_COLOR = '#5b8def';
const CENTRAL_POWERS_COLOR = '#e07040';

interface FrontSpec {
	id: string;
	side: 'allies' | 'central-powers';
	from: string;
	to: string;
	/** Front line coordinates [lon, lat], north to south or west to east as noted. */
	line: [number, number][];
	label: string;
	summary: string;
}

const FRONT_SPECS: FrontSpec[] = [
	// —— Western Front ——
	{
		id: 'ww1-west-1914-09',
		side: 'central-powers',
		from: '1914-09-15',
		to: '1914-12-31',
		line: [
			[2.5, 51.0],
			[2.9, 50.85],
			[3.2, 50.4],
			[3.0, 49.9],
			[4.0, 49.3],
			[5.4, 49.15],
			[6.0, 48.5],
			[7.0, 47.5]
		],
		label: 'Western Front — post-Marne line (1914)',
		summary:
			'After the First Battle of the Marne, the German advance stalled; both sides dug in from the Channel to Switzerland.'
	},
	{
		id: 'ww1-west-1915',
		side: 'central-powers',
		from: '1915-01-01',
		to: '1915-12-31',
		line: [
			[2.5, 51.0],
			[2.85, 50.88],
			[3.1, 50.35],
			[2.95, 49.85],
			[4.1, 49.25],
			[5.35, 49.1],
			[5.9, 48.4],
			[7.0, 47.5]
		],
		label: 'Western Front — 1915',
		summary:
			'Little territorial change on the Western Front in 1915; both sides launched costly offensives at Ypres, Artois, and Champagne.'
	},
	{
		id: 'ww1-west-1916',
		side: 'central-powers',
		from: '1916-01-01',
		to: '1916-12-31',
		line: [
			[2.5, 51.0],
			[2.88, 50.9],
			[3.05, 50.3],
			[2.7, 50.0],
			[4.0, 49.2],
			[5.38, 49.12],
			[5.85, 48.35],
			[7.0, 47.5]
		],
		label: 'Western Front — 1916',
		summary:
			'Verdun and the Somme consumed millions of casualties; the front line shifted only slightly despite months of fighting.'
	},
	{
		id: 'ww1-west-1917',
		side: 'central-powers',
		from: '1917-01-01',
		to: '1917-12-31',
		line: [
			[2.5, 51.0],
			[2.9, 50.92],
			[3.15, 50.5],
			[3.05, 50.0],
			[3.5, 49.5],
			[5.0, 49.0],
			[5.7, 48.3],
			[7.0, 47.5]
		],
		label: 'Western Front — Hindenburg Line (1917)',
		summary:
			'Germany withdrew to the prepared Siegfriedstellung (Hindenburg Line), straightening the front and shortening the defensive line.'
	},
	{
		id: 'ww1-west-1918-03',
		side: 'central-powers',
		from: '1918-01-01',
		to: '1918-03-20',
		line: [
			[2.5, 51.0],
			[2.9, 50.92],
			[3.15, 50.5],
			[3.05, 50.0],
			[3.5, 49.5],
			[5.0, 49.0],
			[5.7, 48.3],
			[7.0, 47.5]
		],
		label: 'Western Front — pre-Spring Offensive (Mar 1918)',
		summary:
			'Germany massed divisions for Operation Michael, the first of the 1918 Spring Offensives, along a still-intact Hindenburg Line.'
	},
	{
		id: 'ww1-west-1918-07',
		side: 'allies',
		from: '1918-03-21',
		to: '1918-07-31',
		line: [
			[2.5, 51.0],
			[2.75, 50.7],
			[3.0, 50.2],
			[3.3, 49.7],
			[3.8, 49.3],
			[4.5, 49.0],
			[5.5, 48.5],
			[7.0, 47.5]
		],
		label: 'Western Front — post-Spring Offensive (Jul 1918)',
		summary:
			'German Spring Offensives pushed the line westward but failed to break through; Allied reserves and American troops stemmed the tide.'
	},
	{
		id: 'ww1-west-1918-11',
		side: 'allies',
		from: '1918-08-01',
		to: '1918-11-11',
		line: [
			[2.5, 51.0],
			[3.0, 50.85],
			[3.5, 50.4],
			[4.0, 50.0],
			[4.8, 49.5],
			[5.5, 49.0],
			[6.2, 48.5],
			[7.0, 47.5]
		],
		label: 'Western Front — armistice line (Nov 1918)',
		summary:
			'The Hundred Days Offensive drove the Germans back; the armistice took effect with Allied forces deep inside former German-held territory.'
	},
	// —— Eastern Front ——
	{
		id: 'ww1-east-1914',
		side: 'central-powers',
		from: '1914-09-01',
		to: '1914-12-31',
		line: [
			[20.5, 57.0],
			[21.0, 54.5],
			[22.0, 52.5],
			[23.5, 50.5],
			[25.0, 49.0],
			[26.5, 47.5]
		],
		label: 'Eastern Front — late 1914',
		summary:
			'After Tannenberg and the First Battle of the Masurian Lakes, German and Austro-Hungarian forces held Galicia and Poland.'
	},
	{
		id: 'ww1-east-1915',
		side: 'central-powers',
		from: '1915-05-01',
		to: '1915-12-31',
		line: [
			[21.0, 57.5],
			[22.0, 55.0],
			[23.0, 53.0],
			[24.5, 51.0],
			[25.5, 49.5],
			[27.0, 47.0]
		],
		label: 'Eastern Front — post-Gorlice-Tarnów (1915)',
		summary:
			'The Gorlice–Tarnów offensive broke Russian lines; Central Powers advanced deep into Russian Poland and Galicia.'
	},
	{
		id: 'ww1-east-1917',
		side: 'central-powers',
		from: '1917-01-01',
		to: '1918-03-02',
		line: [
			[24.0, 58.0],
			[25.0, 56.0],
			[27.0, 54.0],
			[30.0, 52.0],
			[32.0, 50.0],
			[34.0, 48.0]
		],
		label: 'Eastern Front — pre-Brest-Litovsk (1917)',
		summary:
			'Russia’s 1917 collapse and the Brest-Litovsk negotiations left vast Eastern territories under German and Austro-Hungarian occupation.'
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
			color: spec.side === 'allies' ? ALLIES_COLOR : CENTRAL_POWERS_COLOR
		}
	};
}

export const CURATED_WW1_FRONTS: MapEntity[] = FRONT_SPECS.map(buildFront);
