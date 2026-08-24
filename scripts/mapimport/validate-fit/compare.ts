import maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import type { FeatureCollection } from 'geojson';

const ESRI_WORLD_IMAGERY =
	'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}';
const GLYPHS = 'https://demotiles.maplibre.org/font/{fontstack}/{range}.pbf';

const map = new maplibregl.Map({
	container: 'map',
	style: {
		version: 8,
		sources: {
			'basemap-raster': {
				type: 'raster',
				tiles: [ESRI_WORLD_IMAGERY],
				tileSize: 256,
				attribution: 'Esri, Maxar, Earthstar Geographics'
			}
		},
		layers: [
			{ id: 'background', type: 'background', paint: { 'background-color': '#05070d' } },
			{
				id: 'basemap-raster',
				type: 'raster',
				source: 'basemap-raster',
				paint: { 'raster-opacity': 1 }
			}
		]
	},
	center: [35, 60],
	zoom: 3.8,
	maxPitch: 0
});
window.map = map;

const status = document.getElementById('status')!;
function setStatus(text: string): void {
	status.textContent = text;
}

async function loadGeoJSON(path: string): Promise<FeatureCollection> {
	const res = await fetch(path);
	if (!res.ok) throw new Error(`${path}: HTTP ${res.status}`);
	return (await res.json()) as FeatureCollection;
}

map.on('load', () => {
	void (async () => {
		try {
			// My extraction (yellow outline)
			const mine = await loadGeoJSON('/puller-synthetic/political-ussr-affine.geojson');
			map.addSource('mine-src', { type: 'geojson', data: mine });
			map.addLayer({
				id: 'mine-line',
				type: 'line',
				source: 'mine-src',
				paint: { 'line-color': '#ffdd40', 'line-width': 2.5 }
			});

			// Ground truth: the app's own 2024 Russia border (Natural Earth) — white
			const truth = (await loadGeoJSON('/data/borders/2024-01-01.json')) as unknown as {
				geojson: FeatureCollection;
			};
			const ru = truth.geojson.features.filter((f) => f.properties?.countryCode === 'RU');
			map.addSource('truth-src', {
				type: 'geojson',
				data: { type: 'FeatureCollection', features: ru }
			});
			map.addLayer({
				id: 'truth-line',
				type: 'line',
				source: 'truth-src',
				paint: { 'line-color': '#ffffff', 'line-width': 1.5 }
			});

			const mineProps = mine.features[0]!.properties ?? {};
			setStatus(
				`YELLOW = my extraction (${mineProps.vertexCount} verts, ${mineProps.georefResidualKm} km) | ` +
					`WHITE = real Russia border (Natural Earth 2024)`
			);
		} catch (err) {
			setStatus(`error: ${err instanceof Error ? err.message : String(err)}`);
		}
	})();
});
