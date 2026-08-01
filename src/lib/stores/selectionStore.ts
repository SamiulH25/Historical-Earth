import { writable } from 'svelte/store';
import type { RichCardContent } from '$lib/layers/types';

export interface GeoAnchor {
	lon: number;
	lat: number;
}

export interface SelectionState {
	entityId: string | null;
	card: RichCardContent | null;
	anchor: GeoAnchor | null;
}

const EMPTY: SelectionState = { entityId: null, card: null, anchor: null };

function createSelectionStore() {
	const { subscribe, set } = writable<SelectionState>(EMPTY);

	return {
		subscribe,
		select(entityId: string, card: RichCardContent, anchor: GeoAnchor) {
			set({ entityId, card, anchor });
		},
		dismiss() {
			set(EMPTY);
		}
	};
}

export const selectionStore = createSelectionStore();
