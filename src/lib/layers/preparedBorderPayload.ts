import type { FeatureCollection } from 'geojson';
import type { RichCardContent } from './types';

export type BorderQuality = 'scrub-filter' | 'preview' | 'full';

export type PreparedPreviewPayload = {
	quality: 'preview';
	snapshotDate: string;
	borderData: FeatureCollection;
};

export type PreparedBorderPayload = {
	quality: 'full';
	snapshotDate: string;
	leaderYear: number;
	borderData: FeatureCollection;
	labelData: FeatureCollection;
	pickables: Array<{ pickId: string; card: RichCardContent }>;
};

export function preparedScrubKey(snapshotDate: string): string {
	return `scrub:${snapshotDate}`;
}

/** @deprecated Atlas scrub path retired — use preparedScrubKey */
export function preparedAtlasKey(snapshotDate: string): string {
	return preparedScrubKey(snapshotDate);
}

export function preparedPreviewKey(snapshotDate: string): string {
	return `preview:${snapshotDate}`;
}

export function preparedFullKey(snapshotDate: string, leaderYear: number): string {
	return `full:${snapshotDate}:${leaderYear}`;
}

/** @deprecated Use preparedFullKey */
export function preparedBorderKey(snapshotDate: string, leaderYear: number): string {
	return preparedFullKey(snapshotDate, leaderYear);
}
