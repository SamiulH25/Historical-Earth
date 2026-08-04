import type { SkySpecification } from '@maplibre/maplibre-gl-style-spec';

/** Cinematic dark-atlas sky: deep space, cool teal limb glow, fades when zoomed in. */
export const GLOBE_SKY: SkySpecification = {
	'sky-color': '#05070d',
	'horizon-color': '#4a9fc4',
	'fog-color': '#2a7098',
	'sky-horizon-blend': 0.22,
	'horizon-fog-blend': 0.48,
	'fog-ground-blend': 0,
	'atmosphere-blend': [
		'interpolate',
		['linear'],
		['zoom'],
		0,
		1,
		4,
		1,
		8,
		0.5,
		12,
		0.1
	]
};
