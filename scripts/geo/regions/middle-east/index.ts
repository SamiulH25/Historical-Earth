import type { GranularityRule } from '../../../../src/lib/types/data.js';
import { MIDDLE_EAST_POLITY_METADATA } from '../../government-types/middle-east.js';
import type { RegionalCurationBundle } from '../merge.js';
import { MIDDLE_EAST_LEADER_TERMS } from '../../../../src/lib/polity/leaders/middle-east.js';

const bundle: RegionalCurationBundle = {
	border: {
		nameCountryCode: {
			// Modern sovereign states
			Turkey: 'TR',
			'Republic of Turkey': 'TR',
			Syria: 'SY',
			'Syrian Arab Republic': 'SY',
			Lebanon: 'LB',
			'Lebanese Republic': 'LB',
			Israel: 'IL',
			'State of Israel': 'IL',
			Palestine: 'PS',
			'Mandate Palestine': 'PS',
			'Mandatory Palestine (GB)': 'PS',
			'British Mandate of Palestine': 'PS',
			Jordan: 'JO',
			Transjordan: 'JO',
			'Hashemite Kingdom of Jordan': 'JO',
			'Emirate of Transjordan': 'JO',
			Iraq: 'IQ',
			'Kingdom of Iraq': 'IQ',
			'Mesopotamia (GB)': 'IQ',
			'British Mandate of Mesopotamia': 'IQ',
			Iran: 'IR',
			Persia: 'IR',
			'Islamic Republic of Iran': 'IR',
			'Saudi Arabia': 'SA',
			'Kingdom of Saudi Arabia': 'SA',
			Yemen: 'YE',
			'South Yemen': 'YE',
			"People's Democratic Republic of Yemen": 'YE',
			Oman: 'OM',
			'Muscat and Oman': 'OM',
			'Omani Empire': 'OM',
			'United Arab Emirates': 'AE',
			'Trucial Oman': 'AE',
			'Trucial States': 'AE',
			Qatar: 'QA',
			'Emirate of Qatar': 'QA',
			Bahrain: 'BH',
			'State of Bahrain': 'BH',
			Kuwait: 'KW',
			'State of Kuwait': 'KW',
			Cyprus: 'CY',
			'Turkish Republic of Northern Cyprus': 'CY',
			'Turkish Cypriot-administered area': 'CY',
			// Historical empires and polities
			'Ottoman Empire': 'TR',
			'Ottoman Sultanate': 'TR',
			'Sublime Porte': 'TR',
			'Safavid Empire': 'IR',
			'Safavid Dynasty': 'IR',
			'Safavid Persia': 'IR',
			'Qajar Dynasty': 'IR',
			'Qajar Iran': 'IR',
			'Pahlavi Iran': 'IR',
			'Afsharid Dynasty': 'IR',
			'Zand Dynasty': 'IR',
			'Syria (France)': 'SY',
			'French Mandate of Syria': 'SY',
			Hejaz: 'SA',
			Nejd: 'SA',
			Arabia: 'SA',
			'Arabia (Nejd)': 'SA',
			'Kingdom of Hejaz and Nejd': 'SA',
			'Yemen (UK)': 'YE',
			'Oman (British Raj)': 'OM',
			Hadramaut: 'YE',
			Mahra: 'YE',
			'Islamic city-states': 'AE',
			Egypt: 'EG',
			'Arab Republic of Egypt': 'EG',
			'Mamluk Sultanate': 'EG',
			'Eyalet of Egypt': 'EG',
			'Ottoman Egypt': 'EG',
			TR: 'TR',
			IR: 'IR',
			SA: 'SA',
			SY: 'SY',
			IQ: 'IQ',
			YE: 'YE',
			OM: 'OM',
			AE: 'AE',
			QA: 'QA',
			KW: 'KW',
			LB: 'LB',
			IL: 'IL',
			PS: 'PS',
			JO: 'JO',
			BH: 'BH',
			CY: 'CY'
		},
		labelAnchors: {
			TR: [35.2, 39.0],
			IR: [53.7, 32.5],
			SA: [45.0, 24.0],
			EG: [30.0, 27.0],
			IL: [35.2, 31.8],
			IQ: [44.0, 33.0]
		},
		anchorYears: [1600, 1650, 1700, 1783, 1880, 1922, 1948, 1967, 1979, 1991, 2003]
	},
	leaderTerms: MIDDLE_EAST_LEADER_TERMS,
	polityMetadata: MIDDLE_EAST_POLITY_METADATA,
	granularityRules: [
		{
			regionId: 'middle-east',
			from: '1914-07-28',
			to: '1918-11-11',
			stepDays: 30,
			reason: 'World War I in the Middle East'
		},
		{
			regionId: 'middle-east',
			from: '1967-06-01',
			to: '1967-06-30',
			stepDays: 1,
			reason: 'Six-Day War (Arab–Israeli conflict)'
		},
		{
			regionId: 'middle-east',
			from: '1973-10-01',
			to: '1973-10-31',
			stepDays: 1,
			reason: 'Yom Kippur War (Arab–Israeli conflict)'
		},
		{
			regionId: 'middle-east',
			from: '1978-01-01',
			to: '1979-12-31',
			stepDays: 30,
			reason: 'Iranian Revolution'
		},
		{
			regionId: 'middle-east',
			from: '1990-08-02',
			to: '1991-02-28',
			stepDays: 30,
			reason: 'Gulf War'
		},
		{
			regionId: 'middle-east',
			from: '2003-03-20',
			to: '2003-05-01',
			stepDays: 30,
			reason: 'Iraq War (invasion phase)'
		}
	] satisfies GranularityRule[]
};

export default bundle;
