import { describe, expect, it, beforeEach } from 'vitest';
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import {
	decodeAtlasSnapshot,
	eraForSnapshotDate,
	expandCompactGeometry,
	type CompactPolity
} from './borderAtlasSchema.js';
import {
	__resetAtlasForTest,
	__setAtlasSnapshotForTest,
	getAtlasBorderData,
	hasAtlasSnapshot,
	isBorderAtlasReady
} from './borderAtlas.js';
import { borderSnapshotSchema } from '$lib/schemas/data.js';

describe('borderAtlasSchema', () => {
	it('decodes compact geometry to valid GeoJSON', () => {
		const polities: CompactPolity[] = [
			[
				'polity:US',
				'US',
				'United States',
				[
					'P',
					[
						[
							[-120, 35],
							[-80, 35],
							[-80, 45],
							[-120, 45],
							[-120, 35]
						]
					]
				]
			]
		];

		const fc = decodeAtlasSnapshot('2024-01-01', polities);
		expect(fc.features).toHaveLength(1);
		expect(fc.features[0].geometry.type).toBe('Polygon');
		expect(fc.features[0].properties?.fillColor).toBeTruthy();
		expect(fc.features[0].properties?.name).toBe('United States');
	});

	it('eraForSnapshotDate assigns correct chunks', () => {
		expect(eraForSnapshotDate('1750-01-01')).toBe('1600-1799');
		expect(eraForSnapshotDate('1862-01-01')).toBe('1800-1899');
		expect(eraForSnapshotDate('1914-01-01')).toBe('1900-1949');
		expect(eraForSnapshotDate('2024-01-01')).toBe('1950+');
	});

	it('expandCompactGeometry round-trips polygon types', () => {
		const geom = expandCompactGeometry([
			'P',
			[
				[
					[0, 0],
					[1, 0],
					[1, 1],
					[0, 0]
				]
			]
		]);
		expect(geom.type).toBe('Polygon');
	});
});

describe('borderAtlas runtime', () => {
	beforeEach(() => {
		__resetAtlasForTest();
	});

	it('getAtlasBorderData returns synchronously from injected data', () => {
		const polities: CompactPolity[] = [
			['polity:FR', 'FR', 'France', ['P', [[[2, 48], [3, 48], [3, 49], [2, 48]]]]]
		];
		__setAtlasSnapshotForTest('1914-01-01', polities);
		expect(isBorderAtlasReady()).toBe(true);
		expect(hasAtlasSnapshot('1914-01-01')).toBe(true);

		const times: number[] = [];
		for (let i = 0; i < 100; i++) {
			const start = performance.now();
			const fc = getAtlasBorderData('1914-01-01');
			times.push(performance.now() - start);
			expect(fc?.features.length).toBe(1);
		}
		times.sort((a, b) => a - b);
		expect(times[95]).toBeLessThan(10);
	});
});

describe('atlas artifact completeness', () => {
	const atlasDir = join(process.cwd(), 'static/data/borders-atlas');
	const bordersDir = join(process.cwd(), 'static/data/borders');

	it('every full snapshot date exists in generated atlas chunks', () => {
		expect(existsSync(atlasDir)).toBe(true);

		const borderDates = readdirSync(bordersDir)
			.filter((f) => f.endsWith('.json'))
			.map((f) => f.replace('.json', ''));

		const atlasDates = new Set<string>();
		let totalBytes = 0;
		for (const file of readdirSync(atlasDir).filter((f) => f.endsWith('.json'))) {
			totalBytes += statSync(join(atlasDir, file)).size;
			const chunk = JSON.parse(readFileSync(join(atlasDir, file), 'utf8')) as {
				dates: string[];
			};
			for (const date of chunk.dates) atlasDates.add(date);
		}

		for (const date of borderDates) {
			expect(atlasDates.has(date), `missing atlas entry for ${date}`).toBe(true);
		}

		expect(totalBytes).toBeLessThan(20 * 1024 * 1024);

		const fullPath = join(bordersDir, '1862-01-01.json');
		const full = borderSnapshotSchema.parse(JSON.parse(readFileSync(fullPath, 'utf8')));
		const atlasChunk = JSON.parse(
			readFileSync(join(atlasDir, '1800-1899.json'), 'utf8')
		) as { snapshots: Record<string, CompactPolity[]> };
		const compactBytes = Buffer.byteLength(JSON.stringify(atlasChunk.snapshots['1862-01-01']));
		expect(compactBytes).toBeLessThan(statSync(fullPath).size * 0.05);
	});
});
