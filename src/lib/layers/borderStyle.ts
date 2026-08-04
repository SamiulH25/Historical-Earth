import type { ExpressionSpecification } from 'maplibre-gl';

export const BORDER_FILL_OPACITY = 0.5;
export const BORDER_FILL_HOVER_OPACITY = 0.65;

export const BORDER_LINE_CASING_COLOR = '#1a1410';
export const BORDER_LINE_COLOR = 'rgba(198, 184, 158, 0.82)';
export const BORDER_LINE_HOVER_COLOR = 'rgba(228, 214, 188, 0.92)';

export const LABEL_TEXT_COLOR = '#e4d8c4';
export const LABEL_HALO_COLOR = 'rgba(18, 14, 10, 0.9)';
export const LABEL_HALO_WIDTH = 1.8;

export const BORDER_TRANSITION_MS = 350;

const hoverCase = (
	hoverValue: string | number,
	defaultValue: string | number
): ExpressionSpecification => [
	'case',
	['boolean', ['feature-state', 'hover'], false],
	hoverValue,
	defaultValue
];

export const borderFillOpacityExpr: ExpressionSpecification = hoverCase(
	BORDER_FILL_HOVER_OPACITY,
	BORDER_FILL_OPACITY
);

export const borderLineCasingWidthExpr: ExpressionSpecification = [
	'interpolate',
	['linear'],
	['zoom'],
	1,
	1.8,
	4,
	2.4,
	8,
	3
];

export const borderLineWidthExpr: ExpressionSpecification = [
	'interpolate',
	['linear'],
	['zoom'],
	1,
	0.7,
	4,
	1,
	8,
	1.3
];

export const borderLineColorExpr: ExpressionSpecification = hoverCase(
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
