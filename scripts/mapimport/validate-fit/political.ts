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
	center: [38, 62],
	zoom: 3.6,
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
			// affine extraction (yellow) + triangulated extraction (cyan)
			const affine = await loadGeoJSON('/puller-synthetic/political-ussr-affine.geojson');
			const tri = await loadGeoJSON('/puller-synthetic/political-ussr-tri.geojson');

			map.addSource('affine-src', { type: 'geojson', data: affine });
			map.addLayer({
				id: 'affine-fill',
				type: 'fill',
				source: 'affine-src',
				paint: { 'fill-color': '#ff4040', 'fill-opacity': 0.25 }
			});
			map.addLayer({
				id: 'affine-line',
				type: 'line',
				source: 'affine-src',
				paint: { 'line-color': '#ffdd40', 'line-width': 2 }
			});

			map.addSource('tri-src', { type: 'geojson', data: tri });
			map.addLayer({
				id: 'tri-line',
				type: 'line',
				source: 'tri-src',
				paint: { 'line-color': '#40ffff', 'line-width': 1.5 }
			});

			const af = affine.features[0]!.properties ?? {};
			const tr = tri.features[0]!.properties ?? {};
			setStatus(
				`USSR (1942 political map) | affine: ${af.vertexCount} verts, ${af.georefResidualKm} km | ` +
					`triangulated: ${tr.vertexCount} verts, ${tr.georefResidualKm} km | yellow = affine, cyan = triangulated`
			);
		} catch (err) {
			setStatus(`error: ${err instanceof Error ? err.message : String(err)}`);
		}
	})();
});
