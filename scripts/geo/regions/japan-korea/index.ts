import { JAPAN_KOREA_LEADER_TERMS } from '../../../../src/lib/polity/leaders/japan-korea.js';
import { JAPAN_KOREA_POLITY_METADATA } from '../../government-types/japan-korea.js';
import type { GranularityRule } from '../../../../src/lib/types/data.js';
import type { RegionalCurationBundle } from '../merge.js';

const bundle: RegionalCurationBundle = {
	border: {
		nameCountryCode: {
			// Modern nations
			Japan: 'JP',
			'State of Japan': 'JP',
			'Republic of Korea': 'KR',
			'South Korea': 'KR',
			'Korea, Republic of': 'KR',
			'Democratic People\'s Republic of Korea': 'KP',
			'North Korea': 'KP',
			'Korea, Democratic People\'s Republic of': 'KP',
			JP: 'JP',
			KR: 'KR',
			KP: 'KP',

			// Tokugawa and early modern Japan
			'Tokugawa shogunate': 'JP',
			'Tokugawa Shogunate': 'JP',
			Tokugawa: 'JP',
			'Edo Japan': 'JP',
			'Edo period Japan': 'JP',
			'Shogunate of Japan': 'JP',
			'Kamakura Shogunate': 'JP',
			'Ashikaga Shogunate': 'JP',
			'Muromachi Japan': 'JP',

			// Imperial Japan
			'Empire of Japan': 'JP',
			'Japanese Empire': 'JP',
			'Imperial Japan': 'JP',
			'Meiji Japan': 'JP',
			'Meiji period Japan': 'JP',
			'Showa Japan': 'JP',
			'Greater Japanese Empire': 'JP',
			'Japan (USA)': 'JP',

			// Classical and medieval Japan
			'Heian Japan': 'JP',
			'Nara Japan': 'JP',
			'Asuka Japan': 'JP',
			'Warring States Japan': 'JP',
			'Japan (Warring States)': 'JP',
			'Sengoku Japan': 'JP',
			'Yamato Japan': 'JP',
			'Ryukyu Kingdom': 'JP',
			Ryukyu: 'JP',
			Okinawa: 'JP',

			// Joseon and pre-modern Korea
			Korea: 'KR',
			Joseon: 'KR',
			'Kingdom of Joseon': 'KR',
			'Joseon Dynasty': 'KR',
			'Chosŏn': 'KR',
			Choson: 'KR',
			'Choson Dynasty': 'KR',
			Goryeo: 'KR',
			'Kingdom of Goryeo': 'KR',
			Koryo: 'KR',
			Gojoseon: 'KR',
			Silla: 'KR',
			'Unified Silla': 'KR',
			'Korean Jin': 'KR',
			Baekje: 'KR',
			'Three Kingdoms of Korea': 'KR',

			// Korean Empire and colonial era
			'Korean Empire': 'KR',
			'Great Korean Empire': 'KR',
			'Empire of Korea': 'KR',
			'Korea under Japanese rule': 'KR',
			'Chōsen': 'KR',
			Chosen: 'KR',
			'Japanese Korea': 'KR',
			'Korea (Japan)': 'KR',

			// Partition and Korean War era
			'Korea (USA)': 'KR',
			'Korea (USSR)': 'KP',
			'Provisional Government of the Republic of Korea': 'KR',
			'People\'s Republic of Korea': 'KP'
		},
		labelAnchors: {
			JP: [138.0, 36.2],
			KR: [127.5, 36.0],
			KP: [127.0, 40.0]
		},
		anchorYears: [1868, 1910, 1945, 1953]
	},
	leaderTerms: JAPAN_KOREA_LEADER_TERMS,
	polityMetadata: JAPAN_KOREA_POLITY_METADATA,
	granularityRules: [
		{
			regionId: 'japan-korea',
			from: '1868-01-01',
			to: '1869-12-31',
			stepDays: 30,
			reason: 'Meiji Restoration'
		},
		{
			regionId: 'japan-korea',
			from: '1941-12-01',
			to: '1945-09-02',
			stepDays: 7,
			reason: 'World War II Pacific theater'
		},
		{
			regionId: 'japan-korea',
			from: '1950-06-01',
			to: '1953-07-27',
			stepDays: 7,
			reason: 'Korean War (1950–1953)'
		}
	] satisfies GranularityRule[]
};

export default bundle;
