import type { PolityMetadata } from '../government-types.js';

/** ISO 3166-1 alpha-2 → curated polity metadata (Japan & Korea). */
export const JAPAN_KOREA_POLITY_METADATA: Record<string, PolityMetadata> = {
	JP: { governmentType: 'constitutional_monarchy', polityType: 'nation' },
	KR: { governmentType: 'republic', polityType: 'nation' },
	KP: { governmentType: 'republic', polityType: 'nation' }
};
