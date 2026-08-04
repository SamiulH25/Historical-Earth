import { PNG } from 'pngjs';
import type { ControlPoint } from './types.js';

export const SYNTHETIC_SIZE = 100;

/** Build a white PNG with a horizontal red front line. */
export function createSyntheticFrontImage(
	lineY = 50,
	fromX = 10,
	toX = 90,
	size = SYNTHETIC_SIZE
): PNG {
	const png = new PNG({ width: size, height: size });
	for (let y = 0; y < size; y++) {
		for (let x = 0; x < size; x++) {
			const idx = (size * y + x) * 4;
			const onLine = y === lineY && x >= fromX && x <= toX;
			png.data[idx] = onLine ? 255 : 240;
			png.data[idx + 1] = onLine ? 0 : 240;
			png.data[idx + 2] = onLine ? 0 : 240;
			png.data[idx + 3] = 255;
		}
	}
	return png;
}

/** Build a white PNG with a filled rectangle of the given color. */
export function createSyntheticFilledRect(
	color: [number, number, number] = [255, 0, 0],
	rectX = 20,
	rectY = 30,
	rectW = 20,
	rectH = 20,
	size = SYNTHETIC_SIZE
): PNG {
	const png = new PNG({ width: size, height: size });
	for (let y = 0; y < size; y++) {
		for (let x = 0; x < size; x++) {
			const idx = (size * y + x) * 4;
			const inside = x >= rectX && x < rectX + rectW && y >= rectY && y < rectY + rectH;
			png.data[idx] = inside ? color[0] : 240;
			png.data[idx + 1] = inside ? color[1] : 240;
			png.data[idx + 2] = inside ? color[2] : 240;
			png.data[idx + 3] = 255;
		}
	}
	return png;
}

/** Expected lon/lat bbox for a filled rectangle in the synthetic image. */
export function expectedSyntheticRectBbox(
	rectX = 20,
	rectY = 30,
	rectW = 20,
	rectH = 20,
	bbox: [number, number, number, number] = [0, 40, 10, 50],
	size = SYNTHETIC_SIZE
): { lonMin: number; lonMax: number; latMin: number; latMax: number } {
	const [west, south, east, north] = bbox;
	const w = size - 1;
	const h = size - 1;
	const lonMin = west + (rectX / w) * (east - west);
	const lonMax = west + ((rectX + rectW - 1) / w) * (east - west);
	const latMax = north - (rectY / h) * (north - south);
	const latMin = north - ((rectY + rectH - 1) / h) * (north - south);
	return { lonMin, lonMax, latMin, latMax };
}

/** Control points mapping image corners to a lon/lat bbox. */
export function syntheticControlPoints(
	west = 0,
	south = 40,
	east = 10,
	north = 50,
	size = SYNTHETIC_SIZE
): ControlPoint[] {
	const w = size;
	const h = size;
	return [
		{ pixel: [0, 0], lonlat: [west, north] },
		{ pixel: [w - 1, 0], lonlat: [east, north] },
		{ pixel: [0, h - 1], lonlat: [west, south] },
		{ pixel: [w - 1, h - 1], lonlat: [east, south] }
	];
}

/** Expected lon/lat for the synthetic horizontal line at image y. */
export function expectedSyntheticLineLonLat(
	lineY = 50,
	fromX = 10,
	toX = 90,
	bbox: [number, number, number, number] = [0, 40, 10, 50]
): [number, number][] {
	const [west, south, east, north] = bbox;
	const w = SYNTHETIC_SIZE - 1;
	const h = SYNTHETIC_SIZE - 1;
	const lat = north - (lineY / h) * (north - south);
	const lonFrom = west + (fromX / w) * (east - west);
	const lonTo = west + (toX / w) * (east - west);
	return [
		[lonFrom, lat],
		[lonTo, lat]
	];
}
