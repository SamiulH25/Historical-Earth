import type { Feature, FeatureCollection } from 'geojson';
import { fixtureUrl } from '../lib/paths';
import { colorForFeature } from '../lib/colors';

export interface ImageViewHandles {
	featureCount: number;
}

function drawRing(
	ctx: CanvasRenderingContext2D,
	ring: [number, number][],
	fill: string
): void {
	if (ring.length < 3) return;
	ctx.beginPath();
	ctx.moveTo(ring[0]![0], ring[0]![1]);
	for (let i = 1; i < ring.length; i++) {
		ctx.lineTo(ring[i]![0], ring[i]![1]);
	}
	ctx.closePath();
	ctx.fillStyle = fill;
	ctx.globalAlpha = 0.35;
	ctx.fill();
	ctx.globalAlpha = 1;
	ctx.strokeStyle = fill;
	ctx.lineWidth = 2;
	ctx.stroke();
}

function walkRings(geometry: Feature['geometry'], fn: (ring: [number, number][]) => void): void {
	if (!geometry) return;
	if (geometry.type === 'Polygon') {
		const ring = geometry.coordinates[0] as [number, number][];
		if (ring) fn(ring);
	} else if (geometry.type === 'MultiPolygon') {
		for (const poly of geometry.coordinates) {
			const ring = poly[0] as [number, number][];
			if (ring) fn(ring);
		}
	}
}

export async function loadImageView(
	canvas: HTMLCanvasElement,
	fixture: string
): Promise<ImageViewHandles> {
	const [imgRes, geoRes] = await Promise.all([
		fetch(fixtureUrl(fixture, 'map.png')),
		fetch(fixtureUrl(fixture, 'borders-pixel.geojson'))
	]);
	if (!imgRes.ok) throw new Error(`Failed to load map.png: ${imgRes.status}`);
	if (!geoRes.ok) throw new Error(`Failed to load borders-pixel.geojson: ${geoRes.status}`);

	const blob = await imgRes.blob();
	const img = await createImageBitmap(blob);
	const geojson = (await geoRes.json()) as FeatureCollection;

	canvas.width = img.width;
	canvas.height = img.height;
	const ctx = canvas.getContext('2d');
	if (!ctx) throw new Error('Canvas 2D unavailable');

	ctx.clearRect(0, 0, canvas.width, canvas.height);
	ctx.drawImage(img, 0, 0);

	for (const feature of geojson.features) {
		const fill = colorForFeature(feature.properties ?? {});
		walkRings(feature.geometry, (ring) => drawRing(ctx, ring, fill));
	}

	return { featureCount: geojson.features.length };
}

export function clearImageView(canvas: HTMLCanvasElement): void {
	const ctx = canvas.getContext('2d');
	if (!ctx) return;
	ctx.clearRect(0, 0, canvas.width, canvas.height);
}
