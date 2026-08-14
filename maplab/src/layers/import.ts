import type { Feature, FeatureCollection } from 'geojson';
import type { Map } from 'maplibre-gl';
import { fixtureUrl } from '../lib/paths';
import { colorForFeature } from '../lib/colors';

const SOURCE_ID = 'mapimport-regions';
const FILL_LAYER = 'mapimport-fill';
const LINE_LAYER = 'mapimport-line';

export interface ImportValidation {
	featureCount: number;
	warnings: string[];
}

export interface ImportLayerHandles {
	validation: ImportValidation;
}

function enrichImportFeatures(features: Feature[]): Feature[] {
	return features.map((f) => {
		const props = { ...(f.properties ?? {}) };
		props._fillColor = colorForFeature(props);
		props._regionLabel =
			props.countryCode ?? props.label ?? props.regionId ?? props.id ?? 'region';
		return { ...f, properties: props };
	});
}

async function fetchImportGeojson(fixture: string): Promise<FeatureCollection> {
	for (const file of ['borders-by-country.geojson', 'borders.geojson', 'borders-v2.geojson']) {
		const res = await fetch(fixtureUrl(fixture, file));
		if (res.ok) return (await res.json()) as FeatureCollection;
	}
	throw new Error(`Failed to load import borders for ${fixture}`);
}

export async function loadImport(map: Map, fixture: string): Promise<ImportLayerHandles> {
	const geojson = await fetchImportGeojson(fixture);
	const enriched = enrichImportFeatures(geojson.features);
	const warnings: string[] = [];
	const noColor = enriched.filter((f) => !f.properties?.fillColor && !f.properties?.side);
	if (noColor.length > 0) {
		warnings.push(`${noColor.length} region(s) using hash fallback color`);
	}

	removeImport(map);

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
			'fill-opacity': 0.25
		}
	});

	map.addLayer({
		id: LINE_LAYER,
		type: 'line',
		source: SOURCE_ID,
		paint: {
			'line-color': ['get', '_fillColor'],
			'line-width': 2,
			'line-dasharray': [3, 2],
			'line-opacity': 0.9
		}
	});

	return {
		validation: {
			featureCount: enriched.length,
			warnings
		}
	};
}

export function removeImport(map: Map): void {
	for (const id of [LINE_LAYER, FILL_LAYER]) {
		if (map.getLayer(id)) map.removeLayer(id);
	}
	if (map.getSource(SOURCE_ID)) map.removeSource(SOURCE_ID);
}

export function setImportVisible(map: Map, visible: boolean): void {
	const v = visible ? 'visible' : 'none';
	for (const id of [FILL_LAYER, LINE_LAYER]) {
		if (map.getLayer(id)) map.setLayoutProperty(id, 'visibility', v);
	}
}
