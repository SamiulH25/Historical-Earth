import type { GranularityRule } from '../../../../src/lib/types/data.js';
import { CHINA_TAIWAN_MONGOLIA_LEADER_TERMS } from '../../../../src/lib/polity/leaders/china-taiwan-mongolia.js';
import { CHINA_TAIWAN_MONGOLIA_POLITY_METADATA } from '../../government-types/china-taiwan-mongolia.js';
import type { RegionalCurationBundle } from '../merge.js';

const bundle: RegionalCurationBundle = {
	border: {
		nameCountryCode: {
			// Modern nations
			China: 'CN',
			"People's Republic of China": 'CN',
			PRC: 'CN',
			Taiwan: 'TW',
			Mongolia: 'MN',
			'Hong Kong': 'HK',
			Macau: 'MO',
			Macao: 'MO',
			CN: 'CN',
			TW: 'TW',
			MN: 'MN',
			HK: 'HK',
			MO: 'MO',

			// Qing and Manchu
			'Qing Empire': 'CN',
			'Qing Dynasty': 'CN',
			'Qing China': 'CN',
			'Manchu Empire': 'CN',
			'Manchuria': 'CN',
			Manchukuo: 'CN',

			// Ming and earlier dynasties
			'Ming Dynasty': 'CN',
			'Ming Chinese Empire': 'CN',
			'Ming China': 'CN',
			'Southern Ming': 'CN',
			'Yuan Dynasty': 'CN',
			'Great Yuan': 'CN',
			'Northern Yuan': 'CN',
			'Mongol Empire': 'MN',
			'Han Dynasty': 'CN',
			'Northern Song': 'CN',
			'Southern Song': 'CN',
			'Liu Song Dynasty': 'CN',

			// Republic of China era (1912+ mainland; government-eras applies monarchy before 1912)
			'Republic of China': 'CN',
			'Empire of China': 'CN',
			'Communist Party of China': 'CN',

			// Taiwan / Formosa
			Formosa: 'TW',
			'Republic of China (Taiwan)': 'TW',

			// Mongolia
			'Outer Mongolia': 'MN',
			"Mongolian People's Republic": 'MN',
			'Inner Mongolia': 'CN',

			// Tibet (within China)
			Tibet: 'CN',
			'Tibetan Empire': 'CN',
			Tibetans: 'CN',

			// Hong Kong colonial and SAR
			'Hong Kong (UK)': 'HK',
			'British Hong Kong': 'HK',

			// Macau colonial and SAR
			'Macau (Portugal)': 'MO',
			'Portuguese Macau': 'MO',

			// Regional labels (Post-Ming Warlords intentionally unmapped)
			'Shan states': 'CN',
			'(Warring States China)': 'CN'
		},
		labelAnchors: {
			CN: [104, 35],
			TW: [121, 24],
			MN: [103, 47],
			HK: [114.2, 22.3],
			MO: [113.5, 22.2]
		},
		anchorYears: [1911, 1949, 1997]
	},
	leaderTerms: CHINA_TAIWAN_MONGOLIA_LEADER_TERMS,
	polityMetadata: CHINA_TAIWAN_MONGOLIA_POLITY_METADATA,
	granularityRules: [
		{
			regionId: 'china-taiwan-mongolia',
			from: '1966-05-16',
			to: '1976-10-06',
			stepDays: 30,
			reason: 'Cultural Revolution'
		},
		{
			regionId: 'china-taiwan-mongolia',
			from: '1989-04-15',
			to: '1989-06-30',
			stepDays: 7,
			reason: 'Tiananmen Square protests'
		}
	] satisfies GranularityRule[]
};

export default bundle;
