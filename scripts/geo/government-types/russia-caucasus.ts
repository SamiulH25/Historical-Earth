import type { PolityMetadata } from '../government-types.js';

/** ISO 3166-1 alpha-2 → curated polity metadata (Russia & Caucasus). */
export const RUSSIA_CAUCASUS_POLITY_METADATA: Record<string, PolityMetadata> = {
	RU: { governmentType: 'republic', polityType: 'nation' },
	GE: { governmentType: 'republic', polityType: 'nation' },
	AM: { governmentType: 'republic', polityType: 'nation' },
	AZ: { governmentType: 'republic', polityType: 'nation' }
};
