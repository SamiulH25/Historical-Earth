import type { PolityMetadata } from '../government-types.js';

/** ISO 3166-1 alpha-2 → curated polity metadata (Oceania & Pacific). */
export const OCEANIA_PACIFIC_POLITY_METADATA: Record<string, PolityMetadata> = {
	AU: { governmentType: 'constitutional_monarchy', polityType: 'nation' },
	NZ: { governmentType: 'constitutional_monarchy', polityType: 'nation' },
	PG: { governmentType: 'constitutional_monarchy', polityType: 'nation' },
	FJ: { governmentType: 'republic', polityType: 'nation' },
	SB: { governmentType: 'constitutional_monarchy', polityType: 'nation' },
	VU: { governmentType: 'republic', polityType: 'nation' },
	WS: { governmentType: 'monarchy', polityType: 'nation' },
	TO: { governmentType: 'constitutional_monarchy', polityType: 'kingdom' },
	KI: { governmentType: 'republic', polityType: 'nation' },
	FM: { governmentType: 'federal_republic', polityType: 'nation' },
	MH: { governmentType: 'republic', polityType: 'nation' },
	PW: { governmentType: 'republic', polityType: 'nation' },
	NR: { governmentType: 'republic', polityType: 'nation' },
	TV: { governmentType: 'constitutional_monarchy', polityType: 'nation' },
	NC: { governmentType: 'republic', polityType: 'overseas_collectivity' },
	PF: { governmentType: 'republic', polityType: 'overseas_collectivity' }
};
