import maplibregl, { type Map, type StyleSpecification } from 'maplibre-gl';
import {
	LAYER_IMAGERY,
	SOURCE_IMAGERY
} from './layerIds';
import { WORLD_VIEW, REGIONS, type RegionDefinition } from '$lib/regions/registry';

export type GlobeMap = Map;

const ESRI_WORLD_IMAGERY_URL =
	'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}';

const DEFAULT_VIEW = {
	center: WORLD_VIEW.center,
	zoom: WORLD_VIEW.zoom,
	pitch: 0,
	bearing: 0
};

const NORTH_AMERICA_VIEW = {
	center: [-98, 42] as [number, number],
	zoom: 2.35,
	pitch: 0,
	bearing: 0
};

const MAPLIBRE_GLYPHS = 'https://demotiles.maplibre.org/font/{fontstack}/{range}.pbf';

function buildBaseStyle(): StyleSpecification {
	return {
		version: 8,
		name: 'historical-earth-globe',
		glyphs: MAPLIBRE_GLYPHS,
		projection: { type: 'globe' },
		sources: {
			[SOURCE_IMAGERY]: {
				type: 'raster',
				tiles: [ESRI_WORLD_IMAGERY_URL],
				tileSize: 256,
				attribution:
					'Esri, Maxar, Earthstar Geographics, and the GIS User Community'
			}
		},
		layers: [
			{
				id: 'background',
				type: 'background',
				paint: { 'background-color': '#070b14' }
			},
			{
				id: LAYER_IMAGERY,
				type: 'raster',
				source: SOURCE_IMAGERY,
				paint: {
					'raster-opacity': 1,
					'raster-fade-duration': 0
				}
			}
		]
	};
}

export function frameWorld(map: Map): void {
	map.jumpTo(DEFAULT_VIEW);
}

export function frameRegion(map: Map, region: RegionDefinition): void {
	map.jumpTo({
		center: region.defaultView.center,
		zoom: region.defaultView.zoom,
		pitch: 0,
		bearing: 0
	});
}

export function frameNorthAmerica(map: Map): void {
	const region = REGIONS['us-canada'];
	if (region) {
		frameRegion(map, region);
	} else {
		map.jumpTo(NORTH_AMERICA_VIEW);
	}
}

export function createMap(container: HTMLElement): Map {
	const map = new maplibregl.Map({
		container,
		style: buildBaseStyle(),
		...DEFAULT_VIEW,
		attributionControl: false,
		maxPitch: 85,
		fadeDuration: 0
	});

	map.dragRotate.enable();
	map.touchZoomRotate.enableRotation();

	map.on('style.load', () => {
		map.setProjection({ type: 'globe' });
	});

	(container as HTMLElement & { __heMap?: Map }).__heMap = map;

	return map;
}

export function destroyMap(map: Map | undefined): void {
	if (map) {
		const container = map.getContainer() as HTMLElement & { __heMap?: Map };
		if (container.__heMap === map) {
			delete container.__heMap;
		}
		map.remove();
	}
}

export function requestMapRender(map: Map | undefined): void {
	if (!map) return;
	map.triggerRepaint();
}
