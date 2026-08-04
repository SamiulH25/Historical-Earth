import type { GranularityRule } from '../../../../src/lib/types/data.js';
import { OCEANIA_PACIFIC_LEADER_TERMS } from '../../../../src/lib/polity/leaders/oceania-pacific.js';
import { OCEANIA_PACIFIC_POLITY_METADATA } from '../../government-types/oceania-pacific.js';
import type { RegionalCurationBundle } from '../merge.js';

/**
 * Pre-1900 Pacific basemap polities (Fiji, Samoa, colonial Australia, etc.) stay
 * uncurated so labels use basemap names via MAJOR_EMPIRE_NAMES. Modern sovereign
 * ISO codes are supplied by Natural Earth from 1900 onward.
 */
const bundle: RegionalCurationBundle = {
	border: {
		nameCountryCode: {
			// Colonial Australia (pre-1901 basemap polities)
			'New South Wales': 'AU',
			'New South Wales (UK)': 'AU',
			"Van Diemen's Land": 'AU',
			// French Pacific territories (stable overseas collectivities)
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
