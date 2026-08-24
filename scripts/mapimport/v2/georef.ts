import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { buildGeorefRef, fitAffineRejectOutliers, fitAffineTransform } from '../affine.js';
import { applyProjective, fitHomography, type ProjectiveTransform } from '../homography.js';
import { decodeImageFile } from '../image.js';
import { buildSeparableTransform, pixelToLonLatProjected } from '../projection.js';
import { haversineKm } from '../../war/v2/geometry.js';
import {
	georefRefSchema,
	controlPointsFileSchema,
	type ControlPoint,
	type GeorefRef
} from '../types.js';
import { boundsToCornerPoints, detectContentBounds } from './georef-bounds.js';
import type { PipelineConfig } from './types.js';

type Projector = (x: number, y: number) => [number, number];

function residualKm(points: ControlPoint[], projector: Projector): number[] {
	return points.map((p) => {
		const fitted = projector(p.pixel[0], p.pixel[1]);
		return haversineKm(p.lonlat, fitted);
	});
}

/** Iteratively drop worst GCPs above the outlier budget, then refit. */
function fitProjectiveRobust(
	points: ControlPoint[],
	outlierKm: number
): { projective: ProjectiveTransform; kept: ControlPoint[] } {
	let active = points;
	let projective = fitHomography(
		active.map((p) => ({ from: p.pixel, to: p.lonlat }))
	);
	for (let round = 0; round < 6 && active.length > 6; round++) {
		const errors = residualKm(active, (x, y) => applyProjective(projective, x, y));
		let worstIdx = -1;
		let worst = outlierKm;
		for (let i = 0; i < errors.length; i++) {
			if (errors[i]! > worst) {
				worst = errors[i]!;
				worstIdx = i;
			}
		}
		if (worstIdx === -1) break;
		active = active.filter((_, i) => i !== worstIdx);
		projective = fitHomography(
			active.map((p) => ({ from: p.pixel, to: p.lonlat }))
		);
	}
	return { projective, kept: active };
}

export function resolveGeoref(
	fixtureDir: string,
	imagePath: string,
	image: ReturnType<typeof decodeImageFile>,
	pipeline: PipelineConfig
): GeorefRef {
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
		transform = pipeline.gcpOutlierKm
			? fitAffineRejectOutliers(points, pipeline.gcpOutlierKm, (t, p) => {
					const fitted = pixelToLonLatProjected(t, projection, p.pixel[0], p.pixel[1]);
					return haversineKm(p.lonlat, fitted);
				})
			: fitAffineTransform(points);
	}

	// Homography absorbs scan shear and reprojected-basemap curvature that a 6-dof
	// affine cannot; the affine stays in ref.json for MapLab overlay compatibility.
	let projective: [[number, number, number], [number, number, number], [number, number, number]] | undefined;
	let modelPoints = points;
	if (
		pipeline.transform === 'projective' &&
		!pipeline.useContentBounds &&
		points.length >= 6
	) {
		const fitted = fitProjectiveRobust(points, pipeline.gcpOutlierKm ?? 60);
		const affineResidual = Math.max(...residualKm(points, (x, y) =>
			pixelToLonLatProjected(transform, projection, x, y)
		), 0);
		const projectiveResidual = Math.max(...residualKm(fitted.kept, (x, y) =>
			applyProjective(fitted.projective, x, y)
		), 0);
		// Only adopt the homography when it actually beats the affine.
		if (projectiveResidual < affineResidual) {
			projective = fitted.projective;
			modelPoints = fitted.kept;
		}
	}

	const projector: Projector = projective
		? (x, y) => applyProjective(projective!, x, y)
		: (x, y) => pixelToLonLatProjected(transform, projection, x, y);

	const refBase = buildGeorefRef(imagePath, image.width, image.height, points, transform);
	const residualPoints = modelPoints.map((p) => {
		const fitted = projector(p.pixel[0], p.pixel[1]);
		return {
			pixel: p.pixel,
			expected: p.lonlat,
			fitted,
			errorKm: haversineKm(p.lonlat, fitted)
		};
	});
	const errors = residualPoints.map((r) => r.errorKm);
	const maxKm = errors.length ? Math.max(...errors) : 0;
	const meanKm = errors.length ? errors.reduce((s, e) => s + e, 0) / errors.length : 0;
	const rmsKm = errors.length ? Math.sqrt(errors.reduce((s, e) => s + e * e, 0) / errors.length) : 0;

	return georefRefSchema.parse({
		image: refBase.image,
		width: refBase.width,
		height: refBase.height,
		transform,
		...(projective ? { projective } : {}),
		projection,
		contentBounds: content,
		residuals: { maxKm, meanKm, rmsKm, points: residualPoints }
	});
}
