import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { buildGeorefRef, fitAffineTransform } from '../affine.js';
import { decodeImageFile } from '../image.js';
import { buildSeparableTransform, pixelToLonLatProjected } from '../projection.js';
import { haversineKm } from '../../war/v2/geometry.js';
import { georefRefSchema, controlPointsFileSchema, type ControlPoint } from '../types.js';
import { boundsToCornerPoints, detectContentBounds } from './georef-bounds.js';
import type { PipelineConfig } from './types.js';

export function resolveGeoref(
	fixtureDir: string,
	imagePath: string,
	image: ReturnType<typeof decodeImageFile>,
	pipeline: PipelineConfig
): ReturnType<typeof georefRefSchema.parse> {
	const cropRight = pipeline.crop.x + pipeline.crop.width - 1;
	const projection = pipeline.projection;

	if (!pipeline.geographicBounds && pipeline.useContentBounds) {
		throw new Error('pipeline.json must define geographicBounds when useContentBounds is true');
	}

	let transform;
	let points: ControlPoint[];
	const content = detectContentBounds(image, cropRight);

	if (pipeline.useContentBounds) {
		if (!pipeline.geographicBounds) {
			throw new Error('pipeline.json must define geographicBounds');
		}
		transform = buildSeparableTransform(content, pipeline.geographicBounds, projection);
		points = boundsToCornerPoints(content, pipeline.geographicBounds);
	} else {
		const pointsPath = join(fixtureDir, pipeline.points);
		points = controlPointsFileSchema.parse(JSON.parse(readFileSync(pointsPath, 'utf8'))).points;
		transform = fitAffineTransform(points);
	}

	const refBase = buildGeorefRef(imagePath, image.width, image.height, points, transform);
	const residualPoints = points.map((p) => {
		const fitted = pixelToLonLatProjected(transform, projection, p.pixel[0], p.pixel[1]);
		return {
			pixel: p.pixel,
			expected: p.lonlat,
			fitted,
			errorKm: haversineKm(p.lonlat, fitted)
		};
	});
	const errors = residualPoints.map((r) => r.errorKm);
	const maxKm = Math.max(...errors, 0);
	const meanKm = errors.length ? errors.reduce((s, e) => s + e, 0) / errors.length : 0;
	const rmsKm = errors.length
		? Math.sqrt(errors.reduce((s, e) => s + e * e, 0) / errors.length)
		: 0;

	return georefRefSchema.parse({
		image: refBase.image,
		width: refBase.width,
		height: refBase.height,
		transform,
		projection,
		contentBounds: content,
		residuals: { maxKm, meanKm, rmsKm, points: residualPoints }
	});
}
