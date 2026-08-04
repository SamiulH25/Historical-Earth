import { describe, it, expect } from 'vitest';
import type { FeatureCollection } from 'geojson';
import { borderSnapshotSchema } from '../../src/lib/schemas/data.js';
import { buildBorderSnapshot, buildKeyframeFragment } from './emit-theater.js';
import { mapKeyframeFragmentSchema } from './types.js';

describe('emit-theater', () => {
	const frontsGeojson: FeatureCollection = {
		type: 'FeatureCollection',
		features: [
			{
				type: 'Feature',
				properties: { id: 'axis|allies-test' },
				geometry: {
					type: 'LineString',
					coordinates: [
						[0, 45],
						[5, 45],
						[10, 45]
					]
				}
			}
		]
	};

	it('builds a validated keyframe fragment from fronts GeoJSON', () => {
		const fragment = buildKeyframeFragment({
			date: '1942-01-01',
			label: 'Test',
			frontsGeojson,
			defaultSides: ['axis', 'allies'],
			borderPatch: { snapshotDates: ['1942-01-01'], mode: 'supersede' }
		});

		expect(() => mapKeyframeFragmentSchema.parse(fragment)).not.toThrow();
		expect(fragment.frontOverrides).toHaveLength(1);
		expect(fragment.frontOverrides[0]!.sides).toEqual(['axis', 'allies']);
		expect(fragment.frontOverrides[0]!.line.length).toBe(3);
	});

	it('builds a validated border snapshot', () => {
		const borders: FeatureCollection = {
			type: 'FeatureCollection',
			features: [
				{
					type: 'Feature',
					properties: { name: 'Test Polity', polity: 'TEST' },
					geometry: {
						type: 'Polygon',
						coordinates: [
							[
								[0, 40],
								[5, 40],
								[5, 45],
								[0, 45],
								[0, 40]
							]
						]
					}
				}
			]
		};

		const snapshot = buildBorderSnapshot({
			date: '1942-01-01',
			geojson: borders,
			source: 'mapimport-test'
		});

		expect(() => borderSnapshotSchema.parse(snapshot)).not.toThrow();
		expect(snapshot.date).toBe('1942-01-01');
	});
});
