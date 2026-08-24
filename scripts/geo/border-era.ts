/** Natural Earth fully replaces other sources from this year onward. */
export const MODERN_FROM = 2020;

/** CShapes 2.1 primary era (inclusive). */
export const CSHAPES_FROM = 1886;
export const CSHAPES_TO = 2019;

/** Cliopatria primary era upper bound (inclusive). */
export const CLIOPATRIA_MAX = 1885;

/**
 * Earliest year emitted in border snapshots. Matches `TIME_RANGE_START` in the app.
 * Medieval era (1000–1599): Cliopatria + historical-basemaps + placeholder polities.
 */
export const BORDER_SNAPSHOT_MIN_YEAR = 1000;

/** Placeholder anchor years for future medieval expansion (Cliopatria / OHM). */
export const MEDIEVAL_ANCHOR_YEARS = [1000, 1200, 1300, 1400, 1500] as const;

export type BorderEra = 'modern' | 'cshapes' | 'cliopatria';

export function getBorderEra(year: number): BorderEra {
	if (year >= MODERN_FROM) return 'modern';
	if (year >= CSHAPES_FROM && year <= CSHAPES_TO) return 'cshapes';
	return 'cliopatria';
}
