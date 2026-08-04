import type { Map as MapLibreMap } from 'maplibre-gl';
import { createBorderLayer } from './borderLayer';
import { createEntityLayer } from './entityLayer';
import { createRelationLayer } from './relationLayer';
import { createWarTheaterLayer } from './warTheaterLayer';
import { clearPickableRegistry } from './entityRegistry';
import type { LayerHandle } from './types';

const attachedLayers = new WeakMap<MapLibreMap, LayerHandle[]>();

export function attachLayers(map: MapLibreMap): void {
	if (attachedLayers.has(map)) return;

	const handles: LayerHandle[] = [
		createRelationLayer(map),
		createBorderLayer(map),
		createWarTheaterLayer(map),
		createEntityLayer(map)
	];

	attachedLayers.set(map, handles);
}

export function detachLayers(map: MapLibreMap): void {
	const handles = attachedLayers.get(map);
	if (!handles) return;

	for (const handle of handles) {
		handle.destroy();
	}

	attachedLayers.delete(map);
	clearPickableRegistry();
}
