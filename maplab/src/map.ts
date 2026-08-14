import maplibregl, { type Map, type StyleSpecification } from 'maplibre-gl';
import { EUROPE_BBOX, EUROPE_VIEW } from './lib/europe';

const ESRI_WORLD_IMAGERY =
	'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}';
const GLYPHS = 'https://demotiles.maplibre.org/font/{fontstack}/{range}.pbf';

function buildStyle(): StyleSpecification {
	return {
		version: 8,
		name: 'maplab-satellite',
		glyphs: GLYPHS,
		sources: {
			'basemap-raster': {
				type: 'raster',
				tiles: [ESRI_WORLD_IMAGERY],
				tileSize: 256,
				attribution: 'Esri, Maxar, Earthstar Geographics'
			}
		},
		layers: [
			{
				id: 'background',
				type: 'background',
				paint: { 'background-color': '#05070d' }
			},
			{
				id: 'basemap-raster',
				type: 'raster',
				source: 'basemap-raster',
				paint: {
					'raster-opacity': 1,
					'raster-saturation': -0.55,
					'raster-contrast': 0.2,
					'raster-brightness-min': 0.04,
					'raster-brightness-max': 0.82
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
