import type { PolityMetadata } from '../government-types.js';

/** ISO 3166-1 alpha-2 → curated polity metadata (North Africa). */
export const NORTH_AFRICA_POLITY_METADATA: Record<string, PolityMetadata> = {
	MA: { governmentType: 'constitutional_monarchy', polityType: 'kingdom' },
	DZ: { governmentType: 'republic', polityType: 'nation' },
	TN: { governmentType: 'republic', polityType: 'nation' },
	LY: { governmentType: 'republic', polityType: 'nation' },
	EG: { governmentType: 'republic', polityType: 'nation' },
	SD: { governmentType: 'republic', polityType: 'nation' },
	EH: { governmentType: 'republic', polityType: 'nation' },
	MR: { governmentType: 'republic', polityType: 'nation' }
};
