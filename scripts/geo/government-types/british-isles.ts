import type { PolityMetadata } from '../government-types.js';

/** ISO 3166-1 alpha-2 → curated polity metadata (British Isles). */
export const BRITISH_ISLES_POLITY_METADATA: Record<string, PolityMetadata> = {
	GB: { governmentType: 'constitutional_monarchy', polityType: 'nation' },
	IE: { governmentType: 'republic', polityType: 'nation' },
	IM: { governmentType: 'constitutional_monarchy', polityType: 'dependency' },
	JE: { governmentType: 'constitutional_monarchy', polityType: 'dependency' },
	GG: { governmentType: 'constitutional_monarchy', polityType: 'dependency' }
};
