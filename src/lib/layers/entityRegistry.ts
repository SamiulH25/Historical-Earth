import { writable } from 'svelte/store';
import type { RichCardContent } from './types';

const cards = new Map<string, RichCardContent>();

/** Bumped when pickable card content changes (e.g. border snapshot refresh). */
export const pickableRegistryVersion = writable(0);

function bumpRegistryVersion(): void {
	pickableRegistryVersion.update((n) => n + 1);
}

export function registerPickable(id: string, card: RichCardContent): void {
	cards.set(id, card);
}

export function unregisterPickable(id: string): void {
	cards.delete(id);
}

export function getPickableCard(id: string): RichCardContent | undefined {
	return cards.get(id);
}

/** Call after a batch of pickable registrations for a snapshot. */
export function notifyPickablesChanged(): void {
	bumpRegistryVersion();
}

export function clearPickableRegistry(): void {
	cards.clear();
	bumpRegistryVersion();
}
