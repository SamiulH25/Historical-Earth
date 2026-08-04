import type { Map } from 'maplibre-gl';
import { fixtureUrl } from '../lib/paths';

const SOURCE_ID = 'reference-image';
const LAYER_ID = 'reference-image-layer';

interface ContentBounds {
	x: number;
	y: number;
	width: number;
	height: number;
}

interface GeographicBounds {
	west: number;
	east: number;
	north: number;
	south: number;
}

interface GeorefRef {
	image: string;
	width: number;
	height: number;
	projection?: 'equirectangular' | 'webMercator';
	contentBounds?: ContentBounds;
	transform: {
		forward: [[number, number, number], [number, number, number]];
	};
	residuals?: {
		maxKm: number;
		meanKm: number;
	};
}

function latToMercatorY(lat: number): number {
	const rad = (lat * Math.PI) / 180;
	return (Math.log(Math.tan(Math.PI / 4 + rad / 2)) * 180) / Math.PI;
}

function mercatorYToLat(y: number): number {
	return (180 / Math.PI) * (2 * Math.atan(Math.exp((y * Math.PI) / 180)) - Math.PI / 2);
}

function pixelToLonLat(ref: GeorefRef, x: number, y: number): [number, number] {
	const [row0, row1] = ref.transform.forward;
	const lon = row0[0] * x + row0[1] * y + row0[2];
	const yVal = row1[0] * x + row1[1] * y + row1[2];
	if (ref.projection === 'webMercator') {
		return [lon, mercatorYToLat(yVal)];
	}
	return [lon, yVal];
}

function imageCoordinates(ref: GeorefRef): [
	[number, number],
	[number, number],
	[number, number],
	[number, number]
] {
	const content = ref.contentBounds ?? { x: 0, y: 0, width: ref.width, height: ref.height };
	const left = content.x;
	const right = content.x + content.width - 1;
	const top = content.y;
	const bottom = content.y + content.height - 1;
	return [
		pixelToLonLat(ref, left, top),
		pixelToLonLat(ref, right, top),
		pixelToLonLat(ref, right, bottom),
		pixelToLonLat(ref, left, bottom)
	];
}

export interface ReferenceValidation {
	warnings: string[];
	maxResidualKm?: number;
}

export interface ReferenceLayerHandles {
	validation: ReferenceValidation;
}

const MAX_GEOREF_KM = 120;

export async function loadReference(map: Map, fixture: string): Promise<ReferenceLayerHandles> {
	const res = await fetch(fixtureUrl(fixture, 'ref.json'));
	if (!res.ok) throw new Error(`Failed to load ref.json for ${fixture}: ${res.status}`);
	const ref = (await res.json()) as GeorefRef;

	const warnings: string[] = [];
	const maxKm = ref.residuals?.maxKm ?? 0;
	if (maxKm > MAX_GEOREF_KM) {
		warnings.push(
			`Reference hidden — georef error ${maxKm.toFixed(0)} km (fix pipeline geographicBounds, then re-run map:import)`
		);
		return { validation: { warnings, maxResidualKm: maxKm } };
	}

	const imageUrl = fixtureUrl(fixture, 'map.png');
	const coords = imageCoordinates(ref);

	removeReference(map);

	map.addSource(SOURCE_ID, {
		type: 'image',
		url: imageUrl,
		coordinates: coords
	});

	map.addLayer({
		id: LAYER_ID,
		type: 'raster',
		source: SOURCE_ID,
		paint: {
			'raster-opacity': 0.55,
			'raster-fade-duration': 0
		}
	});

	return {
		validation: {
			warnings,
			maxResidualKm: ref.residuals?.maxKm
		}
	};
}

export function removeReference(map: Map): void {
	if (map.getLayer(LAYER_ID)) map.removeLayer(LAYER_ID);
	if (map.getSource(SOURCE_ID)) map.removeSource(SOURCE_ID);
}

export function setReferenceVisible(map: Map, visible: boolean): void {
	if (map.getLayer(LAYER_ID)) {
		map.setLayoutProperty(LAYER_ID, 'visibility', visible ? 'visible' : 'none');
	}
}
