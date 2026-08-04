import maplibregl, { type Map, type StyleSpecification } from 'maplibre-gl';

const CARTO_DARK =
	'https://basemaps.cartocdn.com/dark_all/{z}/{x}/{y}@2x.png';

import { EUROPE_BBOX, EUROPE_VIEW } from './lib/europe';

const GLYPHS = 'https://demotiles.maplibre.org/font/{fontstack}/{range}.pbf';

function buildStyle(): StyleSpecification {
	return {
		version: 8,
		name: 'maplab-flat',
		glyphs: GLYPHS,
		sources: {
			'basemap-raster': {
				type: 'raster',
				tiles: [CARTO_DARK],
				tileSize: 256,
				attribution: '&copy; OpenStreetMap &copy; CARTO'
			}
		},
		layers: [
			{
				id: 'background',
				type: 'background',
				paint: { 'background-color': '#0b0d12' }
			},
			{
				id: 'basemap-raster',
				type: 'raster',
				source: 'basemap-raster',
				paint: {
					'raster-opacity': 0.55,
					'raster-brightness-min': 0.05,
					'raster-brightness-max': 0.45,
					'raster-contrast': 0.2,
					'raster-saturation': -0.6
				}
			}
		]
	};
}

export function createMap(container: HTMLElement): Map {
	const map = new maplibregl.Map({
		container,
		style: buildStyle(),
		...EUROPE_VIEW,
		maxPitch: 0
	});

	map.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-right');
	map.setMaxBounds([
		[EUROPE_BBOX[0] - 15, EUROPE_BBOX[1] - 10],
		[EUROPE_BBOX[2] + 15, EUROPE_BBOX[3] + 8]
	]);

	return map;
}

export function frameEurope(map: Map): void {
	map.jumpTo(EUROPE_VIEW);
}

export function setBasemapVisible(map: Map, visible: boolean): void {
	map.setLayoutProperty('basemap-raster', 'visibility', visible ? 'visible' : 'none');
}
