import { describe, it, expect } from 'vitest';
import type { MapEntity } from '../../src/lib/types/data.js';
import {
	conflictToBattleEntity,
	dedupeBattles,
	importWarAtlasConflicts,
	type WarAtlasConflict
} from './import-waratlas.js';

const CONFIG = {
	warId: 'us-civil-war',
	startYear: 1861,
	endYear: 1865,
	bbox: [-99, 23, -73, 44],
	warEntityId: 'war-us-civil-war'
};

function conflict(overrides: Partial<WarAtlasConflict>): WarAtlasConflict {
	return {
		id: 'battle-of-test',
		name: 'Battle of Test',
		startYear: 1862,
		endYear: 1862,
		coordinates: [-85.0, 35.0],
		countries: ['United States', 'Confederate States of America'],
		wikipediaUrl: 'https://en.wikipedia.org/wiki/Battle_of_Test',
		importance: 2,
		description: 'A test battle.',
		...overrides
	};
}

describe('waratlas import', () => {
	describe('conflictToBattleEntity', () => {
		it('maps an in-window conflict to a battle entity', () => {
			const entity = conflictToBattleEntity(conflict({}), CONFIG);
			expect(entity).not.toBeNull();
			expect(entity).toMatchObject({
				type: 'battle',
				id: 'battle-waratlas-battle-of-test',
				validFrom: '1862-01-01',
				validTo: '1862-12-31',
				position: { lon: -85.0, lat: 35.0 }
			});
			expect(entity?.card.warId).toBe('war-us-civil-war');
		});

		it('skips conflicts outside the window', () => {
			expect(conflictToBattleEntity(conflict({ startYear: 1860 }), CONFIG)).toBeNull();
			expect(conflictToBattleEntity(conflict({ endYear: 1866 }), CONFIG)).toBeNull();
		});

		it('skips conflicts outside the bbox', () => {
			expect(conflictToBattleEntity(conflict({ coordinates: [-50, 10] }), CONFIG)).toBeNull();
		});

		it('skips the war container itself', () => {
			expect(
				conflictToBattleEntity(conflict({ id: 'us-civil-war', name: 'American Civil War' }), CONFIG)
			).toBeNull();
		});

		it('skips conflicts with no coordinates', () => {
			expect(conflictToBattleEntity(conflict({ coordinates: null }), CONFIG)).toBeNull();
		});
	});

	describe('importWarAtlasConflicts', () => {
		it('imports all in-window conflicts', () => {
			const result = importWarAtlasConflicts(
				[
					conflict({ id: 'a', name: 'Battle of A', coordinates: [-85, 35] }),
					conflict({ id: 'b', name: 'Battle of B', startYear: 1864, endYear: 1864, coordinates: [-80, 32] }),
					conflict({ id: 'c', name: 'Battle of C', startYear: 1900, endYear: 1900 })
				],
				CONFIG
			);
			expect(result).toHaveLength(2);
			expect(result.map((r) => r.entity.name)).toEqual(['Battle of A', 'Battle of B']);
		});

		it('skips the war container even when in window', () => {
			const result = importWarAtlasConflicts(
				[
					conflict({ id: 'us-civil-war', name: 'American Civil War', coordinates: [-84, 33] }),
					conflict({ id: 'real-battle', name: 'Battle of Real', coordinates: [-85, 35] })
				],
				CONFIG
			);
			expect(result.map((r) => r.entity.id)).toEqual(['battle-waratlas-real-battle']);
		});
	});

	describe('dedupeBattles', () => {
		it('removes imported battles matching a curated battle by name + year', () => {
			const curated: MapEntity[] = [
				{
					id: 'battle-cw-gettysburg',
					type: 'battle',
					name: 'Battle of Gettysburg',
					position: { lon: -77.23, lat: 39.83 },
					validFrom: '1863-07-01',
					validTo: '1863-07-03',
					card: { title: 'Battle of Gettysburg', summary: '', dateLabel: '' }
				}
			];
			const imported: MapEntity[] = [
				{
					id: 'battle-waratlas-gettysburg',
					type: 'battle',
					name: 'Battle of Gettysburg',
					position: { lon: -77.2, lat: 39.8 },
					validFrom: '1863-01-01',
					validTo: '1863-12-31',
					card: { title: 'Battle of Gettysburg', summary: '', dateLabel: '' }
				}
			];
			expect(dedupeBattles(imported, curated)).toHaveLength(0);
		});

		it('keeps imported battles that differ by year', () => {
			const curated: MapEntity[] = [
				{
					id: 'battle-cw-fredericksburg',
					type: 'battle',
					name: 'Battle of Fredericksburg',
					position: { lon: -77.46, lat: 38.3 },
					validFrom: '1862-12-11',
					validTo: '1862-12-15',
					card: { title: 'Battle of Fredericksburg', summary: '', dateLabel: '' }
				}
			];
			const imported: MapEntity[] = [
				{
					id: 'battle-waratlas-fredericksburg-1863',
					type: 'battle',
					name: 'Battle of Fredericksburg',
					position: { lon: -77.47, lat: 38.27 },
					validFrom: '1863-01-01',
					validTo: '1863-12-31',
					card: { title: 'Battle of Fredericksburg', summary: '', dateLabel: '' }
				}
			];
			expect(dedupeBattles(imported, curated)).toHaveLength(1);
		});
	});
});
