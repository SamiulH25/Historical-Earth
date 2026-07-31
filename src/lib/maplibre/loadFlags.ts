import type { Map } from 'maplibre-gl';
import { flagIdForCountryCode, resolveFlagUrl } from '$lib/polity/flags';

const loadedFlags = new Set<string>();

export async function ensureFlagImage(map: Map, flagId: string): Promise<void> {
	if (!flagId || loadedFlags.has(flagId) || map.hasImage(flagId)) {
		if (flagId) loadedFlags.add(flagId);
		return;
	}

	const url = resolveFlagUrl(flagId);
	try {
		const image = await map.loadImage(url);
		if (!map.hasImage(flagId)) {
			map.addImage(flagId, image.data, { pixelRatio: 1 });
		}
		loadedFlags.add(flagId);
	} catch (error) {
		console.warn(`Failed to load flag image ${flagId} from ${url}`, error);
	}
}

export async function ensureFlagsForGeoJson(
	map: Map,
	geojson: GeoJSON.FeatureCollection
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
		const flagId = flagIdForCountryCode(code);
		if (flagId) ids.add(flagId);
	}

	await Promise.all([...ids].map((id) => ensureFlagImage(map, id)));
}

export function clearFlagLoadCache(): void {
	loadedFlags.clear();
}
