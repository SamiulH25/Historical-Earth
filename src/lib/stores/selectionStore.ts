import { writable } from 'svelte/store';
import type { Map } from 'maplibre-gl';
import type { RichCardContent } from '$lib/layers/types';

export interface GeoAnchor {
	lon: number;
	lat: number;
}

export interface SelectionState {
	entityId: string | null;
	card: RichCardContent | null;
	anchor: GeoAnchor | null;
	/** Map the selection was made on — null means the globe map. */
	map: Map | null;
}

const EMPTY: SelectionState = { entityId: null, card: null, anchor: null, map: null };

function createSelectionStore() {
	const { subscribe, set } = writable<SelectionState>(EMPTY);

	return {
		subscribe,
		select(entityId: string, card: RichCardContent, anchor: GeoAnchor, map: Map | null = null) {
			set({ entityId, card, anchor, map });
		},
		dismiss() {
			set(EMPTY);
		}
	};
}

export const selectionStore = createSelectionStore();
