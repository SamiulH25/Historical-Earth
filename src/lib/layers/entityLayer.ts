import type { Feature, FeatureCollection, Point } from 'geojson';
import type { Map as MapLibreMap, GeoJSONSource } from 'maplibre-gl';
import { get } from 'svelte/store';
import { activeDate } from '$lib/stores/timeStore';
import { queryEntitiesForDate } from '$lib/data/store';
import { requestMapRender } from '$lib/maplibre/map';
import { LAYER_EVENTS, SOURCE_EVENTS, WAR_MARKER_ID } from '$lib/maplibre/layerIds';
import { registerPickable, unregisterPickable } from './entityRegistry';
import { createLayerDateScheduler } from './layerDateScheduler';
import type { LayerHandle, MapEntity } from './types';
import { PICK_ID_PROPERTY } from './types';

const EMPTY_FC: FeatureCollection = { type: 'FeatureCollection', features: [] };
const EVENT_MARKER_ID = 'event-marker';

function createWarMarkerCanvas(): HTMLCanvasElement {
	const size = 36;
	const canvas = document.createElement('canvas');
	canvas.width = size;
	canvas.height = size;
	const ctx = canvas.getContext('2d');
	if (!ctx) return canvas;

	const cx = size / 2;
	const cy = size / 2;

	// Subtle dark medallion
	ctx.beginPath();
	ctx.arc(cx, cy, size / 2 - 2, 0, Math.PI * 2);
	ctx.fillStyle = 'rgba(28, 22, 22, 0.88)';
	ctx.fill();
	ctx.strokeStyle = 'rgba(197, 160, 89, 0.75)';
	ctx.lineWidth = 1.5;
	ctx.stroke();

	// Crossed swords — refined, smaller
	ctx.strokeStyle = 'rgba(220, 190, 140, 0.95)';
	ctx.lineWidth = 2;
	ctx.lineCap = 'round';
	ctx.beginPath();
	ctx.moveTo(cx - 7, cy - 7);
	ctx.lineTo(cx + 7, cy + 7);
	ctx.moveTo(cx + 7, cy - 7);
	ctx.lineTo(cx - 7, cy + 7);
	ctx.stroke();

	return canvas;
}

function createEventMarkerCanvas(): HTMLCanvasElement {
	const size = 56;
	const canvas = document.createElement('canvas');
	canvas.width = size;
	canvas.height = size;
	const ctx = canvas.getContext('2d');
	if (!ctx) return canvas;

	ctx.beginPath();
	ctx.arc(size / 2, size / 2, size / 2 - 2, 0, Math.PI * 2);
	ctx.strokeStyle = '#ff6b35';
	ctx.lineWidth = 3;
	ctx.stroke();

	ctx.beginPath();
	ctx.arc(size / 2, size / 2, size / 2 - 6, 0, Math.PI * 2);
	ctx.strokeStyle = '#ff9f68';
	ctx.lineWidth = 2;
	ctx.stroke();

	ctx.beginPath();
	ctx.arc(size / 2, size / 2, size / 2 - 10, 0, Math.PI * 2);
	ctx.fillStyle = '#e74c3c';
	ctx.fill();
	ctx.strokeStyle = '#1a1f2e';
	ctx.lineWidth = 2;
	ctx.stroke();

	ctx.fillStyle = '#ffffff';
	ctx.font = 'bold 20px system-ui, sans-serif';
	ctx.textAlign = 'center';
	ctx.textBaseline = 'middle';
	ctx.fillText('!', size / 2, size / 2 + 1);

	return canvas;
}

function ensureEventMarkerImage(map: MapLibreMap): void {
	if (map.hasImage(EVENT_MARKER_ID)) return;
	const canvas = createEventMarkerCanvas();
	const ctx = canvas.getContext('2d');
	if (!ctx) return;
	const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
	map.addImage(EVENT_MARKER_ID, imageData, { pixelRatio: 2 });

	if (!map.hasImage(WAR_MARKER_ID)) {
		const warCanvas = createWarMarkerCanvas();
		const warCtx = warCanvas.getContext('2d');
		if (warCtx) {
			const warImageData = warCtx.getImageData(0, 0, warCanvas.width, warCanvas.height);
			map.addImage(WAR_MARKER_ID, warImageData, { pixelRatio: 2 });
		}
	}
}

function ensureEventLayer(map: MapLibreMap): void {
	if (map.getSource(SOURCE_EVENTS)) return;

	ensureEventMarkerImage(map);

	map.addSource(SOURCE_EVENTS, {
		type: 'geojson',
		data: EMPTY_FC,
		generateId: false
	});

	map.addLayer({
		id: LAYER_EVENTS,
		type: 'symbol',
		source: SOURCE_EVENTS,
		layout: {
			'icon-image': [
				'case',
				['==', ['get', 'markerType'], 'war'],
				WAR_MARKER_ID,
				EVENT_MARKER_ID
			],
			'icon-size': [
				'interpolate',
				['linear'],
				['zoom'],
				1,
				['case', ['==', ['get', 'markerType'], 'war'], 0.42, 0.55],
				4,
				['case', ['==', ['get', 'markerType'], 'war'], 0.52, 0.7],
				8,
				['case', ['==', ['get', 'markerType'], 'war'], 0.62, 0.9]
			],
			'icon-allow-overlap': true,
			'icon-ignore-placement': false,
			'icon-anchor': 'center'
		},
		paint: {
			'icon-opacity': [
				'interpolate',
				['linear'],
				['zoom'],
				1,
				0.92,
				10,
				1
			]
		}
	});
}

function shouldShowMarker(entity: MapEntity): boolean {
	return entity.type === 'event' || entity.type === 'war';
}

function buildEventFeatures(entities: MapEntity[]): FeatureCollection {
	const features: Feature[] = entities
		.filter(shouldShowMarker)
		.map((entity) => ({
			type: 'Feature',
			id: entity.id,
			geometry: {
				type: 'Point',
				coordinates: [entity.position.lon, entity.position.lat]
			} satisfies Point,
			properties: {
				name: entity.name,
				markerType: entity.type === 'war' ? 'war' : 'event',
				[PICK_ID_PROPERTY]: entity.id
			}
		}));

	return { type: 'FeatureCollection', features };
}

export function createEntityLayer(map: MapLibreMap): LayerHandle {
	const trackedIds = new Set<string>();

	function refresh(date: string): void {
		const visibleEntities = queryEntitiesForDate(date);
		const visibleIds = new Set<string>();

		for (const entity of visibleEntities) {
			if (!shouldShowMarker(entity)) continue;
			registerPickable(entity.id, entity.card);
			visibleIds.add(entity.id);
			trackedIds.add(entity.id);
		}

		for (const id of trackedIds) {
			if (!visibleIds.has(id)) {
				unregisterPickable(id);
				trackedIds.delete(id);
			}
		}

		ensureEventLayer(map);
		const source = map.getSource(SOURCE_EVENTS) as GeoJSONSource | undefined;
		if (source) {
			source.setData(buildEventFeatures(visibleEntities.filter(shouldShowMarker)));
		}
		requestMapRender(map);
	}

	const init = Promise.resolve(refresh(get(activeDate)));

	const dateScheduler = createLayerDateScheduler((date, _ctx) => refresh(date));

	const unsubscribe = activeDate.subscribe((date) => {
		void init.then(() => dateScheduler.schedule(date));
	});

	return {
		destroy() {
			unsubscribe();
			dateScheduler.destroy();
			for (const id of trackedIds) {
				unregisterPickable(id);
			}
			trackedIds.clear();
			if (map.getLayer(LAYER_EVENTS)) map.removeLayer(LAYER_EVENTS);
			if (map.getSource(SOURCE_EVENTS)) map.removeSource(SOURCE_EVENTS);
			if (map.hasImage(EVENT_MARKER_ID)) map.removeImage(EVENT_MARKER_ID);
		}
	};
}
