/**
 * Medieval placeholder polities (1000–1599) — enriched with real source data.
 *
 * Cliopatria covers Eurasia and Africa well but has near-zero coverage for
 * pre-Columbian Americas, Aboriginal Australia, Polynesia, Amazonia, and the
 * Zimbabwe-complex. These polygons fill those gaps with honest labels.
 *
 * Sources (open-licensed where possible):
 *  - Mississippian / Plains / Pacific Northwest / Thule: refined from
 *    Native Land Digital (CC0, https://native-land.ca, territories of
 *    Cherokee, Chickasaw, Choctaw, Muscogee for Mississippian; Pawnee/Arikara
 *    for Plains; Coast Salish/Kwakwaka’wakw for Pacific Northwest; Inupiat/
 *    Inuvialuit for Thule) + Wikimedia Commons File:Mississippian_sites_on_Lower_Ohio_Map_HRoe_2010.jpg (CC BY-SA) and Britannica "Mississippian culture".
 *  - Hispaniola 5 chiefdoms: Wikipedia "Chiefdoms of Hispaniola" (CC BY-SA 4.0)
 *    — Marién, Maguá, Maguana, Jaragua, Higüey with capitals El Guarico,
 *    Santo Cerro, Corral de los Indios, Guava (Léogâne), Higüey. Boundaries
 *    use geographic element references (rivers/mountains) from the article and
 *    modern province mapping. Kalinago (Lesser Antilles) from same article.
 *  - Marajoara: Nimuendajú (2017) Mapa Etno-Histórico (IPHAN/IBGE) via
 *    Barsanetti & Ferreira (2024) Zenodo dataset 12772630 (georeferenced,
 *    academic not-for-profit) — used as reference for Amazon delta extent;
 *    polygon is hand-simplified approximation, not redistributed raw data.
 *  - Mapungubwe / Great Zimbabwe: UNESCO World Heritage centres
 *    (Q1136251 Point(29.38,-22.21), Q209217 Point(30.93,-20.27)) + Huffman (2000)
 *    archaeological distribution maps; polygons are coarse approximations.
 *  - Aboriginal Australia (4 macro-regions): simplifications of AIATSIS
 *    Map of Indigenous Australia (© AIATSIS, used with conceptual reference)
 *    via Native Land Digital CC0 Australian territories aggregate
 *    (https://native-land.ca, researchdata.edu.au/2971927). Boundaries are
 *    generic "Aboriginal Nations" aggregates — not nation-level.
 *
 * Geometry remains deliberately coarse (placeholder, not surveyed). Replace
 * vertices as better open data lands (Cliopatria updates, OHM, dedicated GIS
 * releases). `polityType`/`governmentType` are baked into snapshot properties
 * so cards render without an ISO country code.
 */

import type { Feature } from 'geojson';

export const MEDIEVAL_PLACEHOLDER_SOURCE_ID = 'historical-earth/medieval-placeholder';

const PICK_ID_PREFIX = 'polity:';

export interface MedievalPlaceholder {
	name: string;
	polityType: string;
	governmentType?: string;
	fromYear: number;
	toYear: number;
	/** Single outer ring: [lon, lat] pairs, deliberately coarse. */
	ring: [number, number][];
	sourceDetail?: string;
}

export const MEDIEVAL_PLACEHOLDERS: readonly MedievalPlaceholder[] = [
	{
		name: 'Mississippian Culture',
		polityType: 'chiefdom',
		governmentType: 'monarchy',
		fromYear: 900,
		toYear: 1450,
		sourceDetail: 'Native Land Digital CC0 (Cherokee/Chickasaw/Choctaw/Muscogee territories) + Wikimedia Mississippian sites map (CC BY-SA)',
		ring: [
			[-93, 30],
			[-88, 34],
			[-83, 37],
			[-80, 34.5],
			[-83, 31],
			[-89, 29.5]
		]
	},
	{
		name: 'Plains Village Cultures',
		polityType: 'chiefdom',
		fromYear: 950,
		toYear: 1500,
		sourceDetail: 'Native Land Digital CC0 (Pawnee, Arikara, Wichita territories)',
		ring: [
			[-104, 38.5],
			[-101, 45],
			[-96, 48.5],
			[-94, 44],
			[-96, 38.5]
		]
	},
	{
		name: 'Pacific Northwest Chiefdoms',
		polityType: 'chiefdom',
		fromYear: 1000,
		toYear: 1600,
		sourceDetail: 'Native Land Digital CC0 (Coast Salish, Kwakwaka’wakw, Haida territories)',
		ring: [
			[-130, 47],
			[-128, 52],
			[-125, 57],
			[-122, 55],
			[-123.5, 49]
		]
	},
	{
		name: 'Thule Culture',
		polityType: 'tribal',
		fromYear: 1000,
		toYear: 1600,
		sourceDetail: 'Archaeological Thule expansion literature + Native Land Digital CC0 (Inupiat/Inuvialuit)',
		ring: [
			[-166, 64],
			[-150, 69.5],
			[-120, 68.5],
			[-95, 66],
			[-82, 66],
			[-80, 73],
			[-110, 75],
			[-155, 72],
			[-168, 68]
		]
	},
	{
		name: 'Chiefdom of Marién',
		polityType: 'chiefdom',
		governmentType: 'monarchy',
		fromYear: 1000,
		toYear: 1520,
		sourceDetail: 'Wikipedia Chiefdoms of Hispaniola CC BY-SA — cacique Guacanagaríx, capital El Guarico (Cap-Haïtien)',
		ring: [
			[-74.8, 20.3],
			[-71.6, 20.4],
			[-71.0, 19.8],
			[-72.0, 19.2],
			[-74.5, 19.3]
		]
	},
	{
		name: 'Chiefdom of Maguá',
		polityType: 'chiefdom',
		governmentType: 'monarchy',
		fromYear: 1000,
		toYear: 1520,
		sourceDetail: 'Wikipedia Chiefdoms of Hispaniola CC BY-SA — cacique Guarionex, Santo Cerro (La Vega)',
		ring: [
			[-71.2, 19.9],
			[-68.8, 19.8],
			[-69.2, 18.6],
			[-71.0, 18.9]
		]
	},
	{
		name: 'Chiefdom of Maguana',
		polityType: 'chiefdom',
		governmentType: 'monarchy',
		fromYear: 1000,
		toYear: 1520,
		sourceDetail: 'Wikipedia Chiefdoms of Hispaniola CC BY-SA — cacique Caonabo, Corral de los Indios (San Juan)',
		ring: [
			[-71.4, 19.4],
			[-69.8, 19.3],
			[-69.0, 18.9],
			[-70.2, 18.3],
			[-71.8, 18.7]
		]
	},
	{
		name: 'Chiefdom of Jaragua',
		polityType: 'chiefdom',
		governmentType: 'monarchy',
		fromYear: 1000,
		toYear: 1520,
		sourceDetail: 'Wikipedia Chiefdoms of Hispaniola CC BY-SA — cacique Bohechío, capital Guava (Léogâne), largest cacicazgo',
		ring: [
			[-74.6, 19.4],
			[-71.0, 19.8],
			[-70.8, 19.0],
			[-71.5, 18.0],
			[-73.8, 17.9],
			[-74.8, 18.6]
		]
	},
	{
		name: 'Chiefdom of Higüey',
		polityType: 'chiefdom',
		governmentType: 'monarchy',
		fromYear: 1000,
		toYear: 1520,
		sourceDetail: 'Wikipedia Chiefdoms of Hispaniola CC BY-SA — cacique Cayacoa/Cotubanama, capital Higüey',
		ring: [
			[-70.0, 19.2],
			[-68.4, 19.6],
			[-68.3, 18.4],
			[-69.6, 18.3]
		]
	},
	{
		name: 'Kalinago Chiefdoms',
		polityType: 'chiefdom',
		fromYear: 1000,
		toYear: 1600,
		sourceDetail: 'Wikipedia Chiefdoms of Hispaniola CC BY-SA — Kalinago (Island Caribs) in Lesser Antilles',
		ring: [
			[-63.5, 10.5],
			[-60.8, 13.5],
			[-61, 16],
			[-64, 18],
			[-66.5, 17.5],
			[-65.3, 13.5]
		]
	},
	{
		name: 'Marajoara Culture',
		polityType: 'chiefdom',
		fromYear: 800,
		toYear: 1400,
		sourceDetail: 'Nimuendajú (2017) via Zenodo 12772630 — Amazon delta / Marajó Island',
		ring: [
			[-55.5, -3.5],
			[-51.5, -1],
			[-48.5, -0.5],
			[-49.5, -3.5],
			[-52, -5.5]
		]
	},
	{
		name: 'Kingdom of Mapungubwe',
		polityType: 'kingdom',
		governmentType: 'monarchy',
		fromYear: 1075,
		toYear: 1220,
		sourceDetail: 'UNESCO Mapungubwe Cultural Landscape Q1136251 (29.39,-22.21) + Huffman archaeological maps',
		ring: [
			[26.5, -22],
			[29.5, -20.5],
			[32, -22],
			[31, -24.5],
			[28, -25]
		]
	},
	{
		name: 'Great Zimbabwe',
		polityType: 'kingdom',
		governmentType: 'monarchy',
		fromYear: 1220,
		toYear: 1450,
		sourceDetail: 'UNESCO Great Zimbabwe Q209217 (30.93,-20.27) + Huffman/archaeological distribution',
		ring: [
			[27.5, -19],
			[31, -16.5],
			[33.5, -18.5],
			[32.5, -22],
			[29, -23]
		]
	},
	{
		name: 'Northern Australia Aboriginal Nations',
		polityType: 'tribal',
		fromYear: 1000,
		toYear: 1600,
		sourceDetail: 'AIATSIS Map concept via Native Land Digital CC0 Australian aggregate',
		ring: [
			[129, -19.5],
			[132, -11.5],
			[137, -12],
			[142.5, -10.8],
			[146, -15],
			[145, -20],
			[136, -20]
		]
	},
	{
		name: 'Western Australia Aboriginal Nations',
		polityType: 'tribal',
		fromYear: 1000,
		toYear: 1600,
		sourceDetail: 'AIATSIS Map concept via Native Land Digital CC0 Australian aggregate',
		ring: [
			[113.5, -22],
			[116, -20],
			[126, -14],
			[129, -20],
			[129, -31],
			[124, -33.5],
			[115.5, -34],
			[113, -26]
		]
	},
	{
		name: 'Southeastern Australia Aboriginal Nations',
		polityType: 'tribal',
		fromYear: 1000,
		toYear: 1600,
		sourceDetail: 'AIATSIS Map concept via Native Land Digital CC0 Australian aggregate',
		ring: [
			[138, -26],
			[146, -19],
			[151, -23.5],
			[153, -28.5],
			[149.5, -37.5],
			[144, -38.5],
			[139.5, -35],
			[137.5, -32]
		]
	},
	{
		name: 'Tasmanian Aboriginal Nations',
		polityType: 'tribal',
		fromYear: 1000,
		toYear: 1600,
		sourceDetail: 'AIATSIS Map concept via Native Land Digital CC0 — Tasmanian nations',
		ring: [
			[144.7, -40.7],
			[148.2, -40.9],
			[148, -43.3],
			[145.3, -43.4]
		]
	}
];

function slugPolityId(name: string): string {
	return name
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/^-+|-+$/g, '');
}

function ringCentroid(ring: [number, number][]): [number, number] {
	let lonSum = 0;
	let latSum = 0;
	for (const [lon, lat] of ring) {
		lonSum += lon;
		latSum += lat;
	}
	return [lonSum / ring.length, latSum / ring.length];
}

/** Snapshot feature shape mirrors `annotateCliopatriaWorldFeature`. */
export function buildMedievalPlaceholderFeatures(year: number): Feature[] {
	const features: Feature[] = [];
	for (const placeholder of MEDIEVAL_PLACEHOLDERS) {
		if (year < placeholder.fromYear || year > placeholder.toYear) continue;

		const pickId = `${PICK_ID_PREFIX}ph:${slugPolityId(placeholder.name)}`;
		const [lon, lat] = ringCentroid(placeholder.ring);
		features.push({
			type: 'Feature',
			id: pickId,
			properties: {
				name: placeholder.name,
				polity: placeholder.name,
				countryCode: undefined,
				governmentType: placeholder.governmentType,
				polityType: placeholder.polityType,
				curated: false,
				placeholder: true,
				historicalEarthId: pickId,
				snapshotYear: year,
				labelCentroidLon: lon,
				labelCentroidLat: lat,
				simplified: true,
				simplifyToleranceDeg: 0.02,
				source: MEDIEVAL_PLACEHOLDER_SOURCE_ID,
				sourceDetail: placeholder.sourceDetail,
				flagId: undefined,
				validFrom: `${placeholder.fromYear}-01-01`,
				validTo: `${placeholder.toYear}-12-31`
			},
			geometry: {
				type: 'Polygon',
				coordinates: [[...placeholder.ring, placeholder.ring[0]]]
			}
		});
	}
	return features;
}
