import { writable } from 'svelte/store';
import type { RichCardContent } from '$lib/layers/types';

export interface SelectionState {
	entityId: string | null;
	card: RichCardContent | null;
}

const EMPTY: SelectionState = { entityId: null, card: null };

function createSelectionStore() {
	const { subscribe, set } = writable<SelectionState>(EMPTY);

	return {
		subscribe,
		select(entityId: string, card: RichCardContent) {
			set({ entityId, card });
		},
		dismiss() {
			set(EMPTY);
		}
	};
}

export const selectionStore = createSelectionStore();
