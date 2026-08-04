import type { GranularityRule } from '../../../../src/lib/types/data.js';
import { WESTERN_EUROPE_LEADER_TERMS } from '../../../../src/lib/polity/leaders/western-europe.js';
import { WESTERN_EUROPE_POLITY_METADATA } from '../../government-types/western-europe.js';
import type { RegionalCurationBundle } from '../merge.js';

const bundle: RegionalCurationBundle = {
	border: {
		nameCountryCode: {
			// France
			France: 'FR',
			'Kingdom of France': 'FR',
			'(Kingdom of France)': 'FR',
			'Bourbon Kingdom of France': 'FR',
			'(Bourbon Kingdom of France)': 'FR',
			'Napoleonic France': 'FR',
			'French Empire': 'FR',
			'First French Empire': 'FR',
			'Second French Empire': 'FR',
			'French Republic': 'FR',
			'French First Republic': 'FR',
			'French Second Republic': 'FR',
			'French Third Republic': 'FR',
			'French Fourth Republic': 'FR',
			'French Fifth Republic': 'FR',
			'French Consulate': 'FR',
			'Vichy France': 'FR',
			FR: 'FR',

			// Germany
			Germany: 'DE',
			'German Empire': 'DE',
			'Weimar Republic': 'DE',
			'Third Reich': 'DE',
			'Nazi Germany': 'DE',
			'West Germany': 'DE',
			'East Germany': 'DD',
			'German Democratic Republic': 'DD',
			'Federal Republic of Germany': 'DE',
			'Holy Roman Empire': 'DE',
			Prussia: 'DE',
			'Kingdom of Prussia': 'DE',
			'North German Confederation': 'DE',
			'German Confederation': 'DE',
			'Germany (France)': 'DE',
			'Germany (Soviet)': 'DE',
			'Germany (UK)': 'DE',
			'Germany (USA)': 'DE',
			'Saar Protectorate': 'DE',
			Bavaria: 'DE',
			Saxony: 'DE',
			Hanover: 'DE',
			Baden: 'DE',
			Württemberg: 'DE',
			'East Prussia': 'DE',
			'Duchy of Bavaria': 'DE',
			'Electorate of Saxony': 'DE',
			'Electorate of Hanover': 'DE',
			'Kingdom of Württemberg': 'DE',
			DE: 'DE',

			// Italy
			Italy: 'IT',
			'Kingdom of Italy': 'IT',
			'Kingfom of Italy': 'IT',
			'Italian Republic': 'IT',
			'Papal States': 'VA',
			Sardinia: 'IT',
			'Kingdom of Sardinia': 'IT',
			'Sardinia-Piedmont': 'IT',
			Savoy: 'IT',
			'Kingdom of the Two Sicilies': 'IT',
			Naples: 'IT',
			Sicily: 'IT',
			Lombardy: 'IT',
			Venetia: 'IT',
			Venice: 'IT',
			'Milano (Austria)': 'IT',
			Modena: 'IT',
			Parma: 'IT',
			Tuscany: 'IT',
			IT: 'IT',

			// Spain
			Spain: 'ES',
			'Kingdom of Spain': 'ES',
			'Francoist Spain': 'ES',
			'Spanish State': 'ES',
			'Second Spanish Republic': 'ES',
			ES: 'ES',

			// Portugal
			Portugal: 'PT',
			'Kingdom of Portugal': 'PT',
			'Portuguese Republic': 'PT',
			PT: 'PT',

			// Netherlands
			Netherlands: 'NL',
			'Dutch Republic': 'NL',
			'United Provinces': 'NL',
			'Batavian Republic': 'NL',
			'Kingdom of Holland': 'NL',
			'United Kingdom of the Netherlands': 'NL',
			'Habsburg Netherlands': 'NL',
			'Austrian Netherlands': 'BE',
			'Spanish Netherlands': 'BE',
			'Netherlands Antilles': 'NL',
			NL: 'NL',

			// Belgium
			Belgium: 'BE',
			'Kingdom of Belgium': 'BE',
			BE: 'BE',

			// Luxembourg
			Luxembourg: 'LU',
			'Grand Duchy of Luxembourg': 'LU',
			LU: 'LU',

			// Switzerland
			Switzerland: 'CH',
			'Swiss Confederation': 'CH',
			'Helvetic Republic': 'CH',
			'Republic of the Seven Zenden': 'CH',
			CH: 'CH',

			// Austria
			Austria: 'AT',
			'Austrian Empire': 'AT',
			'Habsburg Monarchy': 'AT',
			'Austro-Hungarian Empire': 'AT',
			'Austria-Hungary': 'AT',
			'Republic of Austria': 'AT',
			AT: 'AT',

			// Microstates
			Monaco: 'MC',
			MC: 'MC',
			Andorra: 'AD',
			AD: 'AD',
			Liechtenstein: 'LI',
			LI: 'LI',
			Malta: 'MT',
			MT: 'MT',
			'San Marino': 'SM',
			SM: 'SM',
			Vatican: 'VA',
			'Vatican City': 'VA',
			VA: 'VA'
		},
		labelAnchors: {
			FR: [2.5, 46.5],
			DE: [10.5, 51],
			IT: [12.5, 42.5],
			ES: [-3.5, 40],
			PT: [-8, 39.5],
			NL: [5.5, 52.2],
			BE: [4.5, 50.5],
			CH: [8, 46.8],
			AT: [14, 47.5]
		},
		anchorYears: [1789, 1815, 1871, 1914, 1918, 1939, 1945, 1989, 1990]
	},
	leaderTerms: WESTERN_EUROPE_LEADER_TERMS,
	polityMetadata: WESTERN_EUROPE_POLITY_METADATA,
	granularityRules: [
		{
			regionId: 'western-europe',
			from: '1789-05-05',
			to: '1799-11-09',
			stepDays: 30,
			reason: 'French Revolution'
		},
		{
			regionId: 'western-europe',
			from: '1803-05-18',
			to: '1815-06-18',
			stepDays: 30,
			reason: 'Napoleonic Wars'
		},
		{
			regionId: 'western-europe',
			from: '1914-08-04',
			to: '1918-11-11',
			stepDays: 30,
			reason: 'World War I'
		},
		{
			regionId: 'western-europe',
			from: '1939-09-03',
			to: '1945-09-02',
			stepDays: 30,
			reason: 'World War II'
		},
		{
			regionId: 'western-europe',
			from: '1968-05-03',
			to: '1968-06-30',
			stepDays: 7,
			reason: 'May 1968 protests in France'
		},
		{
			regionId: 'western-europe',
			from: '1989-11-01',
			to: '1990-10-03',
			stepDays: 7,
			reason: 'Fall of the Berlin Wall and German reunification'
		}
	] satisfies GranularityRule[]
};

export default bundle;
