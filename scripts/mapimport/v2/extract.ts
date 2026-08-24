import type { FeatureCollection } from 'geojson';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { buildEuropeanScenarioPolities } from '../../geo/scenarios/ww2.js';
import { assignMapBordersToCountries } from '../assign-countries.js';
import { decodeImageFile } from '../image.js';
import { georefRefSchema } from '../types.js';
import { buildProjector } from '../projection.js';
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
): {
	geo: FeatureCollection;
	pixel: FeatureCollection;
	stats: ReturnType<typeof segmentByPalette>['stats'];
} {
	const palette = paletteFileSchema.parse(
		JSON.parse(readFileSync(join(fixtureDir, pipeline.palette), 'utf8'))
	);
	const ref = georefRefSchema.parse(
		JSON.parse(readFileSync(join(fixtureDir, 'ref.json'), 'utf8'))
	);
	const image = decodeImageFile(join(fixtureDir, pipeline.image));
	const segmented = segmentByPalette(image, pipeline.crop, palette, {
		cleanup: pipeline.segmentCleanup,
		colorSpace: pipeline.colorSpace,
		morphOpenRadius: pipeline.morphOpenRadius,
		morphCloseRadius: pipeline.morphCloseRadius,
		seedDist: pipeline.seedDist,
		growDist: pipeline.growDist,
		flowDist: pipeline.flowDist
	});
	const projector = buildProjector(ref.transform, ref.projection, ref.projective);
	const opts = {
		minRegionPixels: pipeline.minRegionPixels,
		mergeAdjacent: pipeline.mergeAdjacent,
		simplifyPixelRadius: pipeline.simplifyPixelRadius,
		spikeWidthPx: pipeline.spikeWidthPx,
		keepHoles: pipeline.keepHoles
	};

	const geoFeatures = vectorizeLabels(
		segmented.labels,
		segmented.width,
		segmented.height,
		pipeline.crop,
		projector,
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
		pixel: { type: 'FeatureCollection', features: pixelFeatures },
		stats: segmented.stats
	};
}

export function assignCountriesForFixture(
	fixtureDir: string,
	date: string,
	extracted: FeatureCollection,
	pipeline: PipelineConfig
): FeatureCollection {
	const fixture = fixtureDir.split(/[/\\]/).pop() ?? fixtureDir;
	const scenarioPolities = buildEuropeanScenarioPolities(date);
	const features = assignMapBordersToCountries(extracted.features, scenarioPolities, {
		mapSource: `mapimport:${fixture}`,
		date,
		preferMapGeometry: pipeline.preferMapGeometry
	});
	return { type: 'FeatureCollection', features };
}

export function loadPipelineConfig(fixtureDir: string): PipelineConfig {
	return pipelineConfigSchema.parse(
		JSON.parse(readFileSync(join(fixtureDir, 'pipeline.json'), 'utf8'))
	);
}
