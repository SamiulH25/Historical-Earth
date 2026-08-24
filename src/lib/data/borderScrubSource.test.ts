import { describe, expect, it, beforeEach, vi } from 'vitest';
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { ATLAS_ERAS, eraForSnapshotDate, type ScrubIndexFile } from './borderAtlasSchema.js';

vi.mock('$lib/data/store', () => ({
	queryBorderSnapshotDateForDate: (activeDate: string) => activeDate
}));

import {
	__resetScrubSourceForTest,
	__setScrubIndexForTest,
	getSnapshotDateForIndex,
	getSnapshotIndexForDate,
	isBorderScrubSourceReady
} from './borderScrubSource.js';

describe('borderScrubSource index mapping', () => {
	beforeEach(() => {
		__resetScrubSourceForTest();
	});

	it('maps active dates to contiguous snapshot indices', () => {
		const index: ScrubIndexFile = {
			dates: ['1600-01-01', '1862-01-01', '1914-01-01'],
			dateToIndex: {
				'1600-01-01': 0,
				'1862-01-01': 1,
				'1914-01-01': 2
			},
			eraRanges: {
				'1000-1599': [0, 0],
				'1600-1799': [0, 0],
				'1800-1899': [1, 1],
				'1900-1949': [2, 2],
				'1950+': [2, 2]
			},
			eras: [...ATLAS_ERAS]
		};
		__setScrubIndexForTest(index);
		expect(isBorderScrubSourceReady()).toBe(true);
		expect(getSnapshotIndexForDate('1862-01-01')).toBe(1);
		expect(getSnapshotDateForIndex(2)).toBe('1914-01-01');
	});
});

describe('scrub artifact completeness', () => {
	const scrubDir = join(process.cwd(), 'static/data/borders-scrub');
	const bordersDir = join(process.cwd(), 'static/data/borders');

	it('every full snapshot date exists in scrub index and era GeoJSON', () => {
		expect(existsSync(scrubDir)).toBe(true);

		const borderDates = readdirSync(bordersDir)
			.filter((f) => f.endsWith('.json'))
			.map((f) => f.replace('.json', ''))
			.sort();

		const index = JSON.parse(
			readFileSync(join(scrubDir, 'index.json'), 'utf8')
		) as ScrubIndexFile;

		expect(index.dates).toHaveLength(borderDates.length);
		for (const date of borderDates) {
			expect(index.dateToIndex[date]).toBeTypeOf('number');
		}

		const indicesByEra = new Map<string, Set<number>>();
		for (const era of ATLAS_ERAS) indicesByEra.set(era, new Set());

		let totalBytes = statSync(join(scrubDir, 'index.json')).size;
		for (const era of ATLAS_ERAS) {
			const path = join(scrubDir, `${era}.geojson`);
			totalBytes += statSync(path).size;
			const fc = JSON.parse(readFileSync(path, 'utf8')) as {
				features: Array<{ properties: { si: number; fillColor: string; name: string } }>;
			};
			expect(fc.features.length).toBeGreaterThan(0);
			for (const feature of fc.features) {
				expect(feature.properties.fillColor).toBeTruthy();
				expect(feature.properties.name).toBeTruthy();
				indicesByEra.get(era)!.add(feature.properties.si);
			}
		}

		for (const date of borderDates) {
			const idx = index.dateToIndex[date];
			const era = eraForSnapshotDate(date);
			expect(indicesByEra.get(era)?.has(idx), `${date} missing from ${era}`).toBe(true);
		}

		expect(totalBytes).toBeLessThan(40 * 1024 * 1024);
	});
});
