import { ANDEAN_SOUTHERN_CONE_LEADER_TERMS } from '../../../../src/lib/polity/leaders/andean-southern-cone.js';
import { ANDEAN_SOUTHERN_CONE_POLITY_METADATA } from '../../government-types/andean-southern-cone.js';
import type { GranularityRule } from '../../../../src/lib/types/data.js';
import type { RegionalCurationBundle } from '../merge.js';

const bundle: RegionalCurationBundle = {
	border: {
		nameCountryCode: {
			// Argentina
			Argentina: 'AR',
			AR: 'AR',
			'Argentine Republic': 'AR',
			'Argentine Confederation': 'AR',
			'United Provinces of the Río de la Plata': 'AR',
			'United Provinces of South America': 'AR',
			'United Provinces of Rio de la Plata': 'AR',
			'Confederation of the Rio de la Plata': 'AR',
			'Buenos Aires': 'AR',
			'Province of Buenos Aires': 'AR',
			'Viceroyalty of the Río de la Plata': 'AR',
			'Viceroyalty of Rio de la Plata': 'AR',
			'Río de la Plata': 'AR',
			'Rio de la Plata': 'AR',
			'United Provinces of La Plata': 'AR',

			// Chile
			Chile: 'CL',
			CL: 'CL',
			'Republic of Chile': 'CL',
			'Captaincy General of Chile': 'CL',
			'Kingdom of Chile': 'CL',
			'Chilean Republic': 'CL',

			// Peru
			Peru: 'PE',
			PE: 'PE',
			'Republic of Peru': 'PE',
			'Vice-Royalty of Peru': 'PE',
			'Vice Royalty of Peru': 'PE',
			'Viceroyalty of Peru': 'PE',
			'Captaincy General of Lima': 'PE',
			'Inca Empire': 'PE',
			Tawantinsuyu: 'PE',
			'Peru-Bolivian Confederation': 'PE',

			// Bolivia
			Bolivia: 'BO',
			BO: 'BO',
			'Republic of Bolivia': 'BO',
			'Plurinational State of Bolivia': 'BO',
			'Upper Peru': 'BO',
			'Alto Perú': 'BO',
			'Alto Peru': 'BO',
			'Charcas': 'BO',
			'Audiencia of Charcas': 'BO',

			// Ecuador
			Ecuador: 'EC',
			EC: 'EC',
			'Republic of Ecuador': 'EC',
			'Presidency of Quito': 'EC',
			'Real Audiencia of Quito': 'EC',
			'Captaincy General of Quito': 'EC',
			Quito: 'EC',
			'Gran Colombia (Ecuador)': 'EC',

			// Uruguay
			Uruguay: 'UY',
			UY: 'UY',
			'Oriental Republic of Uruguay': 'UY',
			'Banda Oriental': 'UY',
			'Cisplatine Province': 'UY',
			'Cisplatina': 'UY',
			'Province of the Eastern Band': 'UY',
			'Liga Federal': 'UY',

			// Paraguay
			Paraguay: 'PY',
			PY: 'PY',
			'Republic of Paraguay': 'PY',
			'Governorate of Paraguay': 'PY',
			'Governorate of Paraguay and Buenos Aires': 'PY',

			// Falkland Islands
			'Falkland Islands': 'FK',
			'Islas Malvinas': 'FK',
			Malvinas: 'FK',
			FK: 'FK',

			// Regional / indigenous labels
			Patagonia: 'AR',
			'Patagonian shellfish and marine mammal hunters': 'AR',
			Mapuche: 'CL',
			'Mapuche territory': 'CL',
			Araucanía: 'CL',
			Guarani: 'PY',
			'Guaraní': 'PY',
			'Chaco tribes': 'PY',
			'Amazon tribes (Andes)': 'PE'
		},
		labelAnchors: {
			AR: [-64, -34],
			CL: [-71, -35],
			PE: [-75, -10],
			BO: [-64, -17],
			EC: [-78.5, -1.5],
			UY: [-56, -33],
			PY: [-58, -23],
			FK: [-59, -52]
		},
		anchorYears: [1810, 1816, 1818, 1821, 1824, 1825, 1828, 1830, 1836, 1883]
	},
	leaderTerms: ANDEAN_SOUTHERN_CONE_LEADER_TERMS,
	polityMetadata: ANDEAN_SOUTHERN_CONE_POLITY_METADATA,
	granularityRules: [
		{
			regionId: 'andean-southern-cone',
			from: '1810-05-01',
			to: '1825-12-31',
			stepDays: 30,
			reason: 'Latin American independence wars'
		},
		{
			regionId: 'andean-southern-cone',
			from: '1836-05-01',
			to: '1839-02-28',
			stepDays: 30,
			reason: 'Peru-Bolivian Confederation'
		},
		{
			regionId: 'andean-southern-cone',
			from: '1879-04-01',
			to: '1884-10-31',
			stepDays: 30,
			reason: 'War of the Pacific'
		},
		{
			regionId: 'andean-southern-cone',
			from: '1982-04-01',
			to: '1982-06-30',
			stepDays: 1,
			reason: 'Falklands War'
		}
	] satisfies GranularityRule[]
};

export default bundle;
