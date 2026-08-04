/**
 * Curated government metadata for admin-0 features.
 * Natural Earth has no government type — this mapping is maintained by the project.
 */

import { ANDEAN_SOUTHERN_CONE_POLITY_METADATA } from './government-types/andean-southern-cone.js';
import { BRAZIL_POLITY_METADATA } from './government-types/brazil.js';
import { BRITISH_ISLES_POLITY_METADATA } from './government-types/british-isles.js';
import { CHINA_TAIWAN_MONGOLIA_POLITY_METADATA } from './government-types/china-taiwan-mongolia.js';
import { EAST_AFRICA_HORN_POLITY_METADATA } from './government-types/east-africa-horn.js';
import { EASTERN_EUROPE_POLITY_METADATA } from './government-types/eastern-europe.js';
import { JAPAN_KOREA_POLITY_METADATA } from './government-types/japan-korea.js';
import { MIDDLE_EAST_POLITY_METADATA } from './government-types/middle-east.js';
import { NORDICS_BALTICS_POLITY_METADATA } from './government-types/nordics-baltics.js';
import { NORTH_AFRICA_POLITY_METADATA } from './government-types/north-africa.js';
import { OCEANIA_PACIFIC_POLITY_METADATA } from './government-types/oceania-pacific.js';
import { RUSSIA_CAUCASUS_POLITY_METADATA } from './government-types/russia-caucasus.js';
import { SA_POLITY_METADATA } from './government-types/south-asia.js';
import { SOUTHERN_AFRICA_POLITY_METADATA } from './government-types/southern-africa.js';
import { WEST_AFRICA_POLITY_METADATA } from './government-types/west-africa.js';
import { SOUTH_AMERICA_NORTH_POLITY_METADATA } from './government-types/south-america-north.js';
import { SOUTHEAST_ASIA_POLITY_METADATA } from './government-types/southeast-asia.js';
import { WESTERN_EUROPE_POLITY_METADATA } from './government-types/western-europe.js';

/** Form of government — extensible for historical polities in later snapshots. */
export type GovernmentType =
	| 'federal_republic'
	| 'republic'
	| 'constitutional_monarchy'
	| 'monarchy'
	| 'federation'
	| 'commune';

/**
 * Polity classification for timeline overlays (nations today; kingdoms/empires later).
 */
export type PolityType =
	| 'nation'
	| 'empire'
	| 'kingdom'
	| 'duchy'
	| 'colony'
	| 'territory'
	| 'dependency'
	| 'constituent_country'
	| 'overseas_collectivity'
	| 'overseas_region'
	| 'confederacy';

export interface PolityMetadata {
	governmentType: GovernmentType;
	polityType: PolityType;
}

/** ISO 3166-1 alpha-2 → curated polity metadata (2020-era North America). */
const NA_POLITY_METADATA: Record<string, PolityMetadata> = {
	// Independent nations
	US: { governmentType: 'federal_republic', polityType: 'nation' },
	CA: { governmentType: 'constitutional_monarchy', polityType: 'nation' },
	MX: { governmentType: 'federal_republic', polityType: 'nation' },
	CU: { governmentType: 'republic', polityType: 'nation' },
	GT: { governmentType: 'republic', polityType: 'nation' },
	BZ: { governmentType: 'constitutional_monarchy', polityType: 'nation' },
	HN: { governmentType: 'republic', polityType: 'nation' },
	NI: { governmentType: 'republic', polityType: 'nation' },
	CR: { governmentType: 'republic', polityType: 'nation' },
	PA: { governmentType: 'republic', polityType: 'nation' },
	SV: { governmentType: 'republic', polityType: 'nation' },
	HT: { governmentType: 'republic', polityType: 'nation' },
	GY: { governmentType: 'republic', polityType: 'nation' },
	DO: { governmentType: 'republic', polityType: 'nation' },
	JM: { governmentType: 'constitutional_monarchy', polityType: 'nation' },
	TT: { governmentType: 'constitutional_monarchy', polityType: 'nation' },
	BS: { governmentType: 'constitutional_monarchy', polityType: 'nation' },
	AG: { governmentType: 'constitutional_monarchy', polityType: 'nation' },
	BB: { governmentType: 'constitutional_monarchy', polityType: 'nation' },
	GD: { governmentType: 'constitutional_monarchy', polityType: 'nation' },
	KN: { governmentType: 'constitutional_monarchy', polityType: 'nation' },
	LC: { governmentType: 'constitutional_monarchy', polityType: 'nation' },
	VC: { governmentType: 'constitutional_monarchy', polityType: 'nation' },
	DM: { governmentType: 'constitutional_monarchy', polityType: 'nation' },
	GL: { governmentType: 'constitutional_monarchy', polityType: 'constituent_country' },

	// United States territories
	PR: { governmentType: 'republic', polityType: 'territory' },
	VI: { governmentType: 'republic', polityType: 'territory' },

	// British Overseas Territories
	AI: { governmentType: 'constitutional_monarchy', polityType: 'dependency' },
	BM: { governmentType: 'constitutional_monarchy', polityType: 'dependency' },
	KY: { governmentType: 'constitutional_monarchy', polityType: 'dependency' },
	VG: { governmentType: 'constitutional_monarchy', polityType: 'dependency' },
	TC: { governmentType: 'constitutional_monarchy', polityType: 'dependency' },
	MS: { governmentType: 'constitutional_monarchy', polityType: 'dependency' },

	// Kingdom of the Netherlands constituent countries
	AW: { governmentType: 'constitutional_monarchy', polityType: 'constituent_country' },
	CW: { governmentType: 'constitutional_monarchy', polityType: 'constituent_country' },
	SX: { governmentType: 'constitutional_monarchy', polityType: 'constituent_country' },
	BQ: { governmentType: 'constitutional_monarchy', polityType: 'constituent_country' },

	// French overseas collectivities / regions
	PM: { governmentType: 'republic', polityType: 'overseas_collectivity' },
	MF: { governmentType: 'republic', polityType: 'overseas_collectivity' },
	BL: { governmentType: 'republic', polityType: 'overseas_collectivity' },
	GP: { governmentType: 'republic', polityType: 'overseas_region' },
	MQ: { governmentType: 'republic', polityType: 'overseas_region' },

	// Historical polities (scenario overlays)
	CSA: { governmentType: 'federation', polityType: 'confederacy' },
	TX: { governmentType: 'republic', polityType: 'nation' },
	// WW2 occupation zones (scenario overlays)
	VFR: { governmentType: 'republic', polityType: 'nation' },
	GOF: { governmentType: 'monarchy', polityType: 'territory' },
	GOP: { governmentType: 'monarchy', polityType: 'territory' },
	SOP: { governmentType: 'republic', polityType: 'territory' },
	RSI: { governmentType: 'republic', polityType: 'nation' },
	ITK: { governmentType: 'monarchy', polityType: 'kingdom' }
};

const POLITY_METADATA: Record<string, PolityMetadata> = {
	...NA_POLITY_METADATA,
	...ANDEAN_SOUTHERN_CONE_POLITY_METADATA,
	...BRAZIL_POLITY_METADATA,
	...BRITISH_ISLES_POLITY_METADATA,
	...CHINA_TAIWAN_MONGOLIA_POLITY_METADATA,
	...EAST_AFRICA_HORN_POLITY_METADATA,
	...EASTERN_EUROPE_POLITY_METADATA,
	...JAPAN_KOREA_POLITY_METADATA,
	...MIDDLE_EAST_POLITY_METADATA,
	...NORDICS_BALTICS_POLITY_METADATA,
	...NORTH_AFRICA_POLITY_METADATA,
	...OCEANIA_PACIFIC_POLITY_METADATA,
	...RUSSIA_CAUCASUS_POLITY_METADATA,
	...SA_POLITY_METADATA,
	...SOUTH_AMERICA_NORTH_POLITY_METADATA,
	...SOUTHERN_AFRICA_POLITY_METADATA,
	...WEST_AFRICA_POLITY_METADATA,
	...WESTERN_EUROPE_POLITY_METADATA,
	...SOUTHEAST_ASIA_POLITY_METADATA
};

const DEFAULT_METADATA: PolityMetadata = {
	governmentType: 'republic',
	polityType: 'nation'
};

import { getEraPolityMetadata } from '../../src/lib/polity/government-eras.js';

export function getPolityMetadata(countryCode: string, year?: number): PolityMetadata {
	const code = countryCode.trim().toUpperCase();
	const base = POLITY_METADATA[code] ?? DEFAULT_METADATA;
	if (year === undefined) return base;
	return getEraPolityMetadata(code, year, base);
}
