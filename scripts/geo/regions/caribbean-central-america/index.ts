import type { GranularityRule } from '../../../../src/lib/types/data.js';
import type { RegionalCurationBundle } from '../merge.js';

const bundle: RegionalCurationBundle = {
	border: {
		nameCountryCode: {
			// Mexico
			Mexico: 'MX',
			MX: 'MX',
			'New Spain': 'MX',
			'Vice-Royalty of New Spain': 'MX',
			'Vice Royalty of New Spain': 'MX',
			'Centralist Mexico': 'MX',
			'Federated Republic of Mexico': 'MX',
			'First Mexican Empire': 'MX',
			'Republic of Baja California': 'MX',

			// Spanish Empire (Americas)
			'Spanish Empire': 'ES',
			'(Spanish Empire)': 'ES',
			'(Alliance between Papal States and Spanish Empire)': 'ES',
			Spain: 'ES',
			'Kingdom of Spain': 'ES',
			'First Spanish Republic': 'ES',
			'Santo Domingo (Spain)': 'DO',

			// Cuba & Hispaniola
			Cuba: 'CU',
			'Cuba (Spain)': 'CU',
			'Communist Cuba': 'CU',
			'Cuban Communists': 'CU',
			'Cuban Nationalists': 'CU',
			CU: 'CU',
			'Hispaniola (Spain)': 'HT',

			// Haiti & Dominican Republic
			Haiti: 'HT',
			'Republic of Haiti': 'HT',
			'Empire of Haiti': 'HT',
			HT: 'HT',
			'Dominican Republic': 'DO',
			'Dominican Rep.': 'DO',
			DO: 'DO',

			// Central America
			Guatemala: 'GT',
			Honduras: 'HN',
			Nicaragua: 'NI',
			'Republic of Nicaragua': 'NI',
			'Costa Rica': 'CR',
			'Republic of Costa Rica': 'CR',
			Panama: 'PA',
			Belize: 'BZ',
			'British Honduras': 'BZ',
			'El Salvador': 'SV',
			'Republic of El Salvador': 'SV',
			'United Provinces of Central America': 'GT',

			// Caribbean islands
			Jamaica: 'JM',
			'Jamaica (UK)': 'JM',
			JM: 'JM',
			Bahamas: 'BS',
			'Commonwealth of The Bahamas': 'BS',
			BS: 'BS',
			Barbados: 'BB',
			BB: 'BB',
			'Antigua and Barbuda': 'AG',
			'Antigua and Barb.': 'AG',
			AG: 'AG',
			Dominica: 'DM',
			'Commonwealth of Dominica': 'DM',
			DM: 'DM',
			Grenada: 'GD',
			GD: 'GD',
			'Saint Lucia': 'LC',
			LC: 'LC',
			'Saint Kitts and Nevis': 'KN',
			'Saint Kitts': 'KN',
			KN: 'KN',
			'Saint Vincent and the Grenadines': 'VC',
			'Saint Vincent': 'VC',
			VC: 'VC',
			'St. Vin. and Gren.': 'VC',
			Trinidad: 'TT',
			'Trinidad and Tobago': 'TT',
			'Republic of Trinidad and Tobago': 'TT',
			TT: 'TT',
			'Turks and Caicos Is.': 'TC',
			'Turks and Caicos Islands': 'TC',
			TC: 'TC',
			'Puerto Rico': 'PR',
			PR: 'PR',
			Guadeloupe: 'GP',
			GP: 'GP',
			Martinique: 'MQ',
			MQ: 'MQ',
			'American Samoa': 'AS',
			AS: 'AS',

			// Dutch Caribbean
			'Dutch settlements': 'NL',
			'Netherlands Antilles': 'NL',

			// Mosquito Coast
			'Mosquito Kingdom': 'NI',

			// South America (Caribbean-adjacent)
			'British Guiana': 'GY',
			Colombia: 'CO',
			Venezuela: 'VE',
			Guyana: 'GY'
		},
		labelAnchors: {
			MX: [-102.5, 23.5],
			CU: [-79.5, 21.5],
			CO: [-74, 4.5],
			VE: [-66, 7]
		},
		anchorYears: [1600, 1757, 1776, 1783, 1789, 1803, 1821, 1836, 1845, 1846, 1848, 1910]
	},
	leaderTerms: {},
	polityMetadata: {},
	granularityRules: [
		{
			regionId: 'caribbean-central-america',
			from: '1846-04-01',
			to: '1848-03-31',
			stepDays: 30,
			reason: 'Mexican–American War'
		},
		{
			regionId: 'caribbean-central-america',
			from: '1910-11-01',
			to: '1920-12-31',
			stepDays: 90,
			reason: 'Mexican Revolution'
		},
		{
			regionId: 'caribbean-central-america',
			from: '1962-10-01',
			to: '1962-11-30',
			stepDays: 1,
			reason: 'Cuban Missile Crisis'
		}
	] satisfies GranularityRule[]
};

export default bundle;
