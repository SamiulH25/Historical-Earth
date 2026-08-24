import type { Feature, FeatureCollection, MultiPolygon, Polygon } from 'geojson';
import { polityFillColor, politySortKey } from '$lib/layers/polityColors';
import { formatPolityDisplayName } from '$lib/polity/displayNames';
import { PICK_ID_PROPERTY } from '$lib/layers/types';

/** Compact geometry: P=Polygon, M=MultiPolygon with 1-decimal quantized coords. */
export type CompactGeometry = ['P', number[][][]] | ['M', number[][][][]];

/** [polityId, countryCode, name, geometry] */
export type CompactPolity = [string, string, string, CompactGeometry];

export type BorderAtlasChunk = {
	era: string;
	dates: string[];
	snapshots: Record<string, CompactPolity[]>;
};

export const ATLAS_ERAS = ['1000-1599', '1600-1799', '1800-1899', '1900-1949', '1950+'] as const;
export type AtlasEra = (typeof ATLAS_ERAS)[number];

export type ScrubIndexFile = {
	dates: string[];
	dateToIndex: Record<string, number>;
	eraRanges: Record<AtlasEra, [number, number]>;
	eras: AtlasEra[];
};

export function eraForSnapshotDate(date: string): AtlasEra {
	const year = Number(date.slice(0, 4));
	if (year < 1600) return '1000-1599';
	if (year < 1800) return '1600-1799';
	if (year < 1900) return '1800-1899';
	if (year < 1950) return '1900-1949';
	return '1950+';
}

export function expandCompactGeometry(compact: CompactGeometry): Polygon | MultiPolygon {
	if (compact[0] === 'P') {
		return { type: 'Polygon', coordinates: compact[1] };
	}
	return { type: 'MultiPolygon', coordinates: compact[1] };
}

const PICK_ID_PREFIX = 'polity:';

export function decodeAtlasSnapshot(
	snapshotDate: string,
	polities: CompactPolity[]
): FeatureCollection {
	const features: Feature[] = [];

	for (const [rawId, countryCode, rawName, compactGeom] of polities) {
		const name = formatPolityDisplayName(rawName);
		const code = countryCode || undefined;
		const pickId = rawId.startsWith(PICK_ID_PREFIX)
			? rawId
			: code
				? `${PICK_ID_PREFIX}${code}`
				: `${PICK_ID_PREFIX}${name}`;

		features.push({
			type: 'Feature',
			id: pickId,
			geometry: expandCompactGeometry(compactGeom),
			properties: {
				name,
				polity: name,
				...(code ? { countryCode: code } : {}),
				[PICK_ID_PROPERTY]: pickId,
				fillColor: polityFillColor(name, code),
				sortKey: politySortKey(code),
				atlas: true
			}
		});
	}

	return { type: 'FeatureCollection', features };
}

export function isBorderAtlasChunk(value: unknown): value is BorderAtlasChunk {
	if (!value || typeof value !== 'object') return false;
	const chunk = value as BorderAtlasChunk;
	return (
		typeof chunk.era === 'string' &&
		Array.isArray(chunk.dates) &&
		chunk.snapshots !== null &&
		typeof chunk.snapshots === 'object'
	);
}
