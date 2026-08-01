export interface ScreenPoint {
	x: number;
	y: number;
}

export interface CardPlacement {
	cardLeft: number;
	cardTop: number;
	lineStart: ScreenPoint;
	lineEnd: ScreenPoint;
	placeBelow: boolean;
}

export interface ViewportRect {
	width: number;
	height: number;
}

const DEFAULT_PADDING = 16;
const DEFAULT_LINE_GAP = 14;

/** Position the card above the anchor by default; flip below if it would clip the top edge. */
export function computeCardPlacement(
	anchor: ScreenPoint,
	cardWidth: number,
	cardHeight: number,
	viewport: ViewportRect,
	padding = DEFAULT_PADDING,
	lineGap = DEFAULT_LINE_GAP
): CardPlacement {
	const maxLeft = Math.max(padding, viewport.width - cardWidth - padding);
	const centeredLeft = anchor.x - cardWidth / 2;
	const cardLeft = Math.min(Math.max(centeredLeft, padding), maxLeft);

	const aboveTop = anchor.y - lineGap - cardHeight;
	const placeBelow = aboveTop < padding;
	const cardTop = placeBelow ? anchor.y + lineGap : aboveTop;

	const cardCenterX = cardLeft + cardWidth / 2;
	const lineStart: ScreenPoint = placeBelow
		? { x: cardCenterX, y: cardTop }
		: { x: cardCenterX, y: cardTop + cardHeight };

	return {
		cardLeft,
		cardTop,
		lineStart,
		lineEnd: anchor,
		placeBelow
	};
}

/** Build a smooth leader path with a slight curve between card and map anchor. */
export function leaderPath(start: ScreenPoint, end: ScreenPoint): string {
	const midY = start.y + (end.y - start.y) * 0.55;
	return `M ${start.x} ${start.y} C ${start.x} ${midY}, ${end.x} ${midY}, ${end.x} ${end.y}`;
}
