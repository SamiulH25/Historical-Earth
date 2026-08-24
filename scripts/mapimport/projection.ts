import type { AffineTransform } from './types.js';

export type MapProjection = 'equirectangular' | 'webMercator';

export interface ContentBounds {
	x: number;
	y: number;
	width: number;
	height: number;
}

export interface GeographicBounds {
	west: number;
	east: number;
	north: number;
	south: number;
}

export function latToMercatorY(lat: number): number {
	const rad = (lat * Math.PI) / 180;
	return (Math.log(Math.tan(Math.PI / 4 + rad / 2)) * 180) / Math.PI;
}

export function mercatorYToLat(y: number): number {
	return (180 / Math.PI) * (2 * Math.atan(Math.exp((y * Math.PI) / 180)) - Math.PI / 2);
}

/** Plate Carrée: linear lon/lat across the map panel. */
export function buildSeparableTransform(
	content: ContentBounds,
	geo: GeographicBounds,
	projection: MapProjection
): AffineTransform {
	const lonScale = (geo.east - geo.west) / content.width;
	const lonOffset = geo.west - content.x * lonScale;

	if (projection === 'equirectangular') {
		const latScale = (geo.south - geo.north) / content.height;
		const latOffset = geo.north - content.y * latScale;
		return {
			type: 'affine',
			forward: [
				[lonScale, 0, lonOffset],
				[0, latScale, latOffset]
			],
			inverse: [
				[1 / lonScale, 0, -lonOffset / lonScale],
				[0, 1 / latScale, -latOffset / latScale]
			]
		};
	}

	const northY = latToMercatorY(geo.north);
	const southY = latToMercatorY(geo.south);
	const yScale = (southY - northY) / content.height;
	const yOffset = northY - content.y * yScale;

	return {
		type: 'affine',
		forward: [
			[lonScale, 0, lonOffset],
			[0, yScale, yOffset]
		],
		inverse: [
			[1 / lonScale, 0, -lonOffset / lonScale],
			[0, 1 / yScale, -yOffset / yScale]
		]
	};
}

export function pixelToLonLatProjected(
	transform: AffineTransform,
	projection: MapProjection,
	x: number,
	y: number
): [number, number] {
	const [row0, row1] = transform.forward;
	const lon = row0[0] * x + row0[1] * y + row0[2];
	const yVal = row1[0] * x + row1[1] * y + row1[2];
	if (projection === 'webMercator') {
		return [lon, mercatorYToLat(yVal)];
	}
	return [lon, yVal];
}

/** Projector over any fitted model: homography when present, else affine. */
export function buildProjector(
	transform: AffineTransform,
	projection: MapProjection,
	projective?: [[number, number, number], [number, number, number], [number, number, number]]
): (x: number, y: number) => [number, number] {
	if (projective) {
		return (x, y) => {
			const a = projective[0][0]! * x + projective[0][1]! * y + projective[0][2]!;
			const b = projective[1][0]! * x + projective[1][1]! * y + projective[1][2]!;
			const w = projective[2][0]! * x + projective[2][1]! * y + projective[2][2]!;
			if (Math.abs(w) < 1e-12) throw new Error('Projective transform degenerate');
			return [a / w, b / w];
		};
	}
	return (x, y) => pixelToLonLatProjected(transform, projection, x, y);
}

export function imageCornerCoordinates(
	content: ContentBounds,
	geo: GeographicBounds,
	projection: MapProjection
): [[number, number], [number, number], [number, number], [number, number]] {
	const left = content.x;
	const right = content.x + content.width - 1;
	const top = content.y;
	const bottom = content.y + content.height - 1;
	return [
		pixelToLonLatProjected(buildSeparableTransform(content, geo, projection), projection, left, top),
		pixelToLonLatProjected(buildSeparableTransform(content, geo, projection), projection, right, top),
		pixelToLonLatProjected(buildSeparableTransform(content, geo, projection), projection, right, bottom),
		pixelToLonLatProjected(buildSeparableTransform(content, geo, projection), projection, left, bottom)
	];
}
