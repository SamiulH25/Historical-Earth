import type { PolityMetadata } from '../government-types.js';

/** ISO 3166-1 alpha-2 → curated polity metadata (Southern Africa). */
export const SOUTHERN_AFRICA_POLITY_METADATA: Record<string, PolityMetadata> = {
	ZA: { governmentType: 'republic', polityType: 'nation' },
	NA: { governmentType: 'republic', polityType: 'nation' },
	BW: { governmentType: 'republic', polityType: 'nation' },
	ZW: { governmentType: 'republic', polityType: 'nation' },
	ZM: { governmentType: 'republic', polityType: 'nation' },
	MW: { governmentType: 'republic', polityType: 'nation' },
	MZ: { governmentType: 'republic', polityType: 'nation' },
	LS: { governmentType: 'constitutional_monarchy', polityType: 'kingdom' },
	SZ: { governmentType: 'monarchy', polityType: 'kingdom' },
	AO: { governmentType: 'republic', polityType: 'nation' },
	CD: { governmentType: 'republic', polityType: 'nation' },
	CG: { governmentType: 'republic', polityType: 'nation' },
	GA: { governmentType: 'republic', polityType: 'nation' },
	CM: { governmentType: 'republic', polityType: 'nation' },
	CF: { governmentType: 'republic', polityType: 'nation' },
	GQ: { governmentType: 'republic', polityType: 'nation' },
	ST: { governmentType: 'republic', polityType: 'nation' }
};
