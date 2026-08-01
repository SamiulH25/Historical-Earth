import type { Map, MapMouseEvent, PointLike } from 'maplibre-gl';
import { getPickableCard } from '$lib/layers/entityRegistry';
import type { RichCardContent } from '$lib/layers/types';
import { PICK_ID_PROPERTY } from '$lib/layers/types';
import {
	BORDER_LABEL_LAYERS,
	LAYER_BORDERS_FILL,
	LAYER_CONFLICTS_FILL,
	LAYER_EVENTS,
	LAYER_ROUTES
} from './layerIds';
import { extractAnchorFromFeature } from './pickAnchor';
import { selectionStore } from '$lib/stores/selectionStore';

export interface PickController {
	destroy(): void;
}

/** Prefer event dots only when the click is near the symbol. */
const EVENT_PICK_RADIUS_PX = 14;
/** Thin trade routes need a small hit corridor. */
const ROUTE_PICK_RADIUS_PX = 10;

function extractPickId(feature: GeoJSON.Feature): string | null {
	const props = feature.properties;
	if (!props) return null;

	const raw = props[PICK_ID_PROPERTY] ?? props.id ?? props.entityId;
	if (typeof raw === 'string' && raw.length > 0) return raw;
	return null;
}

function pickBox(point: { x: number; y: number }, radiusPx: number): [PointLike, PointLike] {
	return [
		[point.x - radiusPx, point.y - radiusPx],
		[point.x + radiusPx, point.y + radiusPx]
	];
}

interface PickResult {
	id: string;
	card: RichCardContent;
	feature: GeoJSON.Feature;
}

function firstPickable(features: GeoJSON.Feature[]): PickResult | null {
	for (const feature of features) {
		const id = extractPickId(feature);
		if (!id) continue;
		const card = getPickableCard(id);
		if (card) return { id, card, feature };
	}
	return null;
}

function pickAtPoint(
	map: Map,
	point: { x: number; y: number }
): PickResult | null {
	const eventHits = map.queryRenderedFeatures(pickBox(point, EVENT_PICK_RADIUS_PX), {
		layers: [LAYER_EVENTS]
	});
	const eventPick = firstPickable(eventHits);
	if (eventPick) return eventPick;

	const routeHits = map.queryRenderedFeatures(pickBox(point, ROUTE_PICK_RADIUS_PX), {
		layers: [LAYER_ROUTES]
	});
	const routePick = firstPickable(routeHits);
	if (routePick) return routePick;

	const fillHits = map.queryRenderedFeatures([point.x, point.y], {
		layers: [LAYER_CONFLICTS_FILL, LAYER_BORDERS_FILL]
	});
	const fillPick = firstPickable(fillHits);
	if (fillPick) return fillPick;

	const labelHits = map.queryRenderedFeatures([point.x, point.y], {
		layers: [...BORDER_LABEL_LAYERS]
	});
	return firstPickable(labelHits);
}

export function attachPickController(map: Map): PickController {
	const onClick = (event: MapMouseEvent) => {
		const pick = pickAtPoint(map, event.point);
		if (pick) {
			const anchor = extractAnchorFromFeature(pick.feature, {
				lon: event.lngLat.lng,
				lat: event.lngLat.lat
			});
			selectionStore.select(pick.id, pick.card, anchor);
			return;
		}

		selectionStore.dismiss();
	};

	map.on('click', onClick);

	return {
		destroy() {
			map.off('click', onClick);
		}
	};
}
