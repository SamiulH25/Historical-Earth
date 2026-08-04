/**
 * Sub-year border snapshot dates for major European war and treaty transitions.
 * These supplement year-level anchors in `WORLD_BORDER_ANCHOR_YEARS`.
 */
export const WAR_TRANSITION_SNAPSHOT_DATES = [
	'1648-10-24', // Peace of Westphalia
	'1713-04-11', // Treaty of Utrecht
	'1763-02-10', // Treaty of Paris (Seven Years' War)
	'1815-06-09', // Congress of Vienna
	'1871-01-18', // German unification (proclamation)
	'1871-05-10', // Treaty of Frankfurt
	'1918-11-11', // Armistice
	'1919-06-28', // Treaty of Versailles
	'1920-06-04', // Treaty of Trianon
	'1923-07-24' // Treaty of Lausanne
] as const;

/** When a snapshot year has a preferred sub-year date, use it instead of Jan 1. */
export const SUB_YEAR_SNAPSHOT_DATES_BY_YEAR: Readonly<Record<number, readonly string[]>> = {
	1648: ['1648-10-24'],
	1713: ['1713-04-11'],
	1763: ['1763-02-10'],
	1815: ['1815-06-09'],
	1871: ['1871-01-18', '1871-05-10'],
	1918: ['1918-11-11'],
	1919: ['1919-06-28'],
	1920: ['1920-06-04'],
	1923: ['1923-07-24'],
	1939: ['1939-09-01'],
	1945: ['1945-05-08']
};

/** Extra anchor years needed for sub-year snapshots not already in WORLD_BORDER_ANCHOR_YEARS. */
export const WAR_TRANSITION_ANCHOR_YEARS = [1713, 1919, 1920, 1923] as const;
