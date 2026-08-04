import type { RasterLayerSpecification } from '@maplibre/maplibre-gl-style-spec';

/** Muted cinematic grading for Esri World Imagery — overlays stay legible. */
export const IMAGERY_PAINT: NonNullable<RasterLayerSpecification['paint']> = {
	'raster-opacity': 1,
	'raster-fade-duration': 0,
	'raster-saturation': -0.62,
	'raster-contrast': 0.22,
	'raster-brightness-min': 0.04,
	'raster-brightness-max': 0.8,
	'raster-hue-rotate': 22
};
