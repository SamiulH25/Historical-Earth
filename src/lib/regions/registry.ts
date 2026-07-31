/** Sub-regional definitions for curation, camera framing, and timeline granularity. */

export type RegionBBox = [west: number, south: number, east: number, north: number];

export interface RegionDefinition {
	id: string;
	label: string;
	bbox: RegionBBox;
	defaultView: { center: [number, number]; zoom: number };
	/** ISO 3166-1 alpha-2 codes primarily covered by this region. */
	countryCodes: readonly string[];
}

export const WORLD_REGION_ID = 'world' as const;

/** Default globe view — full world at low zoom. */
export const WORLD_VIEW = {
	center: [10, 20] as [number, number],
	zoom: 1.4
};

export const REGIONS: Record<string, RegionDefinition> = {
	'us-canada': {
		id: 'us-canada',
		label: 'United States & Canada',
		bbox: [-175, 24, -50, 72],
		defaultView: { center: [-98, 45], zoom: 3.2 },
		countryCodes: ['US', 'CA', 'GL']
	},
	'caribbean-central-america': {
		id: 'caribbean-central-america',
		label: 'Caribbean & Central America',
		bbox: [-120, 5, -58, 28],
		defaultView: { center: [-85, 15], zoom: 3.5 },
		countryCodes: [
			'MX',
			'GT',
			'BZ',
			'HN',
			'NI',
			'CR',
			'PA',
			'CU',
			'HT',
			'DO',
			'JM',
			'BS',
			'BB',
			'AG',
			'GD',
			'KN',
			'LC',
			'VC',
			'DM',
			'TT',
			'PR',
			'VI',
			'KY',
			'AW',
			'CW',
			'SX',
			'BQ',
			'GP',
			'MQ',
			'BL',
			'MF',
			'PM',
			'TC',
			'BM',
			'AI',
			'MS',
			'VG'
		]
	},
	'south-america-north': {
		id: 'south-america-north',
		label: 'Northern South America',
		bbox: [-82, -5, -58, 13],
		defaultView: { center: [-68, 4], zoom: 3.8 },
		countryCodes: ['CO', 'VE', 'GY', 'SR', 'GF']
	},
	'brazil': {
		id: 'brazil',
		label: 'Brazil',
		bbox: [-74, -34, -34, 6],
		defaultView: { center: [-52, -12], zoom: 3.2 },
		countryCodes: ['BR']
	},
	'andean-southern-cone': {
		id: 'andean-southern-cone',
		label: 'Andes & Southern Cone',
		bbox: [-82, -56, -52, 2],
		defaultView: { center: [-65, -25], zoom: 3 },
		countryCodes: ['EC', 'PE', 'BO', 'CL', 'AR', 'UY', 'PY', 'FK']
	},
	'british-isles': {
		id: 'british-isles',
		label: 'British Isles',
		bbox: [-11, 49.5, 2.5, 61],
		defaultView: { center: [-2.5, 54.5], zoom: 5 },
		countryCodes: ['GB', 'IE', 'IM', 'JE', 'GG']
	},
	'western-europe': {
		id: 'western-europe',
		label: 'Western Europe',
		bbox: [-10, 36, 16, 56],
		defaultView: { center: [2, 47], zoom: 4.2 },
		countryCodes: ['FR', 'DE', 'IT', 'ES', 'PT', 'NL', 'BE', 'LU', 'CH', 'AT', 'MC', 'AD', 'LI', 'MT', 'SM', 'VA']
	},
	'nordics-baltics': {
		id: 'nordics-baltics',
		label: 'Nordics & Baltics',
		bbox: [4, 54, 32, 72],
		defaultView: { center: [18, 62], zoom: 3.8 },
		countryCodes: ['NO', 'SE', 'FI', 'DK', 'IS', 'EE', 'LV', 'LT']
	},
	'eastern-europe': {
		id: 'eastern-europe',
		label: 'Eastern Europe',
		bbox: [13, 41, 32, 56],
		defaultView: { center: [22, 49], zoom: 4.5 },
		countryCodes: [
			'PL',
			'CZ',
			'SK',
			'HU',
			'RO',
			'BG',
			'RS',
			'HR',
			'SI',
			'BA',
			'ME',
			'MK',
			'AL',
			'XK',
			'MD',
			'UA',
			'BY'
		]
	},
	'russia-caucasus': {
		id: 'russia-caucasus',
		label: 'Russia & Caucasus',
		bbox: [26, 38, 180, 82],
		defaultView: { center: [60, 58], zoom: 2.8 },
		countryCodes: ['RU', 'GE', 'AM', 'AZ']
	},
	'middle-east': {
		id: 'middle-east',
		label: 'Middle East',
		bbox: [25, 12, 65, 42],
		defaultView: { center: [44, 28], zoom: 4 },
		countryCodes: ['TR', 'SY', 'LB', 'IL', 'PS', 'JO', 'IQ', 'IR', 'SA', 'YE', 'OM', 'AE', 'QA', 'BH', 'KW', 'CY']
	},
	'north-africa': {
		id: 'north-africa',
		label: 'North Africa',
		bbox: [-18, 15, 40, 38],
		defaultView: { center: [10, 28], zoom: 4 },
		countryCodes: ['MA', 'DZ', 'TN', 'LY', 'EG', 'SD', 'EH', 'MR']
	},
	'west-africa': {
		id: 'west-africa',
		label: 'West Africa',
		bbox: [-18, 4, 16, 20],
		defaultView: { center: [-2, 12], zoom: 4.5 },
		countryCodes: [
			'SN',
			'GM',
			'GW',
			'GN',
			'SL',
			'LR',
			'CI',
			'GH',
			'TG',
			'BJ',
			'NG',
			'NE',
			'BF',
			'ML',
			'MR',
			'CV'
		]
	},
	'east-africa-horn': {
		id: 'east-africa-horn',
		label: 'East Africa & Horn',
		bbox: [28, -12, 52, 18],
		defaultView: { center: [38, 5], zoom: 4 },
		countryCodes: ['ET', 'ER', 'DJ', 'SO', 'KE', 'UG', 'TZ', 'RW', 'BI', 'SS']
	},
	'southern-africa': {
		id: 'southern-africa',
		label: 'Southern Africa',
		bbox: [10, -35, 42, -8],
		defaultView: { center: [26, -22], zoom: 4 },
		countryCodes: ['ZA', 'NA', 'BW', 'ZW', 'ZM', 'MW', 'MZ', 'LS', 'SZ', 'AO', 'CD', 'CG', 'GA', 'CM', 'CF', 'GQ', 'ST']
	},
	'south-asia': {
		id: 'south-asia',
		label: 'South Asia',
		bbox: [60, 5, 98, 38],
		defaultView: { center: [78, 22], zoom: 4 },
		countryCodes: ['IN', 'PK', 'BD', 'LK', 'NP', 'BT', 'MV', 'AF']
	},
	'china-taiwan-mongolia': {
		id: 'china-taiwan-mongolia',
		label: 'China, Taiwan & Mongolia',
		bbox: [73, 18, 135, 54],
		defaultView: { center: [104, 35], zoom: 3.5 },
		countryCodes: ['CN', 'TW', 'MN', 'HK', 'MO']
	},
	'japan-korea': {
		id: 'japan-korea',
		label: 'Japan & Korea',
		bbox: [124, 24, 146, 46],
		defaultView: { center: [136, 36], zoom: 4.5 },
		countryCodes: ['JP', 'KR', 'KP']
	},
	'southeast-asia': {
		id: 'southeast-asia',
		label: 'Southeast Asia',
		bbox: [92, -11, 142, 23],
		defaultView: { center: [115, 10], zoom: 3.8 },
		countryCodes: ['TH', 'VN', 'LA', 'KH', 'MM', 'MY', 'SG', 'ID', 'PH', 'BN', 'TL']
	},
	'oceania-pacific': {
		id: 'oceania-pacific',
		label: 'Oceania & Pacific',
		bbox: [110, -48, 180, 0],
		defaultView: { center: [145, -25], zoom: 3.2 },
		countryCodes: ['AU', 'NZ', 'PG', 'FJ', 'SB', 'VU', 'NC', 'PF', 'WS', 'TO', 'KI', 'FM', 'MH', 'PW', 'NR', 'TV']
	}
};

export const REGION_LIST = Object.values(REGIONS);

export function getRegion(id: string): RegionDefinition | undefined {
	return REGIONS[id];
}

export function regionForCountryCode(code: string): RegionDefinition | undefined {
	const upper = code.trim().toUpperCase();
	return REGION_LIST.find((r) => r.countryCodes.includes(upper));
}

export function isInRegionBBox(lon: number, lat: number, bbox: RegionBBox): boolean {
	const [west, south, east, north] = bbox;
	return lon >= west && lon <= east && lat >= south && lat <= north;
}
