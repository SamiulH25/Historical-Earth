import type { GranularityRule } from '../../../../src/lib/types/data.js';
import { WEST_AFRICA_LEADER_TERMS } from '../../../../src/lib/polity/leaders/west-africa.js';
import { WEST_AFRICA_POLITY_METADATA } from '../../government-types/west-africa.js';
import type { RegionalCurationBundle } from '../merge.js';

const bundle: RegionalCurationBundle = {
	border: {
		nameCountryCode: {
			// Senegal
			Senegal: 'SN',
			'Republic of Senegal': 'SN',
			'French West Africa (Senegal)': 'SN',
			'Senegambia': 'SN',
			SN: 'SN',

			// Gambia
			Gambia: 'GM',
			'Republic of the Gambia': 'GM',
			'British Gambia': 'GM',
			'The Gambia': 'GM',
			GM: 'GM',

			// Guinea-Bissau
			'Guinea-Bissau': 'GW',
			'Republic of Guinea-Bissau': 'GW',
			'Portuguese Guinea': 'GW',
			GW: 'GW',

			// Guinea
			Guinea: 'GN',
			'Republic of Guinea': 'GN',
			'French Guinea': 'GN',
			'Guinea-Conakry': 'GN',
			GN: 'GN',

			// Sierra Leone
			'Sierra Leone': 'SL',
			'Republic of Sierra Leone': 'SL',
			'British Sierra Leone': 'SL',
			'Colony of Sierra Leone': 'SL',
			SL: 'SL',

			// Liberia
			Liberia: 'LR',
			'Republic of Liberia': 'LR',
			'American Colonization Society (Liberia)': 'LR',
			LR: 'LR',

			// Côte d'Ivoire
			"Côte d'Ivoire": 'CI',
			'Ivory Coast': 'CI',
			'Republic of Côte d\'Ivoire': 'CI',
			'French Ivory Coast': 'CI',
			'French West Africa (Ivory Coast)': 'CI',
			CI: 'CI',

			// Ghana
			Ghana: 'GH',
			'Republic of Ghana': 'GH',
			'Gold Coast': 'GH',
			'British Gold Coast': 'GH',
			'Gold Coast Colony': 'GH',
			'United Gold Coast Convention': 'GH',
			GH: 'GH',

			// Togo
			Togo: 'TG',
			'Republic of Togo': 'TG',
			'French Togoland': 'TG',
			'German Togoland': 'TG',
			'Togoland': 'TG',
			TG: 'TG',

			// Benin
			Benin: 'BJ',
			'Republic of Benin': 'BJ',
			Dahomey: 'BJ',
			'Kingdom of Dahomey': 'BJ',
			'French Dahomey': 'BJ',
			'People\'s Republic of Benin': 'BJ',
			BJ: 'BJ',

			// Nigeria
			Nigeria: 'NG',
			'Federal Republic of Nigeria': 'NG',
			'British Nigeria': 'NG',
			'Colony and Protectorate of Nigeria': 'NG',
			'Northern Nigeria Protectorate': 'NG',
			'Southern Nigeria Protectorate': 'NG',
			'Biafra': 'NG',
			'Republic of Biafra': 'NG',
			NG: 'NG',

			// Niger
			Niger: 'NE',
			'Republic of Niger': 'NE',
			'French Niger': 'NE',
			'French West Africa (Niger)': 'NE',
			NE: 'NE',

			// Burkina Faso
			'Burkina Faso': 'BF',
			'Upper Volta': 'BF',
			'Republic of Upper Volta': 'BF',
			'French Upper Volta': 'BF',
			BF: 'BF',

			// Mali
			Mali: 'ML',
			'Republic of Mali': 'ML',
			'French Sudan': 'ML',
			'Sudanese Republic': 'ML',
			'Mali Federation': 'ML',
			'French West Africa (Sudan)': 'ML',
			ML: 'ML',

			// Cape Verde
			'Cape Verde': 'CV',
			'Republic of Cape Verde': 'CV',
			'Cabo Verde': 'CV',
			'Portuguese Cape Verde': 'CV',
			CV: 'CV',

			// Pre-colonial empires and kingdoms
			Songhai: 'ML',
			'Songhai Empire': 'ML',
			Mali: 'ML',
			'Mali Empire': 'ML',
			Asante: 'GH',
			'Asante Empire': 'GH',
			Akan: 'GH',
			Fante: 'GH',
			Accra: 'GH',
			'Gold Coast': 'GH',
			'Gold Coast (GB)': 'GH',
			Benin: 'NG',
			'Kingdom of Benin': 'NG',
			Oyo: 'NG',
			'Oyo Empire': 'NG',
			'Hausa States': 'NG',
			'Bornu-Kanem': 'NG',
			'Kanem-Bornu': 'NG',
			'Sokoto Caliphate': 'NG',
			'Fulani Empire': 'NG',
			'Borgu States': 'NG',
			Lagos: 'NG',
			Ibadan: 'NG',
			Calabar: 'NG',
			Opobo: 'NG',
			Dahomey: 'BJ',
			Cotonou: 'BJ',
			'Futa Jalon': 'GN',
			'Futa Toro': 'SN',
			Segu: 'ML',
			Kaarta: 'ML',
			'Dendi Kingdom': 'ML',
			'Mossi States': 'BF',
			'Wassoulou Empire': 'ML',
			'First Samori Empire': 'ML',
			'Second Samori Empire': 'ML',
			'Rabih az-Zubayr': 'NE',
			'Sultanate of Damagaram': 'NE',
			Air: 'NE',
			Tekrur: 'SN',
			'Ato trading confederacy': 'SN',
			Senegal: 'SN',
			'Senegal (FR)': 'SN',
			Gambia: 'GM',
			'Sierra Leone': 'SL',
			Liberia: 'LR',
			'Ivory Coast': 'CI',
			Togoland: 'TG',
			'Portuguese Guinea': 'GW',
			Portugal: 'PT',

			// Regional / historical
			'French West Africa': 'SN',
			'British West Africa': 'GH',
			'West African Federation': 'GH',
			'Portuguese West Africa': 'GW'
		},
		labelAnchors: {
			SN: [-14.5, 14.5],
			GM: [-15.3, 13.4],
			GW: [-15.2, 12.0],
			GN: [-10.9, 10.5],
			SL: [-11.8, 8.5],
			LR: [-9.4, 6.4],
			CI: [-5.5, 7.5],
			GH: [-1.0, 7.9],
			TG: [1.2, 8.6],
			BJ: [2.3, 9.3],
			NG: [8.7, 9.1],
			NE: [8.1, 17.6],
			BF: [-1.6, 12.4],
			ML: [-3.5, 17.6],
			CV: [-23.6, 15.1]
		},
		anchorYears: [1600, 1650, 1700, 1800, 1957, 1960, 1963, 1975, 1991]
	},
	leaderTerms: WEST_AFRICA_LEADER_TERMS,
	polityMetadata: WEST_AFRICA_POLITY_METADATA,
	granularityRules: [
		{
			regionId: 'west-africa',
			from: '1957-03-06',
			to: '1957-12-31',
			stepDays: 30,
			reason: 'Ghana independence (first sub-Saharan nation)'
		},
		{
			regionId: 'west-africa',
			from: '1960-01-01',
			to: '1960-12-31',
			stepDays: 30,
			reason: 'Year of Africa — first decolonization wave'
		},
		{
			regionId: 'west-africa',
			from: '1967-05-30',
			to: '1970-01-15',
			stepDays: 30,
			reason: 'Nigerian Civil War (Biafra)'
		},
		{
			regionId: 'west-africa',
			from: '1975-07-05',
			to: '1975-12-31',
			stepDays: 30,
			reason: 'Cape Verde and Guinea-Bissau independence'
		},
		{
			regionId: 'west-africa',
			from: '1991-01-01',
			to: '1994-12-31',
			stepDays: 30,
			reason: 'West African democratization wave'
		}
	] satisfies GranularityRule[]
};

export default bundle;
