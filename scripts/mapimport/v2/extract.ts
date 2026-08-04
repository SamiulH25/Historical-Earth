import type { FeatureCollection } from 'geojson';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { decodeImageFile } from '../image.js';
import { buildSeparableTransform } from '../projection.js';
import { georefRefSchema, type ControlPoint } from '../types.js';
import { segmentByPalette } from './segment.js';
import { boundsToCornerPoints, detectContentBounds } from './georef-bounds.js';
import { paletteFileSchema, pipelineConfigSchema, type PipelineConfig } from './types.js';
import { vectorizeLabels, vectorizeLabelsPixel } from './vectorize.js';

function resolveGeoref(
	fixtureDir: string,
	imagePath: string,
	image: ReturnType<typeof decodeImageFile>,
	pipeline: PipelineConfig
): ReturnType<typeof georefRefSchema.parse> {
	const cropRight = pipeline.crop.x + pipeline.crop.width - 1;
	const content = detectContentBounds(image, cropRight);
	const projection = pipeline.projection;

	if (!pipeline.geographicBounds) {
		throw new Error('pipeline.json must define geographicBounds');
	}

	const transform = buildSeparableTransform(content, pipeline.geographicBounds, projection);
	const points = pipeline.useContentBounds
		? boundsToCornerPoints(content, pipeline.geographicBounds)
		: JSON.parse(readFileSync(join(fixtureDir, pipeline.points), 'utf8')).points;

	return georefRefSchema.parse({
		image: imagePath,
		width: image.width,
		height: image.height,
		transform,
		projection,
		contentBounds: content,
		residuals: {
			maxKm: 0,
			meanKm: 0,
			rmsKm: 0,
			points: points.map((p: ControlPoint) => ({
				pixel: p.pixel,
				expected: p.lonlat,
				fitted: p.lonlat,
				errorKm: 0
			}))
		}
	});
}

export function georefFixture(fixtureDir: string, pipeline: PipelineConfig): { maxKm: number } {
	const imagePath = join(fixtureDir, pipeline.image);
	const image = decodeImageFile(imagePath);
	const ref = resolveGeoref(fixtureDir, imagePath, image, pipeline);
	writeFileSync(join(fixtureDir, 'ref.json'), `${JSON.stringify(ref, null, 2)}\n`, 'utf8');
	return { maxKm: ref.residuals.maxKm };
}

export function extractBordersFromFixture(
	fixtureDir: string,
	pipeline: PipelineConfig
): { geo: FeatureCollection; pixel: FeatureCollection } {
	const palette = paletteFileSchema.parse(
		JSON.parse(readFileSync(join(fixtureDir, pipeline.palette), 'utf8'))
	);
	const ref = georefRefSchema.parse(
		JSON.parse(readFileSync(join(fixtureDir, 'ref.json'), 'utf8'))
	);
	const image = decodeImageFile(join(fixtureDir, pipeline.image));
	const segmented = segmentByPalette(image, pipeline.crop, palette);
	const opts = {
		minRegionPixels: pipeline.minRegionPixels,
		simplifyToleranceDeg: pipeline.simplifyToleranceDeg,
		mergeAdjacent: pipeline.mergeAdjacent
	};

	const geoFeatures = vectorizeLabels(
		segmented.labels,
		segmented.width,
		segmented.height,
		pipeline.crop,
		ref.transform,
		ref.projection,
		segmented.regionByLabel,
		opts
	);

	const pixelFeatures = vectorizeLabelsPixel(
		segmented.labels,
		segmented.width,
		segmented.height,
		pipeline.crop,
		segmented.regionByLabel,
		opts
	);

	return {
		geo: { type: 'FeatureCollection', features: geoFeatures },
		pixel: { type: 'FeatureCollection', features: pixelFeatures }
	};
}

export function loadPipelineConfig(fixtureDir: string): PipelineConfig {
	return pipelineConfigSchema.parse(
		JSON.parse(readFileSync(join(fixtureDir, 'pipeline.json'), 'utf8'))
	);
}
