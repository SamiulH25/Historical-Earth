import { describe, it, expect } from 'vitest';
import type { MapEntity } from '$lib/layers/types';
import type { ControlSurfaceStateV2 } from './v2Interpolation';
import {
	buildArtifactFrontFeatures,
	buildBattleFeatures,
	buildControlFeatures,
	buildLegacyFrontFeatures
} from './warTheaterFeatures';

const STATE: ControlSurfaceStateV2 = {
	warId: 'war-ww2',
	date: '1942-01-01',
	keyframeA: '1942-01-01',
	keyframeB: null,
	t: 0,
	control: [
		{
			id: 'axis-eu',
			side: 'axis',
			rings: [
				[
					[0, 0],
					[1, 0],
					[1, 1],
					[0, 1],
					[0, 0]
				]
			],
			opacity: 1
		}
	],
	fronts: [
		{
			id: 'eastern-front',
			sides: ['axis', 'allies'],
			samples: [
				[10, 50],
				[20, 51]
			],
			opacity: 1
		}
	]
};

const sideColors = new Map([
	['war-ww2:axis', '#d45b5b'],
	['war-ww2:allies', '#5b8def']
]);

describe('warTheaterFeatures', () => {
	it('builds control polygons with side colors', () => {
		const fc = buildControlFeatures([STATE], sideColors, 0.5);
		expect(fc.features).toHaveLength(1);
		expect(fc.features[0]!.properties?.color).toBe('#d45b5b');
		expect(fc.features[0]!.properties?.opacity).toBe(0.5);
	});

	it('builds artifact front lines', () => {
		const fc = buildArtifactFrontFeatures([STATE], sideColors, 1);
		expect(fc.features).toHaveLength(1);
		expect(fc.features[0]!.properties?.color).toBe('#d45b5b');
	});

	it('builds legacy fronts with entity card colors', () => {
		const front: MapEntity = {
			id: 'front-cw-1',
			type: 'front',
			name: 'Front',
			position: { lon: 0, lat: 0 },
			geometry: {
				type: 'LineString',
				coordinates: [
					[0, 0],
					[1, 1]
				]
			},
			card: {
				title: 'Front',
				summary: '',
				dateLabel: '',
				warId: 'war-us-civil-war',
				side: 'union',
				color: '#123456'
			}
		};
		const fc = buildLegacyFrontFeatures([front], sideColors, 0.4);
		expect(fc.features[0]!.properties?.color).toBe('#123456');
		expect(fc.features[0]!.properties?.opacity).toBe(0.4);
	});

	it('builds battle markers with tier', () => {
		const battle: MapEntity = {
			id: 'battle-cw-gettysburg',
			type: 'battle',
			name: 'Gettysburg',
			position: { lon: -77.2, lat: 39.8 },
			card: { title: 'Gettysburg', summary: '', dateLabel: '', warId: 'war-us-civil-war' }
		};
		const fc = buildBattleFeatures([battle]);
		expect(fc.features[0]!.properties?.tier).toBe('major');
	});
});
