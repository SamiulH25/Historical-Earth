import type { GranularityRule } from '../../../../src/lib/types/data.js';
import { SOUTHERN_AFRICA_LEADER_TERMS } from '../../../../src/lib/polity/leaders/southern-africa.js';
import { SOUTHERN_AFRICA_POLITY_METADATA } from '../../government-types/southern-africa.js';
import type { RegionalCurationBundle } from '../merge.js';

const bundle: RegionalCurationBundle = {
	border: {
		nameCountryCode: {
			// South Africa
			'South Africa': 'ZA',
			'Union of South Africa': 'ZA',
			'Republic of South Africa': 'ZA',
			'South African Republic': 'ZA',
			'Transvaal': 'ZA',
			'Orange Free State': 'ZA',
			'Cape Colony': 'ZA',
			'Natal': 'ZA',
			'British South Africa': 'ZA',
			'Apartheid South Africa': 'ZA',
			ZA: 'ZA',

			// Namibia
			Namibia: 'NA',
			'Republic of Namibia': 'NA',
			'South West Africa': 'NA',
			'German South West Africa': 'NA',
			'South-West Africa': 'NA',
			NA: 'NA',

			// Botswana
			Botswana: 'BW',
			'Republic of Botswana': 'BW',
			'Bechuanaland': 'BW',
			'Bechuanaland Protectorate': 'BW',
			'British Bechuanaland': 'BW',
			BW: 'BW',

			// Zimbabwe
			Zimbabwe: 'ZW',
			'Republic of Zimbabwe': 'ZW',
			Rhodesia: 'ZW',
			'Southern Rhodesia': 'ZW',
			'Federation of Rhodesia and Nyasaland': 'ZW',
			'Zimbabwe Rhodesia': 'ZW',
			ZW: 'ZW',

			// Zambia
			Zambia: 'ZM',
			'Republic of Zambia': 'ZM',
			'Northern Rhodesia': 'ZM',
			'British Northern Rhodesia': 'ZM',
			ZM: 'ZM',

			// Malawi
			Malawi: 'MW',
			'Republic of Malawi': 'MW',
			Nyasaland: 'MW',
			'British Nyasaland': 'MW',
			'Federation of Rhodesia and Nyasaland (Nyasaland)': 'MW',
			MW: 'MW',

			// Mozambique
			Mozambique: 'MZ',
			'Republic of Mozambique': 'MZ',
			'Portuguese Mozambique': 'MZ',
			'Portuguese East Africa': 'MZ',
			MZ: 'MZ',

			// Lesotho
			Lesotho: 'LS',
			'Kingdom of Lesotho': 'LS',
			Basutoland: 'LS',
			'Basutoland Protectorate': 'LS',
			LS: 'LS',

			// Eswatini
			Eswatini: 'SZ',
			Swaziland: 'SZ',
			'Kingdom of Eswatini': 'SZ',
			'Kingdom of Swaziland': 'SZ',
			'Swazi Kingdom': 'SZ',
			SZ: 'SZ',

			// Angola
			Angola: 'AO',
			'Republic of Angola': 'AO',
			'Portuguese Angola': 'AO',
			'Portuguese West Africa (Angola)': 'AO',
			AO: 'AO',

			// DR Congo
			'Democratic Republic of the Congo': 'CD',
			'DR Congo': 'CD',
			Zaire: 'CD',
			'Republic of the Congo (Léopoldville)': 'CD',
			'Belgian Congo': 'CD',
			'Congo Free State': 'CD',
			'Congo-Kinshasa': 'CD',
			CD: 'CD',

			// Republic of the Congo
			'Republic of the Congo': 'CG',
			'Congo-Brazzaville': 'CG',
			'French Congo': 'CG',
			'Middle Congo': 'CG',
			'People\'s Republic of the Congo': 'CG',
			CG: 'CG',

			// Gabon
			Gabon: 'GA',
			'Gabonese Republic': 'GA',
			'French Gabon': 'GA',
			GA: 'GA',

			// Cameroon
			Cameroon: 'CM',
			'Republic of Cameroon': 'CM',
			'French Cameroon': 'CM',
			'British Cameroon': 'CM',
			'German Kamerun': 'CM',
			'United Republic of Cameroon': 'CM',
			CM: 'CM',

			// Central African Republic
			'Central African Republic': 'CF',
			'Central African Empire': 'CF',
			'Oubangui-Chari': 'CF',
			'French Equatorial Africa (Oubangui-Chari)': 'CF',
			CF: 'CF',

			// Equatorial Guinea
			'Equatorial Guinea': 'GQ',
			'Republic of Equatorial Guinea': 'GQ',
			'Spanish Guinea': 'GQ',
			'Spanish Equatorial Africa': 'GQ',
			GQ: 'GQ',

			// São Tomé and Príncipe
			'São Tomé and Príncipe': 'ST',
			'Sao Tome and Principe': 'ST',
			'Democratic Republic of São Tomé and Príncipe': 'ST',
			'Portuguese São Tomé and Príncipe': 'ST',
			ST: 'ST',

			// Pre-colonial kingdoms and empires
			Zulu: 'ZA',
			Zululand: 'ZA',
			'Zulu Kingdom': 'ZA',
			Nguni: 'ZA',
			Ndebele: 'ZA',
			Sotho: 'ZA',
			Xhosa: 'ZA',
			Ngwato: 'ZA',
			'Griqualand West': 'ZA',
			'Delagoa Bay': 'MZ',
			'Angola (Portugal)': 'AO',
			Congo: 'CD',
			Kuba: 'CD',
			Luba: 'CD',
			Lunda: 'CD',
			Teke: 'CD',
			Yeke: 'CD',
			Kong: 'CD',
			'Kong Empire': 'CD',
			Imbangala: 'AO',
			Ovimbundu: 'AO',
			Yaka: 'CD',
			Mbailundu: 'AO',
			Rozwi: 'ZW',
			Mwenemutapa: 'ZW',
			Shona: 'ZW',
			Barotse: 'ZM',
			Lozi: 'ZM',
			Kazembe: 'ZM',
			'Spanish Guinea': 'GQ',
			'French Gabon': 'GA',
			Bagirmi: 'CF',
			Wadai: 'CF',
			'Wadai Empire': 'CF',

			// Regional / historical
			'French Equatorial Africa': 'CG',
			'Portuguese Africa': 'AO',
			'Southern Africa': 'ZA',
			'Central Africa': 'CD'
		},
		labelAnchors: {
			ZA: [25.0, -29.0],
			NA: [17.1, -22.0],
			BW: [24.7, -22.3],
			ZW: [29.9, -19.0],
			ZM: [27.8, -13.1],
			MW: [34.3, -13.3],
			MZ: [35.5, -18.7],
			LS: [28.2, -29.6],
			SZ: [31.5, -26.5],
			AO: [17.9, -12.5],
			CD: [23.7, -4.0],
			CG: [15.3, -0.8],
			GA: [11.6, -0.8],
			CM: [12.4, 5.9],
			CF: [20.9, 6.6],
			GQ: [10.3, 1.7],
			ST: [6.6, 0.2]
		},
		anchorYears: [1600, 1650, 1815, 1880, 1910, 1960, 1964, 1975, 1990, 1994]
	},
	leaderTerms: SOUTHERN_AFRICA_LEADER_TERMS,
	polityMetadata: SOUTHERN_AFRICA_POLITY_METADATA,
	granularityRules: [
		{
			regionId: 'southern-africa',
			from: '1960-01-01',
			to: '1960-12-31',
			stepDays: 30,
			reason: 'Year of Africa — central/southern decolonization wave'
		},
		{
			regionId: 'southern-africa',
			from: '1975-01-01',
			to: '1975-12-31',
			stepDays: 30,
			reason: 'Portuguese Africa decolonization (Angola, Mozambique)'
		},
		{
			regionId: 'southern-africa',
			from: '1990-02-02',
			to: '1990-12-31',
			stepDays: 30,
			reason: 'Apartheid reform — Mandela release and negotiations begin'
		},
		{
			regionId: 'southern-africa',
			from: '1990-03-21',
			to: '1990-12-31',
			stepDays: 30,
			reason: 'Namibian independence'
		},
		{
			regionId: 'southern-africa',
			from: '1994-04-27',
			to: '1994-12-31',
			stepDays: 30,
			reason: 'End of apartheid — South Africa\'s first democratic elections'
		}
	] satisfies GranularityRule[]
};

export default bundle;
