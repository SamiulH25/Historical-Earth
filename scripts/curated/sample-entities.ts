import type { MapEntity } from '../../src/lib/types/data.js';
import { GRANULARITY_RULES } from './granularity-rules.js';

export { GRANULARITY_RULES };

/** Curated North America bundle — used as base and Wikidata fallback. */
export const CURATED_ENTITIES: MapEntity[] = [
	{
		id: 'city-new-york',
		type: 'city',
		name: 'New York City',
		position: { lon: -74.006, lat: 40.7128 },
		wikidataId: 'Q60',
		card: {
			title: 'New York City',
			dateLabel: '2000–2024',
			summary:
				'The largest city in the United States anchors finance, media, and immigration flows across the 21st century. Post-9/11 security reshaped Lower Manhattan while Hudson Yards and the High Line symbolized waterfront reinvention. Wikidata: Q60.',
			wikidataUrl: 'https://www.wikidata.org/wiki/Q60',
			relatedEntityIds: ['event-9-11', 'route-nafta-corridor']
		}
	},
	{
		id: 'city-los-angeles',
		type: 'city',
		name: 'Los Angeles',
		position: { lon: -118.2437, lat: 34.0522 },
		wikidataId: 'Q65',
		card: {
			title: 'Los Angeles',
			dateLabel: '2000–2024',
			summary:
				'LA grew as a Pacific Rim hub for entertainment, logistics, and Latino cultural influence. Metro expansion and drought-conscious planning framed debates over sprawl versus density through the 2010s. Wikidata: Q65.',
			wikidataUrl: 'https://www.wikidata.org/wiki/Q65'
		}
	},
	{
		id: 'city-chicago',
		type: 'city',
		name: 'Chicago',
		position: { lon: -87.6298, lat: 41.8781 },
		wikidataId: 'Q1297',
		card: {
			title: 'Chicago',
			dateLabel: '2000–2024',
			summary:
				'Chicago remained the Midwestern rail and commodities gateway, with the lakefront defining its identity. Millennium Park (2004) and riverwalk revival highlighted public-space investment amid fiscal stress. Wikidata: Q1297.',
			wikidataUrl: 'https://www.wikidata.org/wiki/Q1297',
			relatedEntityIds: ['route-nafta-corridor']
		}
	},
	{
		id: 'city-houston',
		type: 'city',
		name: 'Houston',
		position: { lon: -95.3698, lat: 29.7604 },
		wikidataId: 'Q16555',
		card: {
			title: 'Houston',
			dateLabel: '2000–2024',
			summary:
				'Houston embodied Sun Belt growth: energy, petrochemicals, and one of America’s most diverse metro populations. Hurricane Harvey (2017) stress-tested flood infrastructure and regional resilience planning. Wikidata: Q16555.',
			wikidataUrl: 'https://www.wikidata.org/wiki/Q16555',
			relatedEntityIds: ['event-hurricane-harvey']
		}
	},
	{
		id: 'city-miami',
		type: 'city',
		name: 'Miami',
		position: { lon: -80.1918, lat: 25.7617 },
		wikidataId: 'Q8652',
		card: {
			title: 'Miami',
			dateLabel: '2000–2024',
			summary:
				'Miami became a capital of Latin American finance and culture, with sea-level rise driving some of the earliest US climate-adaptation conversations. Art Basel Miami Beach amplified its global art profile. Wikidata: Q8652.',
			wikidataUrl: 'https://www.wikidata.org/wiki/Q8652'
		}
	},
	{
		id: 'city-seattle',
		type: 'city',
		name: 'Seattle',
		position: { lon: -122.3321, lat: 47.6062 },
		wikidataId: 'Q5083',
		card: {
			title: 'Seattle',
			dateLabel: '2000–2024',
			summary:
				'Home to Amazon and Microsoft’s regional footprint, Seattle rode tech booms that reshaped South Lake Union and housing politics. The city also became a focal point for Pacific trade and aerospace supply chains. Wikidata: Q5083.',
			wikidataUrl: 'https://www.wikidata.org/wiki/Q5083'
		}
	},
	{
		id: 'city-denver',
		type: 'city',
		name: 'Denver',
		position: { lon: -104.9903, lat: 39.7392 },
		wikidataId: 'Q16554',
		card: {
			title: 'Denver',
			dateLabel: '2000–2024',
			summary:
				'Denver’s Front Range corridor grew rapidly as a logistics, cannabis-regulation, and outdoor-lifestyle hub. Light-rail expansion linked the airport to downtown amid debates over mountain-water resources. Wikidata: Q16554.',
			wikidataUrl: 'https://www.wikidata.org/wiki/Q16554'
		}
	},
	{
		id: 'city-toronto',
		type: 'city',
		name: 'Toronto',
		position: { lon: -79.3832, lat: 43.6532 },
		wikidataId: 'Q172',
		card: {
			title: 'Toronto',
			dateLabel: '2000–2024',
			summary:
				'Canada’s largest city absorbed record immigration, transforming suburbs and skyline alike. CN Tower–era tourism gave way to fintech, film, and a contested housing market that defined national politics. Wikidata: Q172.',
			wikidataUrl: 'https://www.wikidata.org/wiki/Q172'
		}
	},
	{
		id: 'city-montreal',
		type: 'city',
		name: 'Montreal',
		position: { lon: -73.5673, lat: 45.5017 },
		wikidataId: 'Q340',
		card: {
			title: 'Montreal',
			dateLabel: '2000–2024',
			summary:
				'Montreal balanced Francophone identity with global gaming and AI research clusters. Revitalization around the Old Port and Quartier des Spectacles anchored cultural tourism after the 2000s. Wikidata: Q340.',
			wikidataUrl: 'https://www.wikidata.org/wiki/Q340'
		}
	},
	{
		id: 'city-vancouver',
		type: 'city',
		name: 'Vancouver',
		position: { lon: -123.1207, lat: 49.2827 },
		wikidataId: 'Q24639',
		card: {
			title: 'Vancouver',
			dateLabel: '2000–2024',
			summary:
				'Vancouver’s Pacific gateway status grew with Asian trade while the 2010 Winter Olympics showcased mountain-ocean urbanism. Affordability and foreign-capital flows dominated civic debate. Wikidata: Q24639.',
			wikidataUrl: 'https://www.wikidata.org/wiki/Q24639'
		}
	},
	{
		id: 'city-calgary',
		type: 'city',
		name: 'Calgary',
		position: { lon: -114.0719, lat: 51.0447 },
		wikidataId: 'Q36312',
		card: {
			title: 'Calgary',
			dateLabel: '2000–2024',
			summary:
				'Calgary rode oil-price cycles that swung from boom to bust and back, shaping Alberta’s politics and downtown tower construction. The Stampede city diversified toward tech and logistics after 2015. Wikidata: Q36312.',
			wikidataUrl: 'https://www.wikidata.org/wiki/Q36312'
		}
	},
	{
		id: 'city-mexico-city',
		type: 'city',
		name: 'Mexico City',
		position: { lon: -99.1332, lat: 19.4326 },
		wikidataId: 'Q1489',
		card: {
			title: 'Mexico City',
			dateLabel: '2000–2024',
			summary:
				'One of the world’s largest metros, Mexico City deepened North American supply-chain ties while battling air quality and subsidence. Metro expansions and earthquake retrofitting marked the 2010s infrastructure agenda. Wikidata: Q1489.',
			wikidataUrl: 'https://www.wikidata.org/wiki/Q1489',
			relatedEntityIds: ['route-nafta-corridor']
		}
	},
	{
		id: 'city-guadalajara',
		type: 'city',
		name: 'Guadalajara',
		position: { lon: -103.3496, lat: 20.6597 },
		wikidataId: 'Q9022',
		card: {
			title: 'Guadalajara',
			dateLabel: '2000–2024',
			summary:
				'Guadalajara emerged as Mexico’s “Silicon Valley,” attracting electronics manufacturing and software campuses. Cultural exports—from mariachi to design weeks—paired with Jalisco’s automotive plants. Wikidata: Q9022.',
			wikidataUrl: 'https://www.wikidata.org/wiki/Q9022'
		}
	},
	{
		id: 'city-monterrey',
		type: 'city',
		name: 'Monterrey',
		position: { lon: -100.3161, lat: 25.6866 },
		wikidataId: 'Q81033',
		card: {
			title: 'Monterrey',
			dateLabel: '2000–2024',
			summary:
				'Monterrey anchored northern Mexico’s industrial corridor, with steel, brewing, and nearshoring drawing US investment after NAFTA. Cartel violence spikes in the early 2010s briefly overshadowed economic gains. Wikidata: Q81033.',
			wikidataUrl: 'https://www.wikidata.org/wiki/Q81033',
			relatedEntityIds: ['route-nafta-corridor', 'conflict-cartel-violence-north']
		}
	},
	{
		id: 'city-tijuana',
		type: 'city',
		name: 'Tijuana',
		position: { lon: -117.0382, lat: 32.5149 },
		wikidataId: 'Q124739',
		card: {
			title: 'Tijuana',
			dateLabel: '2000–2024',
			summary:
				'Tijuana’s border economy thrived on maquiladora manufacturing and cross-border commuting. Craft-beer and culinary scenes rebranded the city beyond factory stereotypes in the 2010s. Wikidata: Q124739.',
			wikidataUrl: 'https://www.wikidata.org/wiki/Q124739',
			relatedEntityIds: ['route-nafta-corridor']
		}
	},
	{
		id: 'city-washington',
		type: 'city',
		name: 'Washington, D.C.',
		position: { lon: -77.0369, lat: 38.9072 },
		wikidataId: 'Q61',
		card: {
			title: 'Washington, D.C.',
			dateLabel: '2000–2024',
			summary:
				'The U.S. capital hosts the federal government, monuments, and museums along the National Mall. Policy decisions made here shape North American trade, security, and diplomacy through the 21st century. Wikidata: Q61.',
			wikidataUrl: 'https://www.wikidata.org/wiki/Q61'
		}
	},
	{
		id: 'event-9-11',
		type: 'event',
		name: 'September 11 attacks',
		position: { lon: -74.0134, lat: 40.7115 },
		validFrom: '2001-09-11',
		validTo: '2001-12-31',
		wikidataId: 'Q10806',
		card: {
			title: 'September 11, 2001',
			dateLabel: '11 Sep 2001 – 31 Dec 2001 (attacks and aftermath)',
			summary:
				'Coordinated hijackings destroyed the World Trade Center towers and damaged the Pentagon, killing nearly 3,000 people. The attacks reshaped US security policy, air travel, and Lower Manhattan for decades. Wikidata: Q10806.',
			wikidataUrl: 'https://www.wikidata.org/wiki/Q10806',
			relatedEntityIds: ['city-new-york', 'conflict-war-on-terror']
		}
	},
	{
		id: 'event-watergate',
		type: 'event',
		name: 'Watergate scandal',
		position: { lon: -77.0365, lat: 38.8977 },
		validFrom: '1972-06-17',
		validTo: '1974-12-31',
		wikidataId: 'Q42761',
		card: {
			title: 'Watergate scandal',
			dateLabel: '17 Jun 1972 – 31 Dec 1974 (break-in through Nixon resignation)',
			summary:
				'A break-in at the Democratic National Committee headquarters in the Watergate complex triggered investigations that exposed White House abuses of power. President Nixon resigned on 9 August 1974 after the Supreme Court ordered release of taped evidence. Wikidata: Q42761.',
			wikidataUrl: 'https://www.wikidata.org/wiki/Q42761'
		}
	},
	{
		id: 'event-hurricane-katrina',
		type: 'event',
		name: 'Hurricane Katrina',
		position: { lon: -90.0715, lat: 29.9511 },
		validFrom: '2005-08-29',
		validTo: '2005-10-31',
		wikidataId: 'Q16422',
		card: {
			title: 'Hurricane Katrina (2005)',
			dateLabel: '29 Aug – 31 Oct 2005 (landfall and Gulf Coast recovery)',
			summary:
				'Category 5 Katrina devastated the Gulf Coast; levee failures flooded New Orleans and exposed gaps in federal disaster response. More than 1,800 deaths and mass displacement reshaped Gulf urban policy and FEMA reform debates. Wikidata: Q16422.',
			wikidataUrl: 'https://www.wikidata.org/wiki/Q16422',
			relatedEntityIds: ['city-houston']
		}
	},
	{
		id: 'conflict-iraq-war-invasion',
		type: 'conflict',
		name: 'Iraq War invasion',
		position: { lon: -77.0091, lat: 38.8899 },
		validFrom: '2003-03-20',
		validTo: '2003-06-30',
		wikidataId: 'Q182865',
		card: {
			title: 'Iraq War — invasion (2003)',
			dateLabel: '20 Mar – 30 Jun 2003 (invasion and Baghdad fall)',
			summary:
				'The United States and coalition partners invaded Iraq on 20 March 2003, citing weapons-of-mass-destruction concerns and regime change. Baghdad fell within weeks; the conflict became a prolonged occupation that dominated US foreign policy for years. Wikidata: Q182865.',
			wikidataUrl: 'https://www.wikidata.org/wiki/Q182865',
			relatedEntityIds: ['conflict-war-on-terror']
		}
	},
	{
		id: 'event-covid-pandemic-onset',
		type: 'event',
		name: 'COVID-19 pandemic onset (US)',
		position: { lon: -122.3321, lat: 47.6062 },
		validFrom: '2020-01-20',
		validTo: '2020-06-30',
		wikidataId: 'Q81068910',
		card: {
			title: 'COVID-19 pandemic — US onset',
			dateLabel: '20 Jan – 30 Jun 2020 (first US cases through spring wave)',
			summary:
				'The first confirmed US COVID-19 case was identified in Washington state in January 2020. Lockdowns, remote work, and supply-chain shocks followed as cases spread nationwide through spring 2020. Wikidata: Q81068910.',
			wikidataUrl: 'https://www.wikidata.org/wiki/Q81068910',
			relatedEntityIds: ['city-seattle', 'city-new-york']
		}
	},
	{
		id: 'event-2008-financial-crisis',
		type: 'event',
		name: '2008 financial crisis',
		position: { lon: -74.0104, lat: 40.7075 },
		validFrom: '2008-09-15',
		validTo: '2009-06-30',
		wikidataId: 'Q192400',
		card: {
			title: 'Global financial crisis (2008)',
			dateLabel: '15 Sep 2008 – 30 Jun 2009 (Lehman collapse through recovery start)',
			summary:
				'Lehman Brothers filed for bankruptcy on 15 September 2008, triggering a global credit freeze. Bank bailouts, foreclosures, and unemployment spikes reshaped US politics and regulation for a decade. Wikidata: Q192400.',
			wikidataUrl: 'https://www.wikidata.org/wiki/Q192400',
			relatedEntityIds: ['city-new-york']
		}
	},
	{
		id: 'event-usmca-entry',
		type: 'event',
		name: 'USMCA entry into force',
		position: { lon: -77.0365, lat: 38.8977 },
		validFrom: '2020-07-01',
		validTo: '2020-12-31',
		wikidataId: 'Q61754050',
		card: {
			title: 'USMCA enters force',
			dateLabel: '1 Jul – 31 Dec 2020 (USMCA implementation period)',
			summary:
				'The United States–Mexico–Canada Agreement replaced NAFTA on 1 July 2020, updating rules of origin, labor standards, and digital trade. Continental supply chains adjusted amid pandemic disruptions. Wikidata: Q61754050.',
			wikidataUrl: 'https://www.wikidata.org/wiki/Q61754050',
			relatedEntityIds: ['route-nafta-corridor']
		}
	},
	{
		id: 'event-nafta-implementation',
		type: 'event',
		name: 'NAFTA implementation',
		position: { lon: -98.4936, lat: 29.4241 },
		validFrom: '1994-01-01',
		validTo: '1994-03-31',
		wikidataId: 'Q199578',
		card: {
			title: 'NAFTA enters force',
			dateLabel: '1 Jan – 31 Mar 1994 (NAFTA implementation window)',
			summary:
				'The North American Free Trade Agreement took effect on 1 January 1994, eliminating most tariffs among the US, Canada, and Mexico. San Antonio—where leaders had signed the accord—became a symbol of border integration. Wikidata: Q199578.',
			wikidataUrl: 'https://www.wikidata.org/wiki/Q199578',
			relatedEntityIds: ['route-nafta-corridor', 'city-mexico-city', 'city-toronto']
		}
	},
	{
		id: 'event-2000-election',
		type: 'event',
		name: '2000 US presidential election',
		position: { lon: -80.1918, lat: 25.7617 },
		validFrom: '2000-11-07',
		validTo: '2000-12-31',
		wikidataId: 'Q327959',
		card: {
			title: '2000 US presidential election',
			dateLabel: '7 Nov – 31 Dec 2000 (election through Bush v. Gore)',
			summary:
				'A razor-thin Florida margin triggered recounts and the Bush v. Gore Supreme Court decision, awarding George W. Bush the presidency. The dispute highlighted electoral-system vulnerabilities and polarized American politics. Wikidata: Q327959.',
			wikidataUrl: 'https://www.wikidata.org/wiki/Q327959',
			relatedEntityIds: ['city-miami']
		}
	},
	{
		id: 'event-hurricane-sandy',
		type: 'event',
		name: 'Hurricane Sandy',
		position: { lon: -74.006, lat: 40.7128 },
		validFrom: '2012-10-29',
		validTo: '2012-11-30',
		wikidataId: 'Q152804',
		card: {
			title: 'Hurricane Sandy (2012)',
			dateLabel: '29 Oct – 30 Nov 2012 (landfall and Northeast recovery)',
			summary:
				'Sandy made landfall near Atlantic City and flooded subway tunnels, coastal neighborhoods, and parts of Lower Manhattan. The storm became a benchmark for Northeast climate-adaptation and grid-resilience planning. Wikidata: Q152804.',
			wikidataUrl: 'https://www.wikidata.org/wiki/Q152804',
			relatedEntityIds: ['city-new-york']
		}
	},
	{
		id: 'event-occupy-wall-street',
		type: 'event',
		name: 'Occupy Wall Street',
		position: { lon: -74.0134, lat: 40.7075 },
		validFrom: '2011-09-17',
		validTo: '2012-01-31',
		wikidataId: 'Q1055718',
		card: {
			title: 'Occupy Wall Street',
			dateLabel: '17 Sep 2011 – 31 Jan 2012 (Zuccotti Park occupation)',
			summary:
				'Protesters occupied Zuccotti Park near Wall Street, framing inequality and bank bailouts as core political issues after the financial crisis. The movement spread to cities across North America and influenced later protest organizing. Wikidata: Q1055718.',
			wikidataUrl: 'https://www.wikidata.org/wiki/Q1055718',
			relatedEntityIds: ['city-new-york', 'event-2008-financial-crisis']
		}
	},
	{
		id: 'event-2016-election',
		type: 'event',
		name: '2016 US presidential election',
		position: { lon: -77.0365, lat: 38.8977 },
		validFrom: '2016-11-08',
		validTo: '2017-01-20',
		wikidataId: 'Q22923830',
		card: {
			title: '2016 US presidential election',
			dateLabel: '8 Nov 2016 – 20 Jan 2017 (election through inauguration)',
			summary:
				'Donald Trump won the Electoral College despite losing the popular vote, defeating Hillary Clinton in a campaign marked by social-media influence and foreign-interference investigations. The result intensified partisan divides visible across North American cities. Wikidata: Q22923830.',
			wikidataUrl: 'https://www.wikidata.org/wiki/Q22923830'
		}
	},
	{
		id: 'event-jan-6-capitol-riot',
		type: 'event',
		name: 'January 6 Capitol attack',
		position: { lon: -77.0091, lat: 38.8899 },
		validFrom: '2021-01-06',
		validTo: '2021-02-28',
		wikidataId: 'Q104836192',
		card: {
			title: 'January 6 Capitol attack',
			dateLabel: '6 Jan – 28 Feb 2021 (attack and immediate aftermath)',
			summary:
				'A mob stormed the US Capitol during certification of the 2020 election results, disrupting the peaceful transfer of power. Five people died and hundreds were charged, prompting security upgrades and ongoing legal and political reckoning. Wikidata: Q104836192.',
			wikidataUrl: 'https://www.wikidata.org/wiki/Q104836192'
		}
	},
	{
		id: 'event-george-floyd-protests',
		type: 'event',
		name: 'George Floyd protests',
		position: { lon: -93.265, lat: 44.9778 },
		validFrom: '2020-05-25',
		validTo: '2020-08-31',
		wikidataId: 'Q96471859',
		card: {
			title: 'George Floyd protests',
			dateLabel: '25 May – 31 Aug 2020 (Minneapolis killing through summer protests)',
			summary:
				'George Floyd was killed by Minneapolis police on 25 May 2020, sparking the largest US protest wave in decades. Demonstrations over policing and racial justice spread across North America through the summer. Wikidata: Q96471859.',
			wikidataUrl: 'https://www.wikidata.org/wiki/Q96471859'
		}
	},
	{
		id: 'event-deepwater-horizon',
		type: 'event',
		name: 'Deepwater Horizon oil spill',
		position: { lon: -91.0, lat: 28.8 },
		validFrom: '2010-04-20',
		validTo: '2010-09-19',
		wikidataId: 'Q4735638',
		card: {
			title: 'Deepwater Horizon oil spill',
			dateLabel: '20 Apr – 19 Sep 2010 (rig explosion through well seal)',
			summary:
				'The Deepwater Horizon rig exploded in the Gulf of Mexico on 20 April 2010, releasing roughly 4.9 million barrels of oil. Coastal Louisiana, Mississippi, and Florida fisheries and tourism suffered lasting environmental and economic damage. Wikidata: Q4735638.',
			wikidataUrl: 'https://www.wikidata.org/wiki/Q4735638',
			relatedEntityIds: ['city-houston']
		}
	},
	{
		id: 'event-hurricane-maria',
		type: 'event',
		name: 'Hurricane Maria',
		position: { lon: -66.1057, lat: 18.4655 },
		validFrom: '2017-09-20',
		validTo: '2017-12-31',
		wikidataId: 'Q3641844',
		card: {
			title: 'Hurricane Maria (2017)',
			dateLabel: '20 Sep – 31 Dec 2017 (Puerto Rico landfall and recovery)',
			summary:
				'Category 4 Maria devastated Puerto Rico on 20 September 2017, knocking out power across the island for months. The disaster exposed infrastructure fragility and fueled debates over federal disaster aid and island status. Wikidata: Q3641844.',
			wikidataUrl: 'https://www.wikidata.org/wiki/Q3641844'
		}
	},
	{
		id: 'event-hurricane-harvey',
		type: 'event',
		name: 'Hurricane Harvey',
		position: { lon: -96.8, lat: 28.5 },
		validFrom: '2017-08-25',
		validTo: '2017-09-02',
		wikidataId: 'Q3723555',
		card: {
			title: 'Hurricane Harvey (2017)',
			dateLabel: '25 Aug – 2 Sep 2017 (Texas Gulf Coast landfall)',
			summary:
				'Category 4 Harvey stalled over the Texas Gulf Coast, dropping record rainfall and flooding Houston. The storm became a benchmark for Gulf Coast flood-risk planning and federal disaster response debates. Wikidata: Q3723555.',
			wikidataUrl: 'https://www.wikidata.org/wiki/Q3723555',
			relatedEntityIds: ['city-houston']
		}
	},
	{
		id: 'conflict-war-on-terror',
		type: 'conflict',
		name: 'War on Terror (US era)',
		position: { lon: -77.0365, lat: 38.8977 },
		validFrom: '2001-09-11',
		validTo: '2021-08-30',
		wikidataId: 'Q18535',
		card: {
			title: 'War on Terror — US policy era',
			dateLabel: '2001–2021',
			summary:
				'Following 9/11, the United States launched overseas military campaigns and expanded domestic surveillance. The era influenced immigration policy, airport security, and federal spending priorities visible across North American cities. Wikidata: Q18535.',
			wikidataUrl: 'https://www.wikidata.org/wiki/Q18535',
			relatedEntityIds: ['event-9-11']
		}
	},
	{
		id: 'conflict-cartel-violence-north',
		type: 'conflict',
		name: 'Cartel violence — northern Mexico',
		position: { lon: -100.5, lat: 25.5 },
		validFrom: '2006-12-11',
		geometry: {
			type: 'Polygon',
			coordinates: [
				[
					[-109.0, 26.8],
					[-107.2, 24.8],
					[-104.5, 23.2],
					[-100.8, 22.0],
					[-98.2, 23.8],
					[-97.4, 26.2],
					[-99.2, 27.8],
					[-100.8, 29.6],
					[-103.5, 30.8],
					[-106.8, 31.2],
					[-108.8, 29.2],
					[-109.0, 26.8]
				]
			]
		},
		wikidataId: 'Q475085',
		card: {
			title: 'Drug-cartel conflict — northern Mexico',
			dateLabel: '2006–present (curated window)',
			summary:
				'Mexican federal operations against cartels escalated violence in border states, affecting trade corridors and cross-border communities. Monterrey and Tijuana experienced spikes that shaped security and investment narratives. Wikidata: Q475085 (Mexican Drug War).',
			wikidataUrl: 'https://www.wikidata.org/wiki/Q475085',
			relatedEntityIds: ['city-monterrey', 'city-tijuana']
		}
	},
	{
		id: 'route-nafta-corridor',
		type: 'route',
		name: 'NAFTA / USMCA trade corridor',
		position: { lon: -97.0, lat: 32.0 },
		validFrom: '1994-01-01',
		geometry: {
			type: 'LineString',
			coordinates: [
				[-99.13, 19.43],
				[-100.32, 25.69],
				[-106.49, 31.76],
				[-97.74, 30.27],
				[-95.37, 29.76],
				[-87.63, 41.88],
				[-79.38, 43.65],
				[-92.5, 50.5],
				[-110.0, 53.5],
				[-123.12, 49.28]
			]
		},
		wikidataId: 'Q199578',
		card: {
			title: 'NAFTA → USMCA trade corridor',
			dateLabel: '1994–2024',
			summary:
				'North American free-trade integration linked Mexico City, Monterrey, Texas logistics hubs, Chicago rail yards, and Canadian ports. USMCA (2020) updated rules of origin and labor clauses while preserving the continental supply chain spine. Wikidata: Q199578 (NAFTA).',
			wikidataUrl: 'https://www.wikidata.org/wiki/Q199578',
			relatedEntityIds: [
				'city-mexico-city',
				'city-monterrey',
				'city-houston',
				'city-chicago',
				'city-toronto',
				'city-tijuana'
			]
		}
	}
];

