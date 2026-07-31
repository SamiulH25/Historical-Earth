import type { GranularityRule } from '../../../../src/lib/types/data.js';
import { OCEANIA_PACIFIC_LEADER_TERMS } from '../../../../src/lib/polity/leaders/oceania-pacific.js';
import { OCEANIA_PACIFIC_POLITY_METADATA } from '../../government-types/oceania-pacific.js';
import type { RegionalCurationBundle } from '../merge.js';

const bundle: RegionalCurationBundle = {
	border: {
		nameCountryCode: {
			// Australia
			Australia: 'AU',
			'Commonwealth of Australia': 'AU',
			'British Australia': 'AU',
			'New South Wales': 'AU',
			'New South Wales (GB)': 'AU',
			'Western Australia': 'AU',
			'Western Australia (GB)': 'AU',
			'South Australia': 'AU',
			'South Australia (GB)': 'AU',
			'Victoria (GB)': 'AU',
			Victoria: 'AU',
			'Queensland (GB)': 'AU',
			Queensland: 'AU',
			Tasmania: 'AU',
			'Tasmania (GB)': 'AU',
			AU: 'AU',

			// New Zealand
			'New Zealand': 'NZ',
			'Dominion of New Zealand': 'NZ',
			'New Zealand (GB)': 'NZ',
			NZ: 'NZ',

			// Papua New Guinea
			'Papua New Guinea': 'PG',
			'Papua N Guin': 'PG',
			'Papua (Australia)': 'PG',
			'Papua (GB)': 'PG',
			'German New Guinea': 'PG',
			PG: 'PG',

			// Fiji
			Fiji: 'FJ',
			'Republic of Fiji': 'FJ',
			'Fiji (GB)': 'FJ',
			FJ: 'FJ',

			// Solomon Islands
			'Solomon Islands': 'SB',
			'Solomon Is': 'SB',
			'Solomon Islands (GB)': 'SB',
			SB: 'SB',

			// Vanuatu
			Vanuatu: 'VU',
			'New Hebrides': 'VU',
			'New Hebrides (France/UK)': 'VU',
			VU: 'VU',

			// Samoa
			Samoa: 'WS',
			'Western Samoa': 'WS',
			'German Samoa': 'WS',
			WS: 'WS',

			// Tonga
			Tonga: 'TO',
			'Kingdom of Tonga': 'TO',
			TO: 'TO',

			// Kiribati
			Kiribati: 'KI',
			'Gilbert Islands': 'KI',
			'Gilbert and Ellice Islands': 'KI',
			KI: 'KI',

			// Micronesia
			Micronesia: 'FM',
			'Federated States of Micronesia': 'FM',
			'Caroline Islands': 'FM',
			'German Caroline Islands': 'FM',
			FM: 'FM',

			// Marshall Islands
			'Marshall Islands': 'MH',
			'Marshall Is': 'MH',
			'German Marshall Islands': 'MH',
			MH: 'MH',

			// Palau
			Palau: 'PW',
			'Republic of Palau': 'PW',
			PW: 'PW',

			// Nauru
			Nauru: 'NR',
			'Republic of Nauru': 'NR',
			NR: 'NR',

			// Tuvalu
			Tuvalu: 'TV',
			'Ellice Islands': 'TV',
			TV: 'TV',

			// French territories
			'New Caledonia': 'NC',
			'New Caledonia (France)': 'NC',
			NC: 'NC',
			'French Polynesia': 'PF',
			'French Polynesia (France)': 'PF',
			PF: 'PF'
		},
		labelAnchors: {
			AU: [134, -25],
			NZ: [172, -42],
			PG: [145, -6],
			FJ: [178, -18],
			SB: [160, -9],
			VU: [167, -16],
			WS: [-172, -14],
			TO: [-175, -21],
			KI: [173, 1],
			FM: [158, 7],
			MH: [171, 7],
			PW: [134, 7],
			NR: [166, -1],
			TV: [179, -8],
			NC: [166, -21],
			PF: [-145, -15]
		},
		anchorYears: [1788, 1901, 1942, 1975, 1999]
	},
	leaderTerms: OCEANIA_PACIFIC_LEADER_TERMS,
	polityMetadata: OCEANIA_PACIFIC_POLITY_METADATA,
	granularityRules: [
		{
			regionId: 'oceania-pacific',
			from: '1942-05-01',
			to: '1945-08-15',
			stepDays: 30,
			reason: 'Pacific War (World War II)'
		},
		{
			regionId: 'oceania-pacific',
			from: '1975-09-16',
			to: '1975-10-31',
			stepDays: 7,
			reason: 'Papua New Guinea independence'
		},
		{
			regionId: 'oceania-pacific',
			from: '1999-05-20',
			to: '1999-06-30',
			stepDays: 7,
			reason: 'East Timor crisis (regional response)'
		},
		{
			regionId: 'oceania-pacific',
			from: '2000-05-19',
			to: '2000-07-31',
			stepDays: 7,
			reason: 'Fiji constitutional crisis'
		}
	] satisfies GranularityRule[]
};

export default bundle;
