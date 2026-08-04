/** MapLibre layer and source ids — shared between layers and pick controller. */

export const SOURCE_IMAGERY = 'imagery';
export const LAYER_IMAGERY = 'imagery-raster';

export const SOURCE_BORDERS = 'borders';
export const SOURCE_BORDER_LABELS = 'border-labels';

export const LAYER_BORDERS_FILL = 'borders-fill';
export const LAYER_BORDERS_LINE = 'borders-line';
export const LAYER_BORDER_FLAGS = 'border-flags';

/** Per-tier label layers — MapLibre minzoom handles reveal (no JS zoom filtering). */
export const LAYER_BORDER_LABELS_T0 = 'border-labels-t0';
export const LAYER_BORDER_LABELS_T1 = 'border-labels-t1';
export const LAYER_BORDER_LABELS_T2 = 'border-labels-t2';
export const LAYER_BORDER_LABELS_T3 = 'border-labels-t3';

export const BORDER_LABEL_LAYERS = [
	LAYER_BORDER_LABELS_T0,
	LAYER_BORDER_LABELS_T1,
	LAYER_BORDER_LABELS_T2,
	LAYER_BORDER_LABELS_T3
] as const;

/** @deprecated Use LAYER_BORDER_LABELS_T0 — kept for pick queries */
export const LAYER_BORDER_LABELS = LAYER_BORDER_LABELS_T0;

export const SOURCE_EVENTS = 'events';
export const LAYER_EVENTS = 'events-symbol';

export const SOURCE_ROUTES = 'routes';
export const LAYER_ROUTES = 'routes-line';

export const SOURCE_CONFLICTS = 'conflicts';
export const LAYER_CONFLICTS_FILL = 'conflicts-fill';
export const LAYER_CONFLICTS_LINE = 'conflicts-line';

/** Globe marker image for war container entities. */
export const WAR_MARKER_ID = 'war-marker';
export const WAR_BATTLE_MAJOR_MARKER_ID = 'globe-war-battle-major';
export const WAR_BATTLE_MINOR_MARKER_ID = 'globe-war-battle-minor';

export const SOURCE_WAR_CONTROL = 'globe-war-control';
export const SOURCE_WAR_FRONTS = 'globe-war-fronts';
export const SOURCE_WAR_BATTLES = 'globe-war-battles';

export const LAYER_WAR_CONTROL_FILL = 'globe-war-control-fill';
export const LAYER_WAR_FRONTS_HALO = 'globe-war-fronts-halo';
export const LAYER_WAR_FRONTS = 'globe-war-fronts';
export const LAYER_WAR_BATTLES_MAJOR = 'globe-war-battles-major';
export const LAYER_WAR_BATTLES_MINOR = 'globe-war-battles-minor';

export const WAR_PICK_LAYERS = [
	LAYER_WAR_BATTLES_MAJOR,
	LAYER_WAR_BATTLES_MINOR,
	LAYER_WAR_FRONTS,
	LAYER_WAR_FRONTS_HALO
] as const;

export const PICKABLE_LAYERS = [
	LAYER_BORDERS_FILL,
	LAYER_EVENTS,
	LAYER_ROUTES,
	LAYER_CONFLICTS_FILL,
	...BORDER_LABEL_LAYERS
] as const;
