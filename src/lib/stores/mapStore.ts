import { writable } from 'svelte/store';
import type { Map } from 'maplibre-gl';

function createMapStore() {
	const { subscribe, set } = writable<Map | null>(null);

	return {
		subscribe,
		setMap(map: Map) {
			set(map);
		},
		clearMap() {
			set(null);
		}
	};
}

export const mapStore = createMapStore();
