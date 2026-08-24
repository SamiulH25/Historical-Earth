import type { ExpressionSpecification, Map as MapLibreMap } from 'maplibre-gl';
import { LAYER_BORDERS_FILL, LAYER_BORDERS_LINE } from '$lib/maplibre/layerIds';
import { requestMapRender } from '$lib/maplibre/map';
import {
	borderFillOpacityExpr,
	borderLineCasingWidthExpr,
	borderLineCasingColorExpr,
	borderLineCasingBlurExpr,
	borderLineColorExpr,
	borderLineWidthExpr,
	BORDER_TRANSITION_MS,
	scaledOpacity
} from './borderStyle';

export const SOURCE_BORDERS_PREV = 'borders-prev';
export const LAYER_BORDERS_FILL_PREV = 'borders-fill-prev';
export const LAYER_BORDERS_LINE_CASING_PREV = 'borders-line-casing-prev';
export const LAYER_BORDERS_LINE_PREV = 'borders-line-prev';
export const LAYER_BORDERS_LINE_CASING = 'borders-line-casing';

const PREV_FILL_LAYERS = [LAYER_BORDERS_FILL_PREV] as const;
const PREV_LINE_LAYERS = [LAYER_BORDERS_LINE_CASING_PREV, LAYER_BORDERS_LINE_PREV] as const;
const CURRENT_FILL_LAYERS = [LAYER_BORDERS_FILL] as const;
const CURRENT_LINE_LAYERS = [LAYER_BORDERS_LINE_CASING, LAYER_BORDERS_LINE] as const;

function clamp01(value: number): number {
	return Math.min(1, Math.max(0, value));
}

function easeInOutCubic(t: number): number {
	return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

export type BorderTransitionController = {
	/** Prepare opacity for a snapshot swap; returns whether to animate. */
	beginSnapshotChange(animate: boolean): boolean;
	cancelAnimation(): void;
	settleInstant(): void;
	isAnimating(): boolean;
	destroy(): void;
};

export function createBorderTransitionController(
	map: MapLibreMap,
	getIsScrubbing: () => boolean
): BorderTransitionController {
	let animationId: number | null = null;
	let currentMultiplier = 1;
	let prevMultiplier = 0;

	const setFillOpacity = (layerId: string, multiplier: number, withHover: boolean): void => {
		if (!map.getLayer(layerId)) return;
		const clamped = clamp01(multiplier);
		const base = withHover ? borderFillOpacityExpr : scaledOpacity(borderFillOpacityExpr, 1);
		map.setPaintProperty(layerId, 'fill-opacity', scaledOpacity(base, clamped));
	};

	const setLineOpacity = (layerId: string, multiplier: number): void => {
		if (!map.getLayer(layerId)) return;
		map.setPaintProperty(layerId, 'line-opacity', clamp01(multiplier));
	};

	const applyMultipliers = (current: number, prev: number): void => {
		currentMultiplier = clamp01(current);
		prevMultiplier = clamp01(prev);

		for (const layerId of CURRENT_FILL_LAYERS) {
			setFillOpacity(layerId, currentMultiplier, true);
		}
		for (const layerId of PREV_FILL_LAYERS) {
			setFillOpacity(layerId, prevMultiplier, false);
		}
		for (const layerId of CURRENT_LINE_LAYERS) {
			setLineOpacity(layerId, currentMultiplier);
		}
		for (const layerId of PREV_LINE_LAYERS) {
			setLineOpacity(layerId, prevMultiplier);
		}
		requestMapRender(map);
	};

	const cancelAnimation = (): void => {
		if (animationId !== null) {
			cancelAnimationFrame(animationId);
			animationId = null;
		}
	};

	const settleInstant = (): void => {
		cancelAnimation();
		applyMultipliers(1, 0);
	};

	const runAnimation = (): void => {
		cancelAnimation();
		const start = performance.now();

		const tick = (now: number): void => {
			const raw = Math.min(1, (now - start) / BORDER_TRANSITION_MS);
			const eased = easeInOutCubic(raw);
			applyMultipliers(eased, 1 - eased);

			if (raw < 1) {
				animationId = requestAnimationFrame(tick);
			} else {
				animationId = null;
				applyMultipliers(1, 0);
			}
		};

		animationId = requestAnimationFrame(tick);
	};

	return {
		beginSnapshotChange(animate: boolean): boolean {
			const shouldAnimate = animate && !getIsScrubbing();
			if (!shouldAnimate) {
				settleInstant();
				return false;
			}

			applyMultipliers(0, 1);
			runAnimation();
			return true;
		},
		cancelAnimation,
		settleInstant,
		isAnimating(): boolean {
			return animationId !== null;
		},
		destroy() {
			cancelAnimation();
		}
	};
}

export const borderLineCasingPaint = {
	'line-color': borderLineCasingColorExpr,
	'line-width': borderLineCasingWidthExpr,
	'line-blur': borderLineCasingBlurExpr,
	'line-opacity': 1
};

export const borderLinePaint = {
	'line-color': borderLineColorExpr,
	'line-width': borderLineWidthExpr,
	'line-opacity': 1
};

export const borderFillPaint = {
	'fill-color': ['get', 'fillColor'] as ExpressionSpecification,
	'fill-opacity': borderFillOpacityExpr,
	'fill-antialias': true
};

export const borderPrevSourceId = SOURCE_BORDERS_PREV;
