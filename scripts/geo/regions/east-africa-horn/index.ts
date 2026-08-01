import type { GranularityRule } from '../../../../src/lib/types/data.js';
import { EAST_AFRICA_HORN_LEADER_TERMS } from '../../../../src/lib/polity/leaders/east-africa-horn.js';
import { EAST_AFRICA_HORN_POLITY_METADATA } from '../../government-types/east-africa-horn.js';
import type { RegionalCurationBundle } from '../merge.js';

const bundle: RegionalCurationBundle = {
	border: {
		nameCountryCode: {
			// Ethiopia
			Ethiopia: 'ET',
			'Ethiopian Empire': 'ET',
			Abyssinia: 'ET',
			'Empire of Ethiopia': 'ET',
			'Federal Democratic Republic of Ethiopia': 'ET',
			"Derg (People's Democratic Republic of Ethiopia)": 'ET',
			"People's Democratic Republic of Ethiopia": 'ET',
			ET: 'ET',

			// Eritrea
			Eritrea: 'ER',
			'State of Eritrea': 'ER',
			'Italian Eritrea': 'ER',
			ER: 'ER',

			// Djibouti
			Djibouti: 'DJ',
			'Republic of Djibouti': 'DJ',
			'French Somaliland': 'DJ',
			'French Territory of the Afars and the Issas': 'DJ',
			DJ: 'DJ',

			// Somalia
			Somalia: 'SO',
			'Federal Republic of Somalia': 'SO',
			'Somali Republic': 'SO',
			'British Somaliland': 'SO',
			'Italian Somaliland': 'SO',
			'Somaliland': 'SO',
			SO: 'SO',

			// Kenya
			Kenya: 'KE',
			'Republic of Kenya': 'KE',
			'British East Africa': 'KE',
			'East Africa Protectorate': 'KE',
			'Kenya Colony': 'KE',
			KE: 'KE',

			// Uganda
			Uganda: 'UG',
			'Republic of Uganda': 'UG',
			'Uganda Protectorate': 'UG',
			'British Uganda': 'UG',
			UG: 'UG',

			// Tanzania
			Tanzania: 'TZ',
			'Tanzania, United Republic of': 'TZ',
			'United Republic of Tanzania': 'TZ',
			Tanganyika: 'TZ',
			'German E. Africa (Tanganyika)': 'TZ',
			'German East Africa': 'TZ',
			Zanzibar: 'TZ',
			'Sultanate of Zanzibar': 'TZ',
			"People's Republic of Zanzibar": 'TZ',
			TZ: 'TZ',

			// Rwanda
			Rwanda: 'RW',
			'Republic of Rwanda': 'RW',
			'Ruanda-Urundi': 'RW',
			'Ruanda': 'RW',
			RW: 'RW',

			// Burundi
			Burundi: 'BI',
			'Republic of Burundi': 'BI',
			Urundi: 'BI',
			BI: 'BI',

			// South Sudan
			'South Sudan': 'SS',
			'Republic of South Sudan': 'SS',
			'Southern Sudan': 'SS',
			SS: 'SS',

			// Pre-colonial and regional polities
			Adal: 'ET',
			Awsa: 'ET',
			Oromo: 'ET',
			'Harer (Egypt)': 'ET',
			Madagascar: 'MG',
			Imerina: 'MG',
			'Expansionist Kingdom of Merina': 'MG',
			'British East Africa': 'KE',
			'British Protectorate': 'KE',
			'Rift Valley States': 'KE',
			Somalia: 'SO',
			'Sultinate of Zanzibar': 'TZ',
			Buganda: 'UG',
			Bunyoro: 'UG',
			Nkore: 'UG',
			'Mirambo Unyanyembe Ukimbu': 'TZ',
			MG: 'MG',

			// Colonial / composite labels
			'Anglo-Egyption Sudan': 'SS',
			'Anglo-Egyptian Sudan': 'SS',
			'Italian East Africa': 'ET',
			'British East Africa Protectorate': 'KE'
		},
		labelAnchors: {
			ET: [39.0, 9.0],
			ER: [39.0, 15.5],
			DJ: [42.5, 11.5],
			SO: [46.0, 5.0],
			KE: [37.5, 0.5],
			UG: [32.5, 1.5],
			TZ: [35.0, -6.0],
			RW: [29.9, -2.0],
			BI: [29.9, -3.5],
			SS: [30.0, 7.5],
			MG: [46.9, -18.8]
		},
		anchorYears: [1600, 1650, 1896, 1935, 1963, 1974, 1991, 1994, 2011]
	},
	leaderTerms: EAST_AFRICA_HORN_LEADER_TERMS,
	polityMetadata: EAST_AFRICA_HORN_POLITY_METADATA,
	granularityRules: [
		{
			regionId: 'east-africa-horn',
			from: '1974-09-01',
			to: '1991-05-31',
			stepDays: 30,
			reason: 'Ethiopian Civil War'
		},
		{
			regionId: 'east-africa-horn',
			from: '1998-05-01',
			to: '2000-12-31',
			stepDays: 30,
			reason: 'Eritrean–Ethiopian War'
		},
		{
			regionId: 'east-africa-horn',
			from: '1994-04-06',
			to: '1994-07-18',
			stepDays: 7,
			reason: 'Rwandan genocide'
		},
		{
			regionId: 'east-africa-horn',
			from: '2020-11-01',
			to: '2022-11-30',
			stepDays: 30,
			reason: 'Tigray War'
		}
	] satisfies GranularityRule[]
};

export default bundle;
