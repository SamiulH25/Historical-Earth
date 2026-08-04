import type { Map as MapLibreMap } from 'maplibre-gl';
import { borderSnapshotOpacityMultiplier } from '$lib/war/borderPatch';
import { requestMapRender } from '$lib/maplibre/map';
import { LAYER_BORDERS_FILL, LAYER_BORDERS_LINE } from '$lib/maplibre/layerIds';
import {
	LAYER_BORDERS_FILL_PREV,
	LAYER_BORDERS_LINE_CASING,
	LAYER_BORDERS_LINE_CASING_PREV,
	LAYER_BORDERS_LINE_PREV
} from './borderTransitions';
import { borderFillOpacityExpr, scaledOpacity } from './borderStyle';

const FILL_LAYERS = [LAYER_BORDERS_FILL, LAYER_BORDERS_FILL_PREV] as const;
const LINE_LAYERS = [
	LAYER_BORDERS_LINE,
	LAYER_BORDERS_LINE_CASING,
	LAYER_BORDERS_LINE_PREV,
	LAYER_BORDERS_LINE_CASING_PREV
] as const;

/** Apply war-theater borderPatch opacity to global border layers for a snapshot date. */
export function applyWarBorderPatchOpacity(map: MapLibreMap, snapshotDate: string): void {
	const multiplier = borderSnapshotOpacityMultiplier(snapshotDate);

	for (const layerId of FILL_LAYERS) {
		if (!map.getLayer(layerId)) continue;
		const withHover = layerId === LAYER_BORDERS_FILL;
		const base = withHover ? borderFillOpacityExpr : scaledOpacity(borderFillOpacityExpr, 1);
		map.setPaintProperty(layerId, 'fill-opacity', scaledOpacity(base, multiplier));
	}

	for (const layerId of LINE_LAYERS) {
		if (!map.getLayer(layerId)) continue;
		map.setPaintProperty(layerId, 'line-opacity', multiplier);
	}

	requestMapRender(map);
}
