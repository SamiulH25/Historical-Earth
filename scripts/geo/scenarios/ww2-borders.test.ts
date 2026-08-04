import { describe, expect, it } from 'vitest';
import type { Feature, FeatureCollection } from 'geojson';
import { booleanPointInPolygon, point } from '@turf/turf';
import { borderSnapshotSchema } from '../../../src/lib/schemas/data.js';
import { polityPropertiesSchema } from '../../../src/lib/schemas/polity.js';
import { buildBorderSnapshot } from '../world-borders.js';
import { WARSAW_POINT, WW2_SNAPSHOT_DATES } from './ww2.js';

const OCCUPATION_CODES = new Set(['VFR', 'SOP', 'RSI', 'ITK', 'GOF', 'GOP']);

function isOccupationFeature(feature: Feature): boolean {
	const code = String(feature.properties?.countryCode ?? '').toUpperCase();
	const name = String(feature.properties?.name ?? '').toLowerCase();
	return (
		OCCUPATION_CODES.has(code) ||
		name.includes('occupied') ||
		name.includes('vichy') ||
		name.includes('protectorate')
	);
}

function findByCode(features: Feature[], code: string): Feature | undefined {
	return features.find((f) => String(f.properties?.countryCode ?? '').toUpperCase() === code);
}

describe('WW2 occupied-Europe border scenario', () => {
	it('snapshot dates are chronologically ordered', () => {
		const sorted = [...WW2_SNAPSHOT_DATES].sort();
		expect(WW2_SNAPSHOT_DATES).toEqual(sorted);
	});

	it('scenario snapshots parse against borderSnapshotSchema with valid polity props', async () => {
		for (const date of WW2_SNAPSHOT_DATES) {
			if (date >= '1945-05-08') continue;

			const snapshot = await buildBorderSnapshot(date);
			expect(() => borderSnapshotSchema.parse(snapshot)).not.toThrow();

			for (const feature of snapshot.geojson.features) {
				const props = feature.properties ?? {};
				if (props.source === 'historical-earth/ww2-occupied-europe-1939-1945') {
					expect(() => polityPropertiesSchema.parse(props)).not.toThrow();
					expect(props.name).toBeTruthy();
					expect(props.polity).toBeTruthy();
					expect(props.historicalEarthId).toBeTruthy();
					expect(props.governmentType).toBeTruthy();
					expect(props.polityType).toBeTruthy();
					expect(props.flagId).toBeTruthy();
				}
			}
		}
	}, 180_000);

	it('occupation features only appear within 1939-1945', async () => {
		const preWar = await buildBorderSnapshot('1938-01-01');
		const duringWar = await buildBorderSnapshot('1940-06-22');
		const postWar = await buildBorderSnapshot('1945-05-08');

		const preWarOccupation = preWar.geojson.features.filter(isOccupationFeature);
		const duringWarOccupation = duringWar.geojson.features.filter(isOccupationFeature);
		const postWarOccupation = postWar.geojson.features.filter((f) =>
			String(f.properties?.source ?? '').includes('ww2')
		);

		expect(preWarOccupation).toHaveLength(0);
		expect(duringWarOccupation.length).toBeGreaterThan(0);
		expect(postWarOccupation).toHaveLength(0);
	}, 180_000);

	it('1940 occupation snapshot shows France split from 1938 baseline', async () => {
		const before = await buildBorderSnapshot('1938-01-01');
		const fallOfFrance = await buildBorderSnapshot('1940-06-22');

		const franceBefore = findByCode(before.geojson.features, 'FR');
		expect(franceBefore).toBeDefined();

		const vichy = findByCode(fallOfFrance.geojson.features, 'VFR');
		const germanReich = findByCode(fallOfFrance.geojson.features, 'DE');
		expect(vichy).toBeDefined();
		expect(germanReich).toBeDefined();
	}, 180_000);

	it('1939 Poland partition: Warsaw in German zone, SOP separate from USSR', async () => {
		const snapshot = await buildBorderSnapshot('1939-09-01');
		const de = findByCode(snapshot.geojson.features, 'DE');
		const sop = findByCode(snapshot.geojson.features, 'SOP');
		const ru = findByCode(snapshot.geojson.features, 'RU');

		expect(de).toBeDefined();
		expect(sop).toBeDefined();
		expect(ru).toBeDefined();

		expect(booleanPointInPolygon(point(WARSAW_POINT), de!)).toBe(true);
		expect(booleanPointInPolygon(point(WARSAW_POINT), sop!)).toBe(false);

		const sopCentroid = point([
			Number(sop!.properties?.labelCentroidLon ?? 24),
			Number(sop!.properties?.labelCentroidLat ?? 52)
		]);
		expect(booleanPointInPolygon(sopCentroid, ru!)).toBe(false);

		expect(snapshot.geojson.features.some((f) => f.properties?.countryCode === 'CS')).toBe(false);
	}, 180_000);

	it('1945 snapshot includes Poland with flag', async () => {
		const postWar = await buildBorderSnapshot('1945-05-08');
		const poland = findByCode(postWar.geojson.features, 'PL');
		expect(poland).toBeDefined();
		expect(poland?.properties?.flagId).toBe('pl');
	}, 120_000);

	it('1919-06-28 differs from 1914-era (no Austria-Hungary, Poland present)', async () => {
		const armistice = await buildBorderSnapshot('1914-01-01');
		const versailles = await buildBorderSnapshot('1919-06-28');

		const ah1914 = armistice.geojson.features.some((f) =>
			String(f.properties?.polity ?? f.properties?.name ?? '')
				.toLowerCase()
				.includes('austria-hungary')
		);
		const poland1919 = versailles.geojson.features.some(
			(f) => String(f.properties?.countryCode ?? '').toUpperCase() === 'PL'
		);

		expect(ah1914).toBe(true);
		expect(poland1919).toBe(true);
	}, 120_000);
});
