import { describe, expect, it } from 'vitest';
import { get } from 'svelte/store';
import {
	getPickableCard,
	notifyPickablesChanged,
	pickableRegistryVersion,
	registerPickable,
	unregisterPickable
} from './entityRegistry';

describe('entityRegistry', () => {
	it('notifies when pickables change so cards can re-resolve', () => {
		const start = get(pickableRegistryVersion);

		registerPickable('polity:US', {
			title: 'United States',
			summary: '1860',
			dateLabel: 'Borders · 1860',
			leaderName: 'James Buchanan',
			leaderTitle: 'President'
		});
		expect(get(pickableRegistryVersion)).toBe(start);

		notifyPickablesChanged();
		expect(get(pickableRegistryVersion)).toBe(start + 1);

		registerPickable('polity:US', {
			title: 'United States',
			summary: '1863',
			dateLabel: 'Borders · 1863',
			leaderName: 'Abraham Lincoln',
			leaderTitle: 'President'
		});
		notifyPickablesChanged();

		expect(getPickableCard('polity:US')?.leaderName).toBe('Abraham Lincoln');
		unregisterPickable('polity:US');
	});
});
