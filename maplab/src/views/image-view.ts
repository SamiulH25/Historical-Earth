import type { Feature, FeatureCollection } from 'geojson';
import { fixtureUrl } from '../lib/paths';
import { colorForFeature } from '../lib/colors';
import { nearestPaletteRegion, paletteSnippet, rgbToHex } from '../lib/sample-color';

export interface ImageViewHandles {
	featureCount: number;
	dispose: () => void;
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
	fixture: string,
	onSample?: (payload: { hex: string; regionId: string | null; snippet: string }) => void
): Promise<ImageViewHandles> {
	const [imgRes, geoRes, palRes] = await Promise.all([
		fetch(fixtureUrl(fixture, 'map.png')),
		fetch(fixtureUrl(fixture, 'borders-pixel.geojson')),
		fetch(fixtureUrl(fixture, 'palette.json'))
	]);
	if (!imgRes.ok) throw new Error(`Failed to load map.png: ${imgRes.status}`);
	if (!geoRes.ok) throw new Error(`Failed to load borders-pixel.geojson: ${geoRes.status}`);

	const blob = await imgRes.blob();
	const img = await createImageBitmap(blob);
	const geojson = (await geoRes.json()) as FeatureCollection;
	const palette = palRes.ok
		? ((await palRes.json()) as { regions: { id: string; rgb: [number, number, number] }[] })
		: { regions: [] };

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

	const onClick = (ev: MouseEvent) => {
		const rect = canvas.getBoundingClientRect();
		const scaleX = canvas.width / rect.width;
		const scaleY = canvas.height / rect.height;
		const x = Math.floor((ev.clientX - rect.left) * scaleX);
		const y = Math.floor((ev.clientY - rect.top) * scaleY);
		if (x < 0 || y < 0 || x >= canvas.width || y >= canvas.height) return;
		const pixel = ctx.getImageData(x, y, 1, 1).data;
		const r = pixel[0]!;
		const g = pixel[1]!;
		const b = pixel[2]!;
		const hex = rgbToHex(r, g, b);
		const nearest = nearestPaletteRegion(r, g, b, palette.regions ?? []);
		onSample?.({
			hex,
			regionId: nearest?.id ?? null,
			snippet: paletteSnippet(nearest?.id ?? 'new-region', [r, g, b])
		});
	};
	canvas.addEventListener('click', onClick);

	return {
		featureCount: geojson.features.length,
		dispose: () => canvas.removeEventListener('click', onClick)
	};
}

export function clearImageView(canvas: HTMLCanvasElement): void {
	const ctx = canvas.getContext('2d');
	if (!ctx) return;
	ctx.clearRect(0, 0, canvas.width, canvas.height);
}
