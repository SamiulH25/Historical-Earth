import type { PolityMetadata } from '../government-types.js';

/** ISO 3166-1 alpha-2 → curated polity metadata (East Africa & Horn). */
export const EAST_AFRICA_HORN_POLITY_METADATA: Record<string, PolityMetadata> = {
	ET: { governmentType: 'federal_republic', polityType: 'nation' },
	ER: { governmentType: 'republic', polityType: 'nation' },
	DJ: { governmentType: 'republic', polityType: 'nation' },
	SO: { governmentType: 'republic', polityType: 'nation' },
	KE: { governmentType: 'republic', polityType: 'nation' },
	UG: { governmentType: 'republic', polityType: 'nation' },
	TZ: { governmentType: 'republic', polityType: 'nation' },
	RW: { governmentType: 'republic', polityType: 'nation' },
	BI: { governmentType: 'republic', polityType: 'nation' },
	SS: { governmentType: 'republic', polityType: 'nation' },
	MG: { governmentType: 'republic', polityType: 'nation' }
};
