import type { GranularityRule } from '../../../../src/lib/types/data.js';
import { NORTH_AFRICA_LEADER_TERMS } from '../../../../src/lib/polity/leaders/north-africa.js';
import { NORTH_AFRICA_POLITY_METADATA } from '../../government-types/north-africa.js';
import type { RegionalCurationBundle } from '../merge.js';

const bundle: RegionalCurationBundle = {
	border: {
		nameCountryCode: {
			// Morocco
			Morocco: 'MA',
			'Kingdom of Morocco': 'MA',
			'French Protectorate of Morocco': 'MA',
			'Spanish Protectorate of Morocco': 'MA',
			'Spanish Morocco': 'MA',
			'French Morocco': 'MA',
			'Tangier International Zone': 'MA',
			'Ifni': 'MA',
			'Alawi Sultanate': 'MA',
			'Sultanate of Morocco': 'MA',
			MA: 'MA',

			// Algeria
			Algeria: 'DZ',
			"People's Democratic Republic of Algeria": 'DZ',
			'French Algeria': 'DZ',
			'Regency of Algiers': 'DZ',
			'Ottoman Algeria': 'DZ',
			'French North Africa (Algeria)': 'DZ',
			'Départements français d\'Algérie': 'DZ',
			DZ: 'DZ',

			// Tunisia
			Tunisia: 'TN',
			'Republic of Tunisia': 'TN',
			'Beylik of Tunis': 'TN',
			'French Tunisia': 'TN',
			'French Protectorate of Tunisia': 'TN',
			'Regency of Tunis': 'TN',
			TN: 'TN',

			// Libya
			Libya: 'LY',
			'Kingdom of Libya': 'LY',
			'Italian Libya': 'LY',
			'Italian North Africa': 'LY',
			Tripolitania: 'LY',
			Cyrenaica: 'LY',
			'State of Tripolitania': 'LY',
			'United Kingdom of Libya': 'LY',
			'Great Socialist People\'s Libyan Arab Jamahiriya': 'LY',
			LY: 'LY',

			// Egypt
			Egypt: 'EG',
			'Arab Republic of Egypt': 'EG',
			'Kingdom of Egypt': 'EG',
			'Khedivate of Egypt': 'EG',
			'Muhammad Ali Dynasty': 'EG',
			'United Arab Republic': 'EG',
			'British occupation of Egypt': 'EG',
			EG: 'EG',

			// Sudan
			Sudan: 'SD',
			'Republic of the Sudan': 'SD',
			'Anglo-Egyptian Sudan': 'SD',
			'Mahdist Sudan': 'SD',
			'Sudan (Anglo-Egyptian condominium)': 'SD',
			SD: 'SD',

			// Western Sahara
			'Western Sahara': 'EH',
			'Spanish Sahara': 'EH',
			'Sahrawi Arab Democratic Republic': 'EH',
			'Spanish West Africa': 'EH',
			'Rio de Oro': 'EH',
			EH: 'EH',

			// Mauritania
			Mauritania: 'MR',
			'Islamic Republic of Mauritania': 'MR',
			'French West Africa (Mauritania)': 'MR',
			'Colony of Mauritania': 'MR',
			MR: 'MR',

			// Regional / historical
			Maghreb: 'MA',
			'Barbary States': 'TN',
			'French North Africa': 'DZ',
			'North Africa': 'DZ',
			Algiers: 'DZ',
			'Algeria (FR)': 'DZ',
			Tunis: 'TN',
			'Watassid Morocco': 'MA',
			'Spanish Morocco': 'MA',
			'Mamluk Sultanate': 'EG',
			'Eyalet of Egypt': 'EG',
			'Ottoman Egypt': 'EG',
			'Harer (Egypt)': 'ET',
			Darfur: 'SD',
			Funj: 'SD',
			'Wadai Empire': 'CF',
			Wadai: 'CF',
			Bagirmi: 'CF'
		},
		labelAnchors: {
			MA: [-7.1, 31.8],
			DZ: [2.6, 28.0],
			TN: [9.5, 34.0],
			LY: [17.0, 27.0],
			EG: [30.0, 27.0],
			SD: [30.2, 15.5],
			EH: [-12.9, 24.2],
			MR: [-10.9, 20.3]
		},
		anchorYears: [1517, 1600, 1650, 1830, 1881, 1912, 1952, 1956, 1962, 1969, 2011]
	},
	leaderTerms: NORTH_AFRICA_LEADER_TERMS,
	polityMetadata: NORTH_AFRICA_POLITY_METADATA,
	granularityRules: [
		{
			regionId: 'north-africa',
			from: '1952-07-23',
			to: '1956-03-02',
			stepDays: 30,
			reason: 'Egyptian Revolution and Suez Crisis buildup'
		},
		{
			regionId: 'north-africa',
			from: '1956-03-02',
			to: '1956-12-31',
			stepDays: 30,
			reason: 'Morocco and Tunisia independence (1956)'
		},
		{
			regionId: 'north-africa',
			from: '1956-10-29',
			to: '1956-11-07',
			stepDays: 1,
			reason: 'Suez Crisis'
		},
		{
			regionId: 'north-africa',
			from: '1962-03-18',
			to: '1962-07-05',
			stepDays: 30,
			reason: 'Algerian independence (Evian Accords)'
		},
		{
			regionId: 'north-africa',
			from: '2011-01-14',
			to: '2011-12-31',
			stepDays: 30,
			reason: 'Arab Spring in North Africa'
		}
	] satisfies GranularityRule[]
};

export default bundle;
