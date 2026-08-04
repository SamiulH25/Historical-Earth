/** Logical flag icon bounds — matches flagcdn 32×24 and border label icon-size expressions. */
export const FLAG_LOGICAL_WIDTH = 32;
export const FLAG_LOGICAL_HEIGHT = 24;

export function computeFlagPixelRatio(width: number, height: number): number {
	if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) {
		return 1;
	}
	return Math.max(width / FLAG_LOGICAL_WIDTH, height / FLAG_LOGICAL_HEIGHT);
}

export function flagLogicalDimensions(
	sourceWidth: number,
	sourceHeight: number
): { width: number; height: number; pixelRatio: number } {
	const pixelRatio = computeFlagPixelRatio(sourceWidth, sourceHeight);
	return {
		pixelRatio,
		width: sourceWidth / pixelRatio,
		height: sourceHeight / pixelRatio
	};
}

export function imageDataDimensions(
	data: HTMLImageElement | ImageBitmap | ImageData
): { width: number; height: number } {
	return { width: data.width, height: data.height };
}
