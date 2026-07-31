import type { PolityMetadata } from '../government-types.js';

/** ISO 3166-1 alpha-2 → curated polity metadata (Middle East). */
export const MIDDLE_EAST_POLITY_METADATA: Record<string, PolityMetadata> = {
	TR: { governmentType: 'republic', polityType: 'nation' },
	SY: { governmentType: 'republic', polityType: 'nation' },
	LB: { governmentType: 'republic', polityType: 'nation' },
	IL: { governmentType: 'republic', polityType: 'nation' },
	PS: { governmentType: 'republic', polityType: 'nation' },
	JO: { governmentType: 'constitutional_monarchy', polityType: 'kingdom' },
	IQ: { governmentType: 'federal_republic', polityType: 'nation' },
	IR: { governmentType: 'republic', polityType: 'nation' },
	SA: { governmentType: 'monarchy', polityType: 'kingdom' },
	YE: { governmentType: 'republic', polityType: 'nation' },
	OM: { governmentType: 'monarchy', polityType: 'kingdom' },
	AE: { governmentType: 'federation', polityType: 'nation' },
	QA: { governmentType: 'monarchy', polityType: 'nation' },
	BH: { governmentType: 'monarchy', polityType: 'kingdom' },
	KW: { governmentType: 'constitutional_monarchy', polityType: 'nation' },
	CY: { governmentType: 'republic', polityType: 'nation' },
	EG: { governmentType: 'republic', polityType: 'nation' }
};
