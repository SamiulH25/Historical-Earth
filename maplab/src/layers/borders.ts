import type { Feature, FeatureCollection } from 'geojson';
import type { Map } from 'maplibre-gl';
import { borderSnapshotUrl } from '../lib/paths';
import { colorForFeature } from '../lib/colors';
import { filterToEurope } from '../lib/europe';

const SOURCE_ID = 'border-snapshot';
const FILL_LAYER = 'border-snapshot-fill';
const LINE_LAYER = 'border-snapshot-line';
const LABEL_LAYER = 'border-snapshot-labels';

export interface BorderSnapshot {
	date: string;
	geojson: FeatureCollection;
}

export interface BorderValidation {
	featureCount: number;
	mapimportCount: number;
	warnings: string[];
}

export interface BorderLayerHandles {
	validation: BorderValidation;
	labels: FeatureCollection;
}

function validateFeatures(features: Feature[]): BorderValidation {
	const warnings: string[] = [];
	let missingCode = 0;
	let missingName = 0;

	for (const f of features) {
		const props = f.properties ?? {};
		if (!props.countryCode && !props.regionId && !props.side) missingCode++;
		if (!props.name && !props.label) missingName++;
	}

	if (missingCode > 0) {
		warnings.push(`${missingCode} feature(s) missing countryCode/regionId/side`);
	}
	if (missingName > 0) {
		warnings.push(`${missingName} feature(s) missing name/label`);
	}

	const mapimportCount = features.filter((f) =>
		String(f.properties?.source ?? '').includes('mapimport')
	).length;

	return { featureCount: features.length, mapimportCount, warnings };
}

function enrichFeatures(features: Feature[]): Feature[] {
	return features.map((f) => {
		const props = { ...(f.properties ?? {}) };
		props._fillColor = colorForFeature(props);
		return { ...f, properties: props };
	});
}

function labelPoints(features: Feature[]): FeatureCollection {
	const points: Feature[] = [];

	for (const f of features) {
		const props = f.properties ?? {};
		const name = (props.name ?? props.label) as string | undefined;
		if (!name) continue;

		const lon = props.labelCentroidLon as number | undefined;
		const lat = props.labelCentroidLat as number | undefined;
		if (typeof lon === 'number' && typeof lat === 'number') {
			points.push({
				type: 'Feature',
				geometry: { type: 'Point', coordinates: [lon, lat] },
				properties: { name }
			});
		}
	}

	return { type: 'FeatureCollection', features: points };
}

export async function loadBorders(map: Map, date: string): Promise<BorderLayerHandles> {
	const res = await fetch(borderSnapshotUrl(date));
	if (!res.ok) throw new Error(`Failed to load border snapshot ${date}: ${res.status}`);
	const snapshot = (await res.json()) as BorderSnapshot;

	const europeOnly = filterToEurope(snapshot.geojson.features);
	const enriched = enrichFeatures(europeOnly);
	const validation = validateFeatures(enriched);
	if (europeOnly.length < snapshot.geojson.features.length) {
		validation.warnings.push(
			`Showing ${europeOnly.length} Europe features (${snapshot.geojson.features.length - europeOnly.length} worldwide hidden)`
		);
	}
	const labels = labelPoints(enriched);

	removeBorders(map);

	map.addSource(SOURCE_ID, {
		type: 'geojson',
		data: { type: 'FeatureCollection', features: enriched }
	});

	map.addLayer({
		id: FILL_LAYER,
		type: 'fill',
		source: SOURCE_ID,
		paint: {
			'fill-color': ['get', '_fillColor'],
			'fill-opacity': 0.35
		}
	});

	map.addLayer({
		id: LINE_LAYER,
		type: 'line',
		source: SOURCE_ID,
		paint: {
			'line-color': '#c8ccd0',
			'line-width': 0.8,
			'line-opacity': 0.7
		}
	});

	return { validation, labels };
}

export function addBorderLabels(map: Map, labels: FeatureCollection): void {
	removeBorderLabels(map);

	map.addSource(`${SOURCE_ID}-labels`, {
		type: 'geojson',
		data: labels
	});

	map.addLayer({
		id: LABEL_LAYER,
		type: 'symbol',
		source: `${SOURCE_ID}-labels`,
		layout: {
			'text-field': ['get', 'name'],
			'text-size': 11,
			'text-font': ['Open Sans Regular'],
			'text-max-width': 10,
			'text-allow-overlap': false
		},
		paint: {
			'text-color': '#e8eaed',
			'text-halo-color': '#0b0d12',
			'text-halo-width': 1.2
		}
	});
}

export function removeBorderLabels(map: Map): void {
	if (map.getLayer(LABEL_LAYER)) map.removeLayer(LABEL_LAYER);
	if (map.getSource(`${SOURCE_ID}-labels`)) map.removeSource(`${SOURCE_ID}-labels`);
}

export function removeBorders(map: Map): void {
	for (const id of [LABEL_LAYER, LINE_LAYER, FILL_LAYER]) {
		if (map.getLayer(id)) map.removeLayer(id);
	}
	for (const id of [SOURCE_ID, `${SOURCE_ID}-labels`]) {
		if (map.getSource(id)) map.removeSource(id);
	}
}

export function setBordersVisible(map: Map, visible: boolean): void {
	const v = visible ? 'visible' : 'none';
	for (const id of [FILL_LAYER, LINE_LAYER]) {
		if (map.getLayer(id)) map.setLayoutProperty(id, 'visibility', v);
	}
}

export function setLabelsVisible(map: Map, visible: boolean): void {
	if (map.getLayer(LABEL_LAYER)) {
		map.setLayoutProperty(LABEL_LAYER, 'visibility', visible ? 'visible' : 'none');
	}
}
