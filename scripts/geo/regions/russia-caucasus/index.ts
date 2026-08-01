import type { GranularityRule } from '../../../../src/lib/types/data.js';
import { RUSSIA_CAUCASUS_LEADER_TERMS } from '../../../../src/lib/polity/leaders/russia-caucasus.js';
import { RUSSIA_CAUCASUS_POLITY_METADATA } from '../../government-types/russia-caucasus.js';
import type { RegionalCurationBundle } from '../merge.js';

const bundle: RegionalCurationBundle = {
	border: {
		nameCountryCode: {
			// Russia
			Russia: 'RU',
			'Russian Empire': 'RU',
			'Russian Federation': 'RU',
			'Tsardom of Russia': 'RU',
			'Tsardom of Muscovy': 'RU',
			'Grand Duchy of Moscow': 'RU',
			Muscovy: 'RU',
			'Soviet Union': 'RU',
			USSR: 'RU',
			'Union of Soviet Socialist Republics': 'RU',
			'Russian SFSR': 'RU',
			'Russian Soviet Federative Socialist Republic': 'RU',
			Siberia: 'RU',
			'Russian America': 'RU',
			RU: 'RU',

			// Georgia
			Georgia: 'GE',
			'Kingdom of Georgia': 'GE',
			'Republic of Georgia': 'GE',
			'Georgian SSR': 'GE',
			'Georgian Soviet Socialist Republic': 'GE',
			'Democratic Republic of Georgia': 'GE',
			Transcaucasia: 'GE',
			'Transcaucasian SFSR': 'GE',
			'Transcaucasian Soviet Federative Socialist Republic': 'GE',
			GE: 'GE',

			// Armenia
			Armenia: 'AM',
			'Kingdom of Armenia': 'AM',
			'Republic of Armenia': 'AM',
			'Armenian SSR': 'AM',
			'Armenian Soviet Socialist Republic': 'AM',
			AM: 'AM',

			// Azerbaijan
			Azerbaijan: 'AZ',
			'Republic of Azerbaijan': 'AZ',
			'Azerbaijan SSR': 'AZ',
			'Azerbaijan Soviet Socialist Republic': 'AZ',
			'Azerbaijan Democratic Republic': 'AZ',
			AZ: 'AZ'
		},
		labelAnchors: {
			RU: [95, 62],
			GE: [43.5, 42],
			AM: [45, 40.2],
			AZ: [47.5, 40.5]
		},
		anchorYears: [1721, 1812, 1917, 1922, 1991, 2008, 2022]
	},
	leaderTerms: RUSSIA_CAUCASUS_LEADER_TERMS,
	polityMetadata: RUSSIA_CAUCASUS_POLITY_METADATA,
	granularityRules: [
		{
			regionId: 'russia-caucasus',
			from: '1812-06-01',
			to: '1812-12-31',
			stepDays: 30,
			reason: 'Napoleonic invasion of Russia'
		},
		{
			regionId: 'russia-caucasus',
			from: '1914-08-01',
			to: '1918-03-03',
			stepDays: 30,
			reason: 'Russia in World War I and Revolution'
		},
		{
			regionId: 'russia-caucasus',
			from: '1941-06-22',
			to: '1945-05-09',
			stepDays: 30,
			reason: 'Eastern Front (World War II)'
		},
		{
			regionId: 'russia-caucasus',
			from: '1991-08-19',
			to: '1991-12-26',
			stepDays: 7,
			reason: 'Dissolution of the Soviet Union'
		},
		{
			regionId: 'russia-caucasus',
			from: '2008-08-01',
			to: '2008-08-31',
			stepDays: 1,
			reason: 'Russo-Georgian War'
		},
		{
			regionId: 'russia-caucasus',
			from: '2022-02-24',
			to: '2025-12-31',
			stepDays: 30,
			reason: 'Russian invasion of Ukraine'
		}
	] satisfies GranularityRule[]
};

export default bundle;
