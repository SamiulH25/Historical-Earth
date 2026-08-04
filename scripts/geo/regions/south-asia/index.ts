import { SA_LEADER_TERMS } from '../../../../src/lib/polity/leaders/south-asia.js';
import { SA_POLITY_METADATA } from '../../government-types/south-asia.js';
import type { GranularityRule } from '../../../../src/lib/types/data.js';
import type { RegionalCurationBundle } from '../merge.js';

const bundle: RegionalCurationBundle = {
	border: {
		nameCountryCode: {
			// Modern nations
			India: 'IN',
			Pakistan: 'PK',
			Bangladesh: 'BD',
			'Sri Lanka': 'LK',
			Nepal: 'NP',
			Bhutan: 'BT',
			Maldives: 'MV',
			Afghanistan: 'AF',
			// Mughal and early modern empires
			'Mughal Empire': 'IN',
			'Timurid Empire': 'AF',
			'Vijayanagara Empire': 'IN',
			Vijayanagara: 'IN',
			'Maratha Empire': 'IN',
			Maratha: 'IN',
			'Maratha Confederacy': 'IN',
			'Mahratta states': 'IN',
			'Sikh Empire': 'IN',
			'Sikh Confederacy': 'IN',
			Sikhs: 'IN',
			'Durrani Empire': 'AF',
			'Durrani Dynasty': 'AF',
			'Kingdom of Mysore': 'IN',
			Mysore: 'IN',
			'Mysore (Indian princely state)': 'IN',
			"Nizam's Dominions": 'IN',
			'Hyderabad State': 'IN',
			Rajputana: 'IN',
			Rajputs: 'IN',
			'Sultanate of Bengal': 'BD',
			'Nawabs of Bengal': 'BD',
			Bengal: 'IN',
			Madras: 'IN',
			Multan: 'IN',
			'Nawab of Awadh': 'IN',
			Oudh: 'IN',
			'Kingdom of Mysore': 'IN',
			Travancore: 'IN',
			Cochin: 'IN',
			Lahore: 'IN',
			Sind: 'IN',
			Sindh: 'IN',
			'Sind-Habbari Dynasty': 'PK',
			'Sind-Samma Dynasty': 'PK',
			Kashmir: 'IN',
			'Kashmir and Jammu': 'IN',
			'Kashmiri Sultanate': 'IN',
			// British colonial era
			'British East India Company': 'IN',
			'British Raj': 'IN',
			'British India': 'IN',
			'Indian Empire': 'IN',
			'British Ceylon': 'LK',
			'Dutch Ceylon': 'LK',
			'Portuguese Ceylon': 'LK',
			Ceylon: 'LK',
			'Ceylon (Dutch)': 'LK',
			'Dominion of Ceylon': 'LK',
			'French India': 'IN',
			'Danish India': 'IN',
			Goa: 'IN',
			// Partition and post-colonial
			'Dominion of India': 'IN',
			'Union of India': 'IN',
			'Republic of India': 'IN',
			'East Pakistan': 'PK',
			'West Pakistan': 'PK',
			'Dominion of Pakistan': 'PK',
			'Islamic Republic of Pakistan': 'PK',
			"People's Republic of Bangladesh": 'BD',
			// Himalayan kingdoms
			'Kingdom of Bhutan': 'BT',
			'Sikkim (Indian princely state)': 'IN',
			'Arakan (Indian princely state)': 'BD',
			Arakan: 'BD',
			// Afghan polities
			'Emirate of Afghanistan': 'AF',
			'Kingdom of Afghanistan': 'AF',
			'Republic of Afghanistan': 'AF',
			'Islamic Emirate of Afghanistan': 'AF',
			// Regional composite labels (Ahmadnagar, Bijapur, Golconda, Orissa, Islamic and Hindu states)
			// intentionally unmapped — basemap names surface via MAJOR_EMPIRE_NAMES
			'Oman (British Raj)': 'IN',
			'Thanjavur Maratha Kingdom': 'IN'
		},
		labelAnchors: {
			IN: [78, 22],
			PK: [69, 30],
			BD: [90, 24],
			AF: [67, 33]
		},
		anchorYears: [1757, 1857, 1947, 1971, 1979]
	},
	leaderTerms: SA_LEADER_TERMS,
	polityMetadata: SA_POLITY_METADATA,
	granularityRules: [
		{
			regionId: 'south-asia',
			from: '1947-08-01',
			to: '1948-01-31',
			stepDays: 7,
			reason: 'Partition of India'
		},
		{
			regionId: 'south-asia',
			from: '1971-03-01',
			to: '1971-12-31',
			stepDays: 7,
			reason: 'Bangladesh Liberation War'
		},
		{
			regionId: 'south-asia',
			from: '1999-05-01',
			to: '1999-07-31',
			stepDays: 7,
			reason: 'Kargil War'
		}
	] satisfies GranularityRule[]
};

export default bundle;
