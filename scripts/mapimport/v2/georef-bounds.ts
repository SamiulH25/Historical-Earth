import type { DecodedImage } from '../image.js';
import type { PipelineConfig } from './types.js';

export interface GeographicBounds {
	west: number;
	east: number;
	north: number;
	south: number;
}

/** Detect colored map panel, excluding white margins, black text, and top legend band. */
export function detectContentBounds(
	image: DecodedImage,
	maxX = image.width - 1,
	minMapY = 120
): { x: number; y: number; width: number; height: number } {
	const { width, height, data } = image;
	let minX = width;
	let maxXFound = 0;
	let minY = height;
	let maxY = 0;

	const isMapPixel = (x: number, y: number): boolean => {
		const i = (y * width + x) * 4;
		const r = data[i]!;
		const g = data[i + 1]!;
		const b = data[i + 2]!;
		if (r > 248 && g > 248 && b > 248) return false;
		if (r < 20 && g < 20 && b < 20) return false;
		return true;
	};

	for (let y = 0; y < height; y++) {
		for (let x = 0; x <= maxX; x++) {
			if (!isMapPixel(x, y)) continue;
			minX = Math.min(minX, x);
			maxXFound = Math.max(maxXFound, x);
			minY = Math.min(minY, y);
			maxY = Math.max(maxY, y);
		}
	}

	if (minX > maxXFound || minY > maxY) {
		return { x: 0, y: 0, width: image.width, height: image.height };
	}

	minY = Math.max(minY, minMapY);

	return {
		x: minX,
		y: minY,
		width: maxXFound - minX + 1,
		height: maxY - minY + 1
	};
}

export function boundsToCornerPoints(
	bounds: { x: number; y: number; width: number; height: number },
	geo: GeographicBounds
): { pixel: [number, number]; lonlat: [number, number] }[] {
	const left = bounds.x;
	const right = bounds.x + bounds.width - 1;
	const top = bounds.y;
	const bottom = bounds.y + bounds.height - 1;
	return [
		{ pixel: [left, top], lonlat: [geo.west, geo.north] },
		{ pixel: [right, top], lonlat: [geo.east, geo.north] },
		{ pixel: [left, bottom], lonlat: [geo.west, geo.south] },
		{ pixel: [right, bottom], lonlat: [geo.east, geo.south] }
	];
}

export function resolveGeorefPoints(
	image: DecodedImage,
	pipeline: PipelineConfig & { geographicBounds?: GeographicBounds; useContentBounds?: boolean }
): { pixel: [number, number]; lonlat: [number, number] }[] {
	if (pipeline.geographicBounds && pipeline.useContentBounds) {
		const content = detectContentBounds(image);
		return boundsToCornerPoints(content, pipeline.geographicBounds);
	}
	throw new Error('useContentBounds requires geographicBounds in pipeline.json');
}
