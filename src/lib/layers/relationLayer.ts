import type { Feature, FeatureCollection, LineString, Polygon } from 'geojson';
import type { Map as MapLibreMap, GeoJSONSource } from 'maplibre-gl';
import { get } from 'svelte/store';
import { densifyRouteCoordinates } from '$lib/geo/routeGeometry';
import { activeDate } from '$lib/stores/timeStore';
import { queryRelationsForDate } from '$lib/data/store';
import { requestMapRender } from '$lib/maplibre/map';
import {
	LAYER_CONFLICTS_FILL,
	LAYER_CONFLICTS_LINE,
	LAYER_ROUTES,
	SOURCE_CONFLICTS,
	SOURCE_ROUTES
} from '$lib/maplibre/layerIds';
import { registerPickable, unregisterPickable } from './entityRegistry';
import { createLayerDateScheduler } from './layerDateScheduler';
import type { ConflictZone, LayerHandle, TradeRoute } from './types';
import { PICK_ID_PROPERTY } from './types';

const EMPTY_FC: FeatureCollection = { type: 'FeatureCollection', features: [] };

function ensureRelationLayers(map: MapLibreMap): void {
	if (map.getLayer(LAYER_ROUTES)) return;

	if (!map.getSource(SOURCE_ROUTES)) {
		map.addSource(SOURCE_ROUTES, {
			type: 'geojson',
			data: EMPTY_FC,
			generateId: false
		});
	}

	if (!map.getSource(SOURCE_CONFLICTS)) {
		map.addSource(SOURCE_CONFLICTS, {
			type: 'geojson',
			data: EMPTY_FC,
			generateId: false
		});
	}

	if (!map.getLayer(LAYER_CONFLICTS_FILL)) {
		map.addLayer({
			id: LAYER_CONFLICTS_FILL,
			type: 'fill',
			source: SOURCE_CONFLICTS,
			minzoom: 3.5,
			paint: {
				'fill-color': '#c0392b',
				'fill-opacity': 0.07
			}
		});
	}

	if (!map.getLayer(LAYER_CONFLICTS_LINE)) {
		map.addLayer({
			id: LAYER_CONFLICTS_LINE,
			type: 'line',
			source: SOURCE_CONFLICTS,
			minzoom: 3.5,
			paint: {
				'line-color': '#e74c3c',
				'line-opacity': 0.5,
				'line-width': 2
			},
			layout: {
				'line-join': 'round',
				'line-cap': 'round'
			}
		});
	}

	if (!map.getLayer(LAYER_ROUTES)) {
		map.addLayer({
			id: LAYER_ROUTES,
			type: 'line',
			source: SOURCE_ROUTES,
			minzoom: 2.5,
			paint: {
				'line-color': '#e8b84a',
				'line-opacity': 0.55,
				'line-width': [
					'interpolate',
					['linear'],
					['zoom'],
					1,
					1.5,
					6,
					3
				],
				'line-dasharray': [2, 2]
			},
			layout: {
				'line-join': 'round',
				'line-cap': 'round'
			}
		});
	}
}

function buildRouteFeatures(routes: TradeRoute[]): FeatureCollection {
	return {
		type: 'FeatureCollection',
		features: routes.map((route) => ({
			type: 'Feature',
			id: route.id,
			geometry: {
				type: 'LineString',
				coordinates: densifyRouteCoordinates(route.coordinates)
			} satisfies LineString,
			properties: {
				name: route.name,
				[PICK_ID_PROPERTY]: route.id
			}
		}))
	};
}

function buildConflictFeatures(zones: ConflictZone[]): FeatureCollection {
	return {
		type: 'FeatureCollection',
		features: zones.map((zone) => ({
			type: 'Feature',
			id: zone.id,
			geometry: zone.geometry as Polygon,
			properties: {
				name: zone.name,
				[PICK_ID_PROPERTY]: zone.id
			}
		}))
	};
}

export function createRelationLayer(map: MapLibreMap): LayerHandle {
	const routeIds = new Set<string>();
	const conflictIds = new Set<string>();

	function refresh(date: string): void {
		const relations = queryRelationsForDate(date);
		const activeRouteIds = new Set<string>();
		const activeConflictIds = new Set<string>();

		for (const route of relations.tradeRoutes) {
			if (route.card) registerPickable(route.id, route.card);
			activeRouteIds.add(route.id);
			routeIds.add(route.id);
		}

		for (const zone of relations.conflictZones) {
			if (zone.card) registerPickable(zone.id, zone.card);
			activeConflictIds.add(zone.id);
			conflictIds.add(zone.id);
		}

		for (const id of routeIds) {
			if (!activeRouteIds.has(id)) unregisterPickable(id);
		}
		for (const id of conflictIds) {
			if (!activeConflictIds.has(id)) unregisterPickable(id);
		}

		ensureRelationLayers(map);

		const routeSource = map.getSource(SOURCE_ROUTES) as GeoJSONSource | undefined;
		const conflictSource = map.getSource(SOURCE_CONFLICTS) as GeoJSONSource | undefined;

		if (routeSource) {
			routeSource.setData(buildRouteFeatures(relations.tradeRoutes));
		}
		if (conflictSource) {
			conflictSource.setData(buildConflictFeatures(relations.conflictZones));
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
			for (const id of routeIds) unregisterPickable(id);
			for (const id of conflictIds) unregisterPickable(id);
			routeIds.clear();
			conflictIds.clear();
			if (map.getLayer(LAYER_ROUTES)) map.removeLayer(LAYER_ROUTES);
			if (map.getLayer(LAYER_CONFLICTS_LINE)) map.removeLayer(LAYER_CONFLICTS_LINE);
			if (map.getLayer(LAYER_CONFLICTS_FILL)) map.removeLayer(LAYER_CONFLICTS_FILL);
			if (map.getSource(SOURCE_CONFLICTS)) map.removeSource(SOURCE_CONFLICTS);
			if (map.getSource(SOURCE_ROUTES)) map.removeSource(SOURCE_ROUTES);
		}
	};
}
