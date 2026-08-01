import type { GranularityRule } from '../../../../src/lib/types/data.js';
import type { RegionalCurationBundle } from '../merge.js';

const bundle: RegionalCurationBundle = {
	border: {
		nameCountryCode: {
			// United States
			'United States': 'US',
			'United States of America': 'US',
			'United States (Union)': 'US',
			US: 'US',

			// Confederate States
			'Confederate States of America': 'CSA',
			'Confederate States': 'CSA',
			CSA: 'CSA',

			// Republic of Texas
			'Republic of Texas': 'TX',
			TX: 'TX',

			// Canada
			Canada: 'CA',
			CA: 'CA',
			Quebec: 'CA',
			"Rupert's Land": 'CA',
			'Acadian Peninsula (UK)': 'CA',
			'British North America': 'CA',
			'British American colonies': 'CA',

			// French North America
			'New France': 'CA',
			'Louisiana': 'US',
			Luisiana: 'US',
			'Louisiana (France)': 'US',

			// Dutch & Swedish colonies
			'New Netherland': 'US',
			'New Sweden': 'US',

			// British colonial empires (Americas clip)
			'English Colonial Empire': 'GB',
			'British Colonial Empire': 'GB',
			'British Empire': 'GB',
			'(British Empire)': 'GB',

			// Other colonial territories
			Florida: 'US',
			'Florida (Spain)': 'US',
			Virginia: 'US',
			'Vermont Republic': 'US',

			// Hawaii
			'Kingdom of Hawaii': 'US',
			"Kingdom of Hawaï'i": 'US',
			'Kingdom of Hawaï': 'US',
			'Kongldom of Hawaii': 'US',
			"Republic of Hawai'i": 'US',

			// Greenland
			Greenland: 'GL',
			GL: 'GL'
		},
		labelAnchors: {
			US: [-98.5, 39.8],
			CA: [-98, 60],
			GL: [-42, 72]
		},
		anchorYears: [1600, 1757, 1776, 1783, 1789, 1803, 1860, 1861, 1866, 1898, 1945, 1950, 1960, 1970]
	},
	leaderTerms: {},
	polityMetadata: {},
	granularityRules: [
		{
			regionId: 'us-canada',
			from: '1775-01-01',
			to: '1789-12-31',
			stepDays: 90,
			reason: 'American Revolution and founding'
		},
		{
			regionId: 'us-canada',
			from: '1861-04-12',
			to: '1865-04-09',
			stepDays: 30,
			reason: 'American Civil War (Fort Sumter to Appomattox)'
		},
		{
			regionId: 'us-canada',
			from: '1812-06-01',
			to: '1815-03-31',
			stepDays: 30,
			reason: 'War of 1812'
		}
	] satisfies GranularityRule[]
};

export default bundle;
