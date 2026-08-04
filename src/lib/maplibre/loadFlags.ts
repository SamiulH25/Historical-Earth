import type { Map } from 'maplibre-gl';
import { flagIdForCountryCode, resolveFlagUrl } from '$lib/polity/flags';
import { computeFlagPixelRatio, imageDataDimensions } from './flagSizing';

const loadedFlags = new Set<string>();
const failedFlags = new Set<string>();

export function isFlagImageAvailable(flagId: string): boolean {
	return loadedFlags.has(flagId) && !failedFlags.has(flagId);
}

export async function ensureFlagImage(map: Map, flagId: string): Promise<void> {
	if (!flagId) return;
	if (failedFlags.has(flagId)) return;

	const url = resolveFlagUrl(flagId);
	try {
		const image = await map.loadImage(url);
		const { width, height } = imageDataDimensions(image.data);
		const pixelRatio = computeFlagPixelRatio(width, height);

		if (map.hasImage(flagId)) {
			const existing = map.getImage(flagId);
			if ((existing.pixelRatio ?? 1) === pixelRatio) {
				loadedFlags.add(flagId);
				return;
			}
			map.removeImage(flagId);
		}

		map.addImage(flagId, image.data, { pixelRatio });
		loadedFlags.add(flagId);
	} catch (error) {
		failedFlags.add(flagId);
		console.warn(`Failed to load flag image ${flagId} from ${url}`, error);
	}
}

export async function ensureFlagsForGeoJson(
	map: Map,
	geojson: GeoJSON.FeatureCollection,
	year?: number
): Promise<void> {
	const ids = new Set<string>();
	for (const feature of geojson.features) {
		const props = feature.properties ?? {};
		const fromProps = props.flagId;
		if (typeof fromProps === 'string' && fromProps) {
			ids.add(fromProps);
			continue;
		}
		const code = typeof props.countryCode === 'string' ? props.countryCode : undefined;
		const name =
			typeof props.name === 'string'
				? props.name
				: typeof props.polity === 'string'
					? props.polity
					: undefined;
		const flagId = flagIdForCountryCode(code, year, name);
		if (flagId) ids.add(flagId);
	}

	await Promise.all([...ids].map((id) => ensureFlagImage(map, id)));
}

/** Load flag PNGs on demand when symbol layers reference an image not yet registered. */
export function attachFlagImageMissingHandler(map: Map): () => void {
	const onMissing = (event: { id: string }) => {
		void ensureFlagImage(map, event.id).then(() => {
			map.triggerRepaint();
		});
	};
	map.on('styleimagemissing', onMissing);
	return () => {
		map.off('styleimagemissing', onMissing);
	};
}

export function clearFlagLoadCache(): void {
	loadedFlags.clear();
	failedFlags.clear();
}
