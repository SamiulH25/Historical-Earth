import type { GranularityRule } from '../../../../src/lib/types/data.js';
import { EASTERN_EUROPE_LEADER_TERMS } from '../../../../src/lib/polity/leaders/eastern-europe.js';
import { EASTERN_EUROPE_POLITY_METADATA } from '../../government-types/eastern-europe.js';
import type { RegionalCurationBundle } from '../merge.js';

const bundle: RegionalCurationBundle = {
	border: {
		nameCountryCode: {
			// Greece
			Greece: 'GR',
			'Kingdom of Greece': 'GR',
			'Hellenic Republic': 'GR',
			GR: 'GR',

			// Poland
			Poland: 'PL',
			'Republic of Poland': 'PL',
			'Polish Republic': 'PL',
			'Kingdom of Poland': 'PL',
			'Congress Poland': 'PL',
			'Second Polish Republic': 'PL',
			"People's Republic of Poland": 'PL',
			'Polish–Lithuanian Commonwealth': 'PL',
			'Polish-Lithuanian Commonwealth': 'PL',
			'Poland-Llituania': 'PL',
			'Poland-Lithuania': 'PL',
			'Republic of Kraków': 'PL',
			PL: 'PL',

			// Czechia
			Czechoslovakia: 'CS',
			'Czech Republic': 'CZ',
			Czechia: 'CZ',
			Bohemia: 'CZ',
			'Kingdom of Bohemia': 'CZ',
			Moravia: 'CZ',
			CZ: 'CZ',

			// Slovakia
			Slovakia: 'SK',
			'Slovak Republic': 'SK',
			'Slovak State': 'SK',
			SK: 'SK',

			// Hungary
			Hungary: 'HU',
			'Kingdom of Hungary': 'HU',
			'Hungarian Republic': 'HU',
			"Hungarian People's Republic": 'HU',
			'Austria Hungary': 'HU',
			HU: 'HU',

			// Romania
			Romania: 'RO',
			'Kingdom of Romania': 'RO',
			'Socialist Republic of Romania': 'RO',
			Wallachia: 'RO',
			Moldavia: 'RO',
			Transylvania: 'RO',
			RO: 'RO',

			// Bulgaria
			Bulgaria: 'BG',
			'Kingdom of Bulgaria': 'BG',
			"People's Republic of Bulgaria": 'BG',
			BG: 'BG',

			// Serbia / Yugoslavia
			Serbia: 'RS',
			'Kingdom of Serbia': 'RS',
			'Republic of Serbia': 'RS',
			Yugoslavia: 'YU',
			'Federal Republic of Yugoslavia': 'YU',
			'Socialist Federal Republic of Yugoslavia': 'YU',
			'Kingdom of Serbs, Croats and Slovenes': 'YU',
			YU: 'YU',
			RS: 'RS',

			// Croatia
			Croatia: 'HR',
			'Republic of Croatia': 'HR',
			'Kingdom of Croatia': 'HR',
			Dalmatia: 'HR',
			Slavonia: 'HR',
			HR: 'HR',

			// Slovenia
			Slovenia: 'SI',
			'Republic of Slovenia': 'SI',
			SI: 'SI',

			// Bosnia and Herzegovina
			'Bosnia and Herzegovina': 'BA',
			'Bosnia-Herzegovina': 'BA',
			Bosnia: 'BA',
			BA: 'BA',

			// Montenegro
			Montenegro: 'ME',
			'Kingdom of Montenegro': 'ME',
			ME: 'ME',

			// North Macedonia
			Macedonia: 'MK',
			'North Macedonia': 'MK',
			'Republic of North Macedonia': 'MK',
			'Former Yugoslav Republic of Macedonia': 'MK',
			MK: 'MK',

			// Albania
			Albania: 'AL',
			'Republic of Albania': 'AL',
			"People's Socialist Republic of Albania": 'AL',
			AL: 'AL',

			// Kosovo
			Kosovo: 'XK',
			XK: 'XK',

			// Moldova
			Moldova: 'MD',
			'Republic of Moldova': 'MD',
			'Moldavian SSR': 'MD',
			'Moldavian Soviet Socialist Republic': 'MD',
			MD: 'MD',

			// Ukraine
			Ukraine: 'UA',
			'Ukrainian SSR': 'UA',
			'Ukrainian Soviet Socialist Republic': 'UA',
			"Ukrainian People's Republic": 'UA',
			Galicia: 'UA',
			'Kingdom of Galicia and Lodomeria': 'UA',
			UA: 'UA',

			// Belarus
			Belarus: 'BY',
			'White Russia': 'BY',
			'Byelorussian SSR': 'BY',
			'Byelorussian Soviet Socialist Republic': 'BY',
			'Republic of Belarus': 'BY',
			BY: 'BY'
		},
		labelAnchors: {
			GR: [22, 39],
			PL: [19, 52],
			CZ: [15.5, 49.8],
			SK: [19.5, 48.7],
			HU: [19.5, 47],
			RO: [25, 46],
			BG: [25.5, 42.7],
			RS: [21, 44],
			HR: [16, 45],
			SI: [14.8, 46.1],
			BA: [17.8, 44],
			ME: [19.3, 42.7],
			MK: [21.7, 41.6],
			AL: [20, 41],
			XK: [20.9, 42.6],
			MD: [28.5, 47],
			UA: [31.5, 49],
			BY: [28, 53.5]
		},
		anchorYears: [1918, 1939, 1945, 1989, 1991, 2022]
	},
	leaderTerms: EASTERN_EUROPE_LEADER_TERMS,
	polityMetadata: EASTERN_EUROPE_POLITY_METADATA,
	granularityRules: [
		{
			regionId: 'eastern-europe',
			from: '1914-08-04',
			to: '1918-11-11',
			stepDays: 30,
			reason: 'World War I'
		},
		{
			regionId: 'eastern-europe',
			from: '1939-09-01',
			to: '1945-09-02',
			stepDays: 30,
			reason: 'World War II'
		},
		{
			regionId: 'eastern-europe',
			from: '1991-06-25',
			to: '1995-12-14',
			stepDays: 30,
			reason: 'Yugoslav Wars'
		},
		{
			regionId: 'eastern-europe',
			from: '2022-02-24',
			to: '2025-12-31',
			stepDays: 30,
			reason: 'Russian invasion of Ukraine'
		}
	] satisfies GranularityRule[]
};

export default bundle;
