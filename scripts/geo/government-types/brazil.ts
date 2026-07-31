import type { PolityMetadata } from '../government-types.js';

/** ISO 3166-1 alpha-2 → curated polity metadata (Brazil). */
export const BRAZIL_POLITY_METADATA: Record<string, PolityMetadata> = {
	BR: { governmentType: 'federal_republic', polityType: 'nation' }
};
