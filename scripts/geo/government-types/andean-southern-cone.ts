import type { PolityMetadata } from '../government-types.js';

/** ISO 3166-1 alpha-2 → curated polity metadata (Andes & Southern Cone). */
export const ANDEAN_SOUTHERN_CONE_POLITY_METADATA: Record<string, PolityMetadata> = {
	EC: { governmentType: 'republic', polityType: 'nation' },
	PE: { governmentType: 'republic', polityType: 'nation' },
	BO: { governmentType: 'republic', polityType: 'nation' },
	CL: { governmentType: 'republic', polityType: 'nation' },
	AR: { governmentType: 'federal_republic', polityType: 'nation' },
	UY: { governmentType: 'republic', polityType: 'nation' },
	PY: { governmentType: 'republic', polityType: 'nation' },
	FK: { governmentType: 'constitutional_monarchy', polityType: 'dependency' }
};
