import type { PolityMetadata } from '../government-types.js';

/** ISO 3166-1 alpha-2 → curated polity metadata (Southeast Asia). */
export const SOUTHEAST_ASIA_POLITY_METADATA: Record<string, PolityMetadata> = {
	TH: { governmentType: 'constitutional_monarchy', polityType: 'kingdom' },
	VN: { governmentType: 'republic', polityType: 'nation' },
	LA: { governmentType: 'republic', polityType: 'nation' },
	KH: { governmentType: 'constitutional_monarchy', polityType: 'kingdom' },
	MM: { governmentType: 'republic', polityType: 'nation' },
	MY: { governmentType: 'constitutional_monarchy', polityType: 'nation' },
	SG: { governmentType: 'republic', polityType: 'nation' },
	ID: { governmentType: 'republic', polityType: 'nation' },
	PH: { governmentType: 'republic', polityType: 'nation' },
	BN: { governmentType: 'monarchy', polityType: 'kingdom' },
	TL: { governmentType: 'republic', polityType: 'nation' }
};
