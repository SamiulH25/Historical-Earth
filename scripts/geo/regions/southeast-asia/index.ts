import type { GranularityRule } from '../../../../src/lib/types/data.js';
import { SOUTHEAST_ASIA_LEADER_TERMS } from '../../../../src/lib/polity/leaders/southeast-asia.js';
import { SOUTHEAST_ASIA_POLITY_METADATA } from '../../government-types/southeast-asia.js';
import type { RegionalCurationBundle } from '../merge.js';

const bundle: RegionalCurationBundle = {
	border: {
		nameCountryCode: {
			// Thailand / Siam
			Thailand: 'TH',
			Siam: 'TH',
			'Kingdom of Siam': 'TH',
			'Kingdom of Thailand': 'TH',
			'Rattanakosin Kingdom': 'TH',
			Ayutthaya: 'TH',
			'Ayutthaya Kingdom': 'TH',
			'Lan Na': 'TH',
			TH: 'TH',

			// Vietnam
			Vietnam: 'VN',
			'Socialist Republic of Vietnam': 'VN',
			'Democratic Republic of Vietnam': 'VN',
			'Republic of Vietnam': 'VN',
			'State of Vietnam': 'VN',
			'North Vietnam': 'VN',
			'South Vietnam': 'VN',
			'Dai Viet': 'VN',
			'Dại Việt': 'VN',
			'Đại Việt': 'VN',
			'Nguyễn dynasty': 'VN',
			'Tây Sơn dynasty': 'VN',
			Annam: 'VN',
			Tonkin: 'VN',
			'Cochin China': 'VN',
			'French Indochina': 'VN',
			'French Indo-China': 'VN',
			VN: 'VN',

			// Laos
			Laos: 'LA',
			"Kingdom of Laos": 'LA',
			"Lao People's Democratic Republic": 'LA',
			LA: 'LA',

			// Cambodia
			Cambodia: 'KH',
			'Kingdom of Cambodia': 'KH',
			'Khmer Republic': 'KH',
			'Democratic Kampuchea': 'KH',
			"People's Republic of Kampuchea": 'KH',
			Khmer: 'KH',
			KH: 'KH',

			// Myanmar / Burma
			Burma: 'MM',
			Myanmar: 'MM',
			'Union of Burma': 'MM',
			'Republic of the Union of Myanmar': 'MM',
			'Burmese kingdoms': 'MM',
			MM: 'MM',

			// Malaysia
			Malaysia: 'MY',
			Malaya: 'MY',
			'Federation of Malaya': 'MY',
			'British Malaya': 'MY',
			'Malaysian Islamic states': 'MY',
			Malacca: 'MY',
			Sabah: 'MY',
			Sarawak: 'MY',
			MY: 'MY',

			// Singapore
			Singapore: 'SG',
			'Republic of Singapore': 'SG',
			SG: 'SG',

			// Indonesia
			Indonesia: 'ID',
			'Republic of Indonesia': 'ID',
			'United States of Indonesia': 'ID',
			'Dutch East Indies': 'ID',
			'Dutch East India': 'ID',
			Aceh: 'ID',
			Minang: 'ID',
			Java: 'ID',
			Sumatra: 'ID',
			Borneo: 'ID',
			ID: 'ID',

			// Philippines
			Philippines: 'PH',
			'Republic of the Philippines': 'PH',
			'Commonwealth of the Philippines': 'PH',
			'Spanish Philippines': 'PH',
			PH: 'PH',

			// Brunei
			Brunei: 'BN',
			'Brunei Darussalam': 'BN',
			'State of Brunei': 'BN',
			BN: 'BN',

			// Timor-Leste
			'East Timor': 'TL',
			'Timor-Leste': 'TL',
			'Portuguese Timor': 'TL',
			'Democratic Republic of Timor-Leste': 'TL',
			TL: 'TL'
		},
		labelAnchors: {
			TH: [101, 15],
			VN: [106, 16],
			LA: [103, 18],
			KH: [105, 12.5],
			MM: [96, 21],
			MY: [109, 4],
			SG: [103.8, 1.35],
			ID: [118, -2],
			PH: [122, 12],
			BN: [114.7, 4.5],
			TL: [125.7, -8.8]
		},
		anchorYears: [1945, 1954, 1965, 1975]
	},
	leaderTerms: SOUTHEAST_ASIA_LEADER_TERMS,
	polityMetadata: SOUTHEAST_ASIA_POLITY_METADATA,
	granularityRules: [
		{
			regionId: 'southeast-asia',
			from: '1945-08-17',
			to: '1949-12-27',
			stepDays: 30,
			reason: 'Indonesian War of Independence'
		},
		{
			regionId: 'southeast-asia',
			from: '1954-05-07',
			to: '1954-07-21',
			stepDays: 7,
			reason: 'Geneva Conference and partition of Vietnam'
		},
		{
			regionId: 'southeast-asia',
			from: '1965-03-08',
			to: '1975-04-30',
			stepDays: 30,
			reason: 'Vietnam War'
		},
		{
			regionId: 'southeast-asia',
			from: '1975-04-01',
			to: '1975-12-31',
			stepDays: 7,
			reason: 'Fall of Saigon and end of Vietnam War'
		}
	] satisfies GranularityRule[]
};

export default bundle;
