import type { GranularityRule } from '../../../../src/lib/types/data.js';
import type { RegionalCurationBundle } from '../merge.js';

const bundle: RegionalCurationBundle = {
	border: {
		nameCountryCode: {
			'United States': 'US',
			'United States of America': 'US',
			'Canada': 'CA',
			'Greenland': 'GL',
			GL: 'GL'
		},
		labelAnchors: {
			US: [-98.5, 39.8],
			CA: [-98, 60],
			GL: [-42, 72]
		},
		anchorYears: [1776, 1783, 1803, 1860, 1861, 1866, 1898, 1945, 1950, 1960, 1970]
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
