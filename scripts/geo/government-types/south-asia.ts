import type { PolityMetadata } from '../government-types.js';

/** ISO 3166-1 alpha-2 → curated polity metadata (South Asia). */
export const SA_POLITY_METADATA: Record<string, PolityMetadata> = {
	IN: { governmentType: 'federal_republic', polityType: 'nation' },
	PK: { governmentType: 'federal_republic', polityType: 'nation' },
	BD: { governmentType: 'republic', polityType: 'nation' },
	LK: { governmentType: 'republic', polityType: 'nation' },
	NP: { governmentType: 'federal_republic', polityType: 'nation' },
	BT: { governmentType: 'constitutional_monarchy', polityType: 'kingdom' },
	MV: { governmentType: 'republic', polityType: 'nation' },
	AF: { governmentType: 'republic', polityType: 'nation' }
};
