import type { PolityMetadata } from '../government-types.js';

/** ISO 3166-1 alpha-2 → curated polity metadata (Nordics & Baltics). */
export const NORDICS_BALTICS_POLITY_METADATA: Record<string, PolityMetadata> = {
	NO: { governmentType: 'constitutional_monarchy', polityType: 'kingdom' },
	SE: { governmentType: 'constitutional_monarchy', polityType: 'kingdom' },
	FI: { governmentType: 'republic', polityType: 'nation' },
	DK: { governmentType: 'constitutional_monarchy', polityType: 'kingdom' },
	IS: { governmentType: 'republic', polityType: 'nation' },
	EE: { governmentType: 'republic', polityType: 'nation' },
	LV: { governmentType: 'republic', polityType: 'nation' },
	LT: { governmentType: 'republic', polityType: 'nation' }
};
