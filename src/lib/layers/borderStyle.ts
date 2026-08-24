import type { ExpressionSpecification } from 'maplibre-gl';

export const BORDER_FILL_OPACITY = 0.5;
export const BORDER_FILL_HOVER_OPACITY = 0.65;

// Border strokes read as "engraved atlas": an ink-shadow casing sits under a
// warm parchment core. Hovering a polity turns its casing into a brass ring
// and widens the core, echoing the app accent color.
export const BORDER_LINE_CASING_COLOR = '#120d08';
export const BORDER_LINE_HOVER_CASING_COLOR = 'rgba(201, 163, 92, 0.45)';
export const BORDER_LINE_COLOR = 'rgba(206, 192, 165, 0.85)';
export const BORDER_LINE_HOVER_COLOR = 'rgba(240, 228, 204, 0.95)';

export const LABEL_TEXT_COLOR = '#e4d8c4';
export const LABEL_HALO_COLOR = 'rgba(18, 14, 10, 0.9)';
export const LABEL_HALO_WIDTH = 1.8;

export const BORDER_TRANSITION_MS = 350;

const stateCase = (
	hoverValue: string | number | ExpressionSpecification,
	defaultValue: string | number | ExpressionSpecification
): ExpressionSpecification => [
	'case',
	['boolean', ['feature-state', 'hover'], false],
	hoverValue,
	defaultValue
];

export const borderFillOpacityExpr: ExpressionSpecification = stateCase(
	BORDER_FILL_HOVER_OPACITY,
	BORDER_FILL_OPACITY
);

// Soft-edged ink shadow: wider than the core and blurred so it bleeds into
// the satellite imagery instead of reading as a hard second stroke.
export const borderLineCasingColorExpr: ExpressionSpecification = stateCase(
	BORDER_LINE_HOVER_CASING_COLOR,
	BORDER_LINE_CASING_COLOR
);

export const borderLineCasingWidthExpr: ExpressionSpecification = [
	'interpolate',
	['linear'],
	['zoom'],
	1,
	2.2,
	4,
	2.9,
	8,
	3.6
];

export const borderLineCasingBlurExpr: ExpressionSpecification = [
	'interpolate',
	['linear'],
	['zoom'],
	1,
	0.5,
	4,
	0.8,
	8,
	1.2
];

// MapLibre permits exactly one zoom-based interpolate per paint property and
// only at the top level, so hover widening lives in the stop outputs.
export const borderLineWidthExpr: ExpressionSpecification = [
	'interpolate',
	['linear'],
	['zoom'],
	1,
	stateCase(1.3, 0.9),
	4,
	stateCase(1.8, 1.25),
	8,
	stateCase(2.3, 1.6)
];

export const borderLineColorExpr: ExpressionSpecification = stateCase(
	BORDER_LINE_HOVER_COLOR,
	BORDER_LINE_COLOR
);

export function scaledOpacity(
	base: ExpressionSpecification,
	multiplier: number
): ExpressionSpecification {
	if (multiplier >= 0.999) return base;
	return ['*', base, multiplier];
}
