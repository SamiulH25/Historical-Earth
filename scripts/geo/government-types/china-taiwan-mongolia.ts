import type { PolityMetadata } from '../government-types.js';

/** ISO 3166-1 alpha-2 → curated polity metadata (China, Taiwan & Mongolia). */
export const CHINA_TAIWAN_MONGOLIA_POLITY_METADATA: Record<string, PolityMetadata> = {
	CN: { governmentType: 'republic', polityType: 'nation' },
	TW: { governmentType: 'republic', polityType: 'nation' },
	MN: { governmentType: 'republic', polityType: 'nation' },
	HK: { governmentType: 'republic', polityType: 'territory' },
	MO: { governmentType: 'republic', polityType: 'territory' }
};
