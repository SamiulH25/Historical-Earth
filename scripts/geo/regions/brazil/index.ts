import { BRAZIL_LEADER_TERMS } from '../../../../src/lib/polity/leaders/brazil.js';
import { BRAZIL_POLITY_METADATA } from '../../government-types/brazil.js';
import type { GranularityRule } from '../../../../src/lib/types/data.js';
import type { RegionalCurationBundle } from '../merge.js';

const bundle: RegionalCurationBundle = {
	border: {
		nameCountryCode: {
			// Modern Brazil
			Brazil: 'BR',
			BR: 'BR',
			'Federative Republic of Brazil': 'BR',
			'Republic of Brazil': 'BR',
			'United States of Brazil': 'BR',
			'First Brazilian Republic': 'BR',
			'Old Republic': 'BR',

			// Empire era
			'Empire of Brazil': 'BR',
			'Constitutional Empire of Brazil': 'BR',
			'Kingdom of Brazil': 'BR',
			'United Kingdom of Portugal, Brazil and the Algarves': 'BR',
			'United Kingdom of Portugal, Brazil and Algarves': 'BR',

			// Colonial / Portuguese
			'Vice-Royalty of Brazil': 'BR',
			'Vice Royalty of Brazil': 'BR',
			'State of Brazil': 'BR',
			'Colonial Brazil': 'BR',
			'Portuguese Brazil': 'BR',
			'Portuguese America': 'BR',
			'Captaincy-General of Brazil': 'BR',
			'Governorate General of Brazil': 'BR',
			'(Portuguese Empire)': 'BR',
			'Portuguese Empire': 'BR',

			// Captaincies
			'Captaincy of São Vicente': 'BR',
			'Captaincy of Pernambuco': 'BR',
			'Captaincy of Rio de Janeiro': 'BR',
			'Captaincy of Bahia': 'BR',
			'Captaincy of Minas Gerais': 'BR',
			'Captaincy of Maranhão': 'BR',
			'Captaincy of Pará': 'BR',
			'Captaincy of São Paulo': 'BR',
			'Captaincy of Espírito Santo': 'BR',
			'Captaincy of Ceará': 'BR',

			// Regional colonial administrations
			'Grão-Pará': 'BR',
			'Grão-Pará and Maranhão': 'BR',
			'Maranhão and Piauí': 'BR',
			'Rio de Janeiro': 'BR',
			'São Paulo': 'BR',
			'Bahia': 'BR',
			'Pernambuco': 'BR',
			'Minas Gerais': 'BR',

			// Dutch interlude
			'Dutch Brazil': 'BR',
			'New Holland': 'BR',
			'Mauritsstad': 'BR',

			// 20th-century regimes
			'Vargas Era': 'BR',
			'Estado Novo': 'BR',
			'Brazilian Military Government': 'BR',
			'Military dictatorship in Brazil': 'BR',

			// Indigenous / pre-colonial (Amazon basin labels)
			'Tupinambá': 'BR',
			'Tupi': 'BR',
			'Guarani (Brazil)': 'BR',
			'Tapajós': 'BR',
			'Amazonian tribes': 'BR'
		},
		labelAnchors: {
			BR: [-52, -12]
		},
		anchorYears: [1808, 1822, 1889, 1930, 1964, 1985]
	},
	leaderTerms: BRAZIL_LEADER_TERMS,
	polityMetadata: BRAZIL_POLITY_METADATA,
	granularityRules: [
		{
			regionId: 'brazil',
			from: '1808-11-01',
			to: '1825-12-31',
			stepDays: 30,
			reason: 'Latin American independence wars (Brazilian path)'
		},
		{
			regionId: 'brazil',
			from: '1889-11-01',
			to: '1890-02-28',
			stepDays: 7,
			reason: 'Proclamation of the Republic'
		},
		{
			regionId: 'brazil',
			from: '1964-03-01',
			to: '1964-04-30',
			stepDays: 1,
			reason: '1964 Brazilian coup d\'état'
		}
	] satisfies GranularityRule[]
};

export default bundle;
