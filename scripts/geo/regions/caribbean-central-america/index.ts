import type { GranularityRule } from '../../../../src/lib/types/data.js';
import type { RegionalCurationBundle } from '../merge.js';

const bundle: RegionalCurationBundle = {
	border: {
		nameCountryCode: {
			Mexico: 'MX',
			Cuba: 'CU',
			'Cuba (Spain)': 'CU',
			'Hispaniola (Spain)': 'HT',
			Spain: 'ES',
			'Vice-Royalty of New Spain': 'MX',
			'Vice Royalty of New Spain': 'MX',
			'British Guiana': 'GY',
			Colombia: 'CO',
			Venezuela: 'VE',
			Guyana: 'GY',
			Haiti: 'HT',
			'Dominican Republic': 'DO',
			Jamaica: 'JM',
			Nicaragua: 'NI',
			'Costa Rica': 'CR',
			Panama: 'PA',
			Belize: 'BZ',
			Guatemala: 'GT',
			Honduras: 'HN',
			'El Salvador': 'SV',
			Trinidad: 'TT',
			'Trinidad and Tobago': 'TT',
			Bahamas: 'BS',
			'Antigua and Barbuda': 'AG',
			Dominica: 'DM',
			'Saint Lucia': 'LC',
			Guadeloupe: 'GP',
			Martinique: 'MQ',
			'Puerto Rico': 'PR'
		},
		labelAnchors: {
			MX: [-102.5, 23.5],
			CU: [-79.5, 21.5],
			CO: [-74, 4.5],
			VE: [-66, 7]
		},
		anchorYears: [1821, 1836, 1845, 1846, 1848, 1910]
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
