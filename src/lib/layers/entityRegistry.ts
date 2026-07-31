import type { RichCardContent } from './types';

const cards = new Map<string, RichCardContent>();

export function registerPickable(id: string, card: RichCardContent): void {
	cards.set(id, card);
}

export function unregisterPickable(id: string): void {
	cards.delete(id);
}

export function getPickableCard(id: string): RichCardContent | undefined {
	return cards.get(id);
}

export function clearPickableRegistry(): void {
	cards.clear();
}
