/** Snapshot dates available in static/data/borders/. */
export const SNAPSHOT_DATES = [
	'1941-07-01',
	'1942-06-01',
	'1943-09-08',
	'1944-08-01',
	'1945-05-08'
] as const;

export type SnapshotDate = (typeof SNAPSHOT_DATES)[number];

/** Mapimport fixture directories under scripts/mapimport/fixtures/. */
export const FIXTURES = [
	'ww2-europe-1942-colored',
	'ww2-eastern-1942',
	'ww2-europe-1942-political',
	'ww2-europe-1942-nazi'
] as const;

export type FixtureName = (typeof FIXTURES)[number];

export const DEFAULT_SNAPSHOT_DATE: SnapshotDate = '1942-06-01';
export const DEFAULT_FIXTURE: FixtureName = 'ww2-europe-1942-colored';

export function borderSnapshotUrl(date: string): string {
	return `/data/borders/${date}.json`;
}

export function fixtureUrl(fixture: string, file: string): string {
	return `/fixtures/${fixture}/${file}`;
}
