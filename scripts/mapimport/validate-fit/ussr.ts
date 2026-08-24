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
	center: [42, 62],
	zoom: 4,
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
			const extracted = await loadGeoJSON('/puller-synthetic/ussr-extracted.geojson');
			const source = 'extracted-ussr';
			map.addSource(source, { type: 'geojson', data: extracted });
			map.addLayer({
				id: 'extracted-fill',
				type: 'fill',
				source,
				paint: { 'fill-color': '#ff4040', 'fill-opacity': 0.35 }
			});
			map.addLayer({
				id: 'extracted-line',
				type: 'line',
				source,
				paint: { 'line-color': '#ffdd40', 'line-width': 2 }
			});

			// overlay the v2 pipeline's USSR country for comparison
			try {
				const v2 = await loadGeoJSON('/ww2-europe-1942-colored/borders-by-country.geojson');
				const ussrV2 = v2.features.filter((f) => f.properties?.countryCode === 'RU');
				if (ussrV2.length > 0) {
					map.addSource('v2-ussr', {
						type: 'geojson',
						data: { type: 'FeatureCollection', features: ussrV2 }
					});
					map.addLayer({
						id: 'v2-line',
						type: 'line',
						source: 'v2-ussr',
						paint: { 'line-color': '#40ff40', 'line-width': 1.5 }
					});
				}
			} catch {
				/* v2 comparison optional */
			}

			const f = extracted.features[0]!;
			const props = f.properties ?? {};
			setStatus(
				`USSR extracted: ${props.vertexCount} vertices, ${props.pixelArea} px, ` +
					`georef residual ${props.georefResidualKm ?? '?'} km | yellow = puller, green = v2 pipeline`
			);
		} catch (err) {
			setStatus(`error: ${err instanceof Error ? err.message : String(err)}`);
		}
	})();
});
