import type { GranularityRule } from '../../../../src/lib/types/data.js';
import { BRITISH_ISLES_LEADER_TERMS } from '../../../../src/lib/polity/leaders/british-isles.js';
import { BRITISH_ISLES_POLITY_METADATA } from '../../government-types/british-isles.js';
import type { RegionalCurationBundle } from '../merge.js';

const bundle: RegionalCurationBundle = {
	border: {
		nameCountryCode: {
			// Great Britain / United Kingdom
			England: 'GB',
			Scotland: 'GB',
			Wales: 'GB',
			Britain: 'GB',
			'Great Britain': 'GB',
			'United Kingdom': 'GB',
			'United Kingdom of Great Britain and Ireland': 'GB',
			'Kingdom of Great Britain': 'GB',
			'Kingdom of England': 'GB',
			'(Kingdom of England)': 'GB',
			'Kingdom of Scotland': 'GB',
			'England and Ireland': 'GB',
			'UK+Ireland': 'GB',
			'Commonwealth of England': 'GB',
			'Norman England': 'GB',
			'Anglo-Saxon England': 'GB',
			'(Anglo-Saxon England)': 'GB',
			'British Protectorate': 'GB',
			'Northern Ireland': 'GB',
			'Principality of Wales': 'GB',
			'Denmark-England': 'GB',
			UK: 'GB',
			GB: 'GB',

			// Ireland
			Ireland: 'IE',
			'Kingdom of Ireland': 'IE',
			'Irish Free State': 'IE',
			Éire: 'IE',
			Eire: 'IE',
			'Republic of Ireland': 'IE',
			'Irish Catholic Confederation': 'IE',
			IE: 'IE',

			// Crown dependencies
			'Isle of Man': 'IM',
			Mann: 'IM',
			IM: 'IM',
			Jersey: 'JE',
			JE: 'JE',
			Guernsey: 'GG',
			'Bailiwick of Guernsey': 'GG',
			GG: 'GG'
		},
		labelAnchors: {
			GB: [-2, 54],
			IE: [-8, 53.5]
		},
		anchorYears: [1603, 1707, 1801, 1922, 1998]
	},
	leaderTerms: BRITISH_ISLES_LEADER_TERMS,
	polityMetadata: BRITISH_ISLES_POLITY_METADATA,
	granularityRules: [
		{
			regionId: 'british-isles',
			from: '1642-08-22',
			to: '1651-09-03',
			stepDays: 30,
			reason: 'English Civil War'
		},
		{
			regionId: 'british-isles',
			from: '1688-11-05',
			to: '1689-02-13',
			stepDays: 30,
			reason: 'Glorious Revolution'
		},
		{
			regionId: 'british-isles',
			from: '1914-08-04',
			to: '1918-11-11',
			stepDays: 30,
			reason: 'World War I'
		},
		{
			regionId: 'british-isles',
			from: '1939-09-03',
			to: '1945-09-02',
			stepDays: 30,
			reason: 'World War II'
		},
		{
			regionId: 'british-isles',
			from: '2016-06-23',
			to: '2020-12-31',
			stepDays: 30,
			reason: 'Brexit referendum and transition'
		}
	] satisfies GranularityRule[]
};

export default bundle;
