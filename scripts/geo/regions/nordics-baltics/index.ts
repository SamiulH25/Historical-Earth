import type { GranularityRule } from '../../../../src/lib/types/data.js';
import { NORDICS_BALTICS_LEADER_TERMS } from '../../../../src/lib/polity/leaders/nordics-baltics.js';
import { NORDICS_BALTICS_POLITY_METADATA } from '../../government-types/nordics-baltics.js';
import type { RegionalCurationBundle } from '../merge.js';

const bundle: RegionalCurationBundle = {
	border: {
		nameCountryCode: {
			// Norway
			Norway: 'NO',
			'Kingdom of Norway': 'NO',
			'Denmark-Norway': 'DK',
			'Union between Sweden and Norway': 'NO',
			'United Kingdoms of Sweden and Norway': 'NO',
			NO: 'NO',

			// Sweden
			Sweden: 'SE',
			'Kingdom of Sweden': 'SE',
			'Swedish Empire': 'SE',
			'Kalmar Union': 'SE',
			'New Sweden': 'SE',
			SE: 'SE',

			// Finland
			Finland: 'FI',
			'Grand Duchy of Finland': 'FI',
			'Republic of Finland': 'FI',
			FI: 'FI',

			// Denmark
			Denmark: 'DK',
			'Kingdom of Denmark': 'DK',
			'Danish Empire': 'DK',
			DK: 'DK',

			// Iceland
			Iceland: 'IS',
			'Republic of Iceland': 'IS',
			'Kingdom of Iceland': 'IS',
			IS: 'IS',

			// Estonia
			Estonia: 'EE',
			'Republic of Estonia': 'EE',
			'Estonian SSR': 'EE',
			'Estonian Soviet Socialist Republic': 'EE',
			EE: 'EE',

			// Latvia
			Latvia: 'LV',
			'Republic of Latvia': 'LV',
			'Latvian SSR': 'LV',
			'Latvian Soviet Socialist Republic': 'LV',
			LV: 'LV',

			// Lithuania
			Lithuania: 'LT',
			'Republic of Lithuania': 'LT',
			'Lithuanian SSR': 'LT',
			'Lithuanian Soviet Socialist Republic': 'LT',
			'Polish–Lithuanian Commonwealth': 'LT',
			'Polish-Lithuanian Commonwealth': 'LT',
			LT: 'LT'
		},
		labelAnchors: {
			NO: [9, 62],
			SE: [16, 62],
			FI: [26, 64],
			DK: [10, 56],
			IS: [-18, 65],
			EE: [25.5, 59],
			LV: [25, 57],
			LT: [24, 55.5]
		},
		anchorYears: [1814, 1905, 1917, 1940, 1944, 1991, 2004]
	},
	leaderTerms: NORDICS_BALTICS_LEADER_TERMS,
	polityMetadata: NORDICS_BALTICS_POLITY_METADATA,
	granularityRules: [
		{
			regionId: 'nordics-baltics',
			from: '1808-02-01',
			to: '1809-09-30',
			stepDays: 30,
			reason: 'Finnish War (Sweden–Russia)'
		},
		{
			regionId: 'nordics-baltics',
			from: '1814-01-14',
			to: '1814-05-17',
			stepDays: 7,
			reason: 'Norwegian independence from Denmark'
		},
		{
			regionId: 'nordics-baltics',
			from: '1939-11-30',
			to: '1940-03-13',
			stepDays: 7,
			reason: 'Winter War'
		},
		{
			regionId: 'nordics-baltics',
			from: '1940-06-01',
			to: '1941-06-21',
			stepDays: 30,
			reason: 'Soviet occupation of the Baltic states'
		},
		{
			regionId: 'nordics-baltics',
			from: '1991-08-20',
			to: '1991-09-06',
			stepDays: 7,
			reason: 'Baltic restoration of independence'
		}
	] satisfies GranularityRule[]
};

export default bundle;
