import type { MapEntity } from '$lib/layers/types';
import { isWithinWar } from './warUtils';

/** How a war theater is rendered on the map. */
export type WarDisplayMode = 'hidden' | 'quiet' | 'focused';

export interface WarDisplayStyle {
	controlOpacity: number;
	frontOpacity: number;
	showBattles: boolean;
}

export interface WarDisplayOptions {
	quiet: WarDisplayStyle;
	focused: WarDisplayStyle;
}

export const DEFAULT_WAR_DISPLAY_OPTIONS: WarDisplayOptions = {
	quiet: {
		controlOpacity: 0.35,
		frontOpacity: 0.4,
		showBattles: false
	},
	focused: {
		controlOpacity: 1,
		frontOpacity: 1,
		showBattles: true
	}
};

export interface WarRenderTarget {
	war: MapEntity;
	mode: Exclude<WarDisplayMode, 'hidden'>;
}

/**
 * Decide which wars to render and at what detail.
 * War mode shows only the selected war at full detail; the global timeline shows
 * all active wars in quiet mode.
 */
export function resolveWarRenderTargets(
	date: string,
	wars: MapEntity[],
	activeWarId: string | null
): WarRenderTarget[] {
	if (activeWarId) {
		const war = wars.find((candidate) => candidate.id === activeWarId);
		if (war && isWithinWar(date, war)) {
			return [{ war, mode: 'focused' }];
		}
		return [];
	}

	return wars
		.filter((war) => isWithinWar(date, war))
		.map((war) => ({ war, mode: 'quiet' as const }));
}

export function styleForMode(
	mode: Exclude<WarDisplayMode, 'hidden'>,
	options: WarDisplayOptions = DEFAULT_WAR_DISPLAY_OPTIONS
): WarDisplayStyle {
	return options[mode];
}
