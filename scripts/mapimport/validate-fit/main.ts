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
	center: [14, 47],
	zoom: 5,
	maxPitch: 0
});
window.map = map;

const status = document.getElementById('status')!;
const toggle = document.getElementById('basemap-toggle')!;
toggle.addEventListener('click', () => {
	const layer = map.getLayer('basemap-raster');
	if (!layer) return;
	const visible = map.getLayoutProperty('basemap-raster', 'visibility') !== 'none';
	map.setLayoutProperty('basemap-raster', 'visibility', visible ? 'none' : 'visible');
});

function setStatus(text: string): void {
	status.textContent = text;
}

async function loadExtracted(): Promise<FeatureCollection> {
	// Vite serves the fixtures dir as publicDir, so its contents are at root:
	// /puller-synthetic/extracted.geojson
	const res = await fetch('/puller-synthetic/extracted.geojson');
	if (!res.ok) throw new Error(`extracted.geojson: HTTP ${res.status}`);
	return (await res.json()) as FeatureCollection;
}

map.on('load', () => {
	void (async () => {
		try {
			const extracted = await loadExtracted();
			const source = 'extracted-country';
			map.addSource(source, { type: 'geojson', data: extracted });

			map.addLayer({
				id: 'extracted-fill',
				type: 'fill',
				source,
				paint: { 'fill-color': '#ff4040', 'fill-opacity': 0.3 }
			});
			map.addLayer({
				id: 'extracted-line',
				type: 'line',
				source,
				paint: { 'line-color': '#ffdd40', 'line-width': 2 }
			});

			const f = extracted.features[0]!;
			const props = f.properties ?? {};
			const residual = props.georefResidualKm;
			setStatus(
				`extracted polygon: ${props.vertexCount} vertices, ` +
					`${props.pixelArea} px, georef residual ${residual ?? '?'} km`
			);
		} catch (err) {
			setStatus(`error: ${err instanceof Error ? err.message : String(err)}`);
		}
	})();
});
