import { describe, expect, it } from 'vitest';
import type { Feature, Polygon } from 'geojson';
import {
	correctMislabeledHawaiiPolityName,
	isHawaiiIslandsBbox,
	isMainlandUsMislabeledHawaiiBbox,
	isMislabeledMainlandHawaiiPolity
} from './hawaii-polity-correction.js';

function bboxFeature(
	minLon: number,
	minLat: number,
	maxLon: number,
	maxLat: number,
	name = 'Kongldom of Hawaii'
): Feature<Polygon> {
	return {
		type: 'Feature',
		properties: { Name: name },
		geometry: {
			type: 'Polygon',
			coordinates: [
				[
					[minLon, minLat],
					[maxLon, minLat],
					[maxLon, maxLat],
					[minLon, maxLat],
					[minLon, minLat]
				]
			]
		}
	};
}

describe('hawaii-polity-correction', () => {
	it('corrects mainland mislabeled Hawaii polities', () => {
		const mainland = bboxFeature(-158.5, 18.9, -66.9, 49.5);
		expect(correctMislabeledHawaiiPolityName('Kongldom of Hawaii', mainland)).toBe(
			'United States of America'
		);
		expect(correctMislabeledHawaiiPolityName('Kingdom of Hawaii', mainland)).toBe(
			'United States of America'
		);
	});

	it('preserves real Hawaii island geometries', () => {
		const islands = bboxFeature(-160.5, 19.2, -154.8, 22.4, 'Kingdom of Hawaii');
		expect(correctMislabeledHawaiiPolityName('Kingdom of Hawaii', islands)).toBe('Kingdom of Hawaii');
		expect(correctMislabeledHawaiiPolityName('Kongldom of Hawaii', islands)).toBe('Kongldom of Hawaii');
	});

	it('leaves unrelated polities untouched', () => {
		const mexico = bboxFeature(-118, 14, -86, 33, 'Mexico');
		expect(correctMislabeledHawaiiPolityName('Mexico', mexico)).toBe('Mexico');
	});

	it('classifies synthetic bboxes with bbox helpers', () => {
		const mainland: [number, number, number, number] = [-158.5, 18.9, -66.9, 49.5];
		const islands: [number, number, number, number] = [-160.5, 19.2, -154.8, 22.4];

		expect(isHawaiiIslandsBbox(islands)).toBe(true);
		expect(isMainlandUsMislabeledHawaiiBbox(mainland)).toBe(true);
		expect(isMislabeledMainlandHawaiiPolity('Kongldom of Hawaii', mainland)).toBe(true);
		expect(isMislabeledMainlandHawaiiPolity('Kingdom of Hawaii', islands)).toBe(false);
	});
});
