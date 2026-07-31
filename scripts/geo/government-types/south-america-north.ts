import type { PolityMetadata } from '../government-types.js';

/** ISO 3166-1 alpha-2 → curated polity metadata (Northern South America). */
export const SOUTH_AMERICA_NORTH_POLITY_METADATA: Record<string, PolityMetadata> = {
	CO: { governmentType: 'republic', polityType: 'nation' },
	VE: { governmentType: 'federal_republic', polityType: 'nation' },
	GY: { governmentType: 'republic', polityType: 'nation' },
	SR: { governmentType: 'republic', polityType: 'nation' },
	GF: { governmentType: 'republic', polityType: 'overseas_region' }
};
