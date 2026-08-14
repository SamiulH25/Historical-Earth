import type { FeatureCollection } from 'geojson';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { decodeImageFile } from '../image.js';
import { georefRefSchema } from '../types.js';
import { resolveGeoref } from './georef.js';
import { segmentByPalette } from './segment.js';
import { paletteFileSchema, pipelineConfigSchema, type PipelineConfig } from './types.js';
import { vectorizeLabels, vectorizeLabelsPixel } from './vectorize.js';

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
