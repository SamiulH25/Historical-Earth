import type { PolityMetadata } from '../government-types.js';

/** ISO 3166-1 alpha-2 → curated polity metadata (Western Europe). */
export const WESTERN_EUROPE_POLITY_METADATA: Record<string, PolityMetadata> = {
	FR: { governmentType: 'republic', polityType: 'nation' },
	DE: { governmentType: 'federal_republic', polityType: 'nation' },
	DD: { governmentType: 'republic', polityType: 'nation' },
	IT: { governmentType: 'republic', polityType: 'nation' },
	ES: { governmentType: 'constitutional_monarchy', polityType: 'nation' },
	PT: { governmentType: 'republic', polityType: 'nation' },
	NL: { governmentType: 'constitutional_monarchy', polityType: 'nation' },
	BE: { governmentType: 'constitutional_monarchy', polityType: 'nation' },
	LU: { governmentType: 'constitutional_monarchy', polityType: 'nation' },
	CH: { governmentType: 'federation', polityType: 'nation' },
	AT: { governmentType: 'federal_republic', polityType: 'nation' },
	MC: { governmentType: 'monarchy', polityType: 'nation' },
	AD: { governmentType: 'monarchy', polityType: 'nation' },
	LI: { governmentType: 'monarchy', polityType: 'nation' },
	MT: { governmentType: 'republic', polityType: 'nation' },
	SM: { governmentType: 'republic', polityType: 'nation' },
	VA: { governmentType: 'monarchy', polityType: 'nation' }
};
