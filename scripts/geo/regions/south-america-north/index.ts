import { SOUTH_AMERICA_NORTH_LEADER_TERMS } from '../../../../src/lib/polity/leaders/south-america-north.js';
import { SOUTH_AMERICA_NORTH_POLITY_METADATA } from '../../government-types/south-america-north.js';
import type { GranularityRule } from '../../../../src/lib/types/data.js';
import type { RegionalCurationBundle } from '../merge.js';

const bundle: RegionalCurationBundle = {
	border: {
		nameCountryCode: {
			// Colombia
			Colombia: 'CO',
			CO: 'CO',
			'Republic of Colombia': 'CO',
			'Gran Colombia': 'CO',
			'New Granada': 'CO',
			'Vice-Royalty of New Granada': 'CO',
			'Vice Royalty of New Granada': 'CO',
			'Viceroyalty of New Granada': 'CO',
			'Republic of New Granada': 'CO',
			'United States of Colombia': 'CO',
			'Granadine Confederation': 'CO',
			'Captaincy General of Santa Fe': 'CO',
			'Kingdom of New Granada': 'CO',
			'Confederación Granadina': 'CO',

			// Venezuela
			Venezuela: 'VE',
			VE: 'VE',
			'Republic of Venezuela': 'VE',
			'United States of Venezuela': 'VE',
			'Captaincy General of Venezuela': 'VE',
			'Venezuelan Republic': 'VE',
			'Gran Colombia (Venezuela)': 'VE',

			// Guyana
			Guyana: 'GY',
			GY: 'GY',
			'British Guiana': 'GY',
			'Co-operative Republic of Guyana': 'GY',
			'Dutch Guiana': 'GY',
			'Dutch Guyana': 'GY',
			'Guyana (Netherlands)': 'GY',
			'Essequibo': 'GY',
			'Demerara': 'GY',
			'Berbice': 'GY',

			// Suriname
			Suriname: 'SR',
			SR: 'SR',
			'Republic of Suriname': 'SR',
			'Dutch Guiana (Suriname)': 'SR',
			'Netherlands Guiana': 'SR',
			'Surinam': 'SR',
			'Dutch Suriname': 'SR',

			// French Guiana
			'French Guiana': 'GF',
			GF: 'GF',
			Guyane: 'GF',
			'Guiana (France)': 'GF',
			'French Guyana': 'GF',
			'Guyane française': 'GF',
			'Cayenne': 'GF',

			// Cross-border / short-lived polities
			'Republic of the Rio Grande': 'CO',
			'Republic of Cúcuta': 'CO',
			'Free and Independent State of Cundinamarca': 'CO',
			'United Provinces of New Granada': 'CO',
			'Confederación de Venezuela': 'VE',
			'Maracaibo': 'VE',
			'Cartagena': 'CO',
			'Popayán': 'CO',
			'Quito (New Granada)': 'CO',

			// Indigenous / regional labels
			'Wayuu': 'VE',
			'Carib tribes (Guiana)': 'GY',
			'Arawak (Suriname)': 'SR',
			'Kalina': 'GF'
		},
		labelAnchors: {
			CO: [-74, 4.5],
			VE: [-66, 7],
			GY: [-59, 5],
			SR: [-56, 4],
			GF: [-53, 4]
		},
		anchorYears: [1810, 1819, 1821, 1823, 1830, 1831, 1863, 1903, 1975]
	},
	leaderTerms: SOUTH_AMERICA_NORTH_LEADER_TERMS,
	polityMetadata: SOUTH_AMERICA_NORTH_POLITY_METADATA,
	granularityRules: [
		{
			regionId: 'south-america-north',
			from: '1810-07-01',
			to: '1825-12-31',
			stepDays: 30,
			reason: 'Latin American independence wars'
		},
		{
			regionId: 'south-america-north',
			from: '1830-12-01',
			to: '1831-05-31',
			stepDays: 7,
			reason: 'Dissolution of Gran Colombia'
		},
		{
			regionId: 'south-america-north',
			from: '1899-10-01',
			to: '1903-11-30',
			stepDays: 30,
			reason: 'Thousand Days\' War and Panama secession'
		}
	] satisfies GranularityRule[]
};

export default bundle;
