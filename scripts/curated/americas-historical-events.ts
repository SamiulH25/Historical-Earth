import type { MapEntity } from '../../src/lib/types/data.js';

/**
 * Curated Americas events (1600–1969) with hand-placed coordinates.
 * Wikipedia/Wikidata import supplements this from 1600 onward.
 */
export const AMERICAS_HISTORICAL_EVENTS: MapEntity[] = [
	{
		id: 'event-jamestown-1607',
		type: 'event',
		name: 'Jamestown settlement',
		position: { lon: -76.7867, lat: 37.2208 },
		validFrom: '1607-05-14',
		validTo: '1607-12-31',
		card: {
			title: 'Jamestown founded (1607)',
			dateLabel: '14 May 1607',
			summary:
				'English settlers established Jamestown in Virginia — the first permanent English colony in North America. Hunger, disease, and Powhatan diplomacy shaped the fragile foothold that later anchored British expansion.'
		}
	},
	{
		id: 'event-plymouth-1620',
		type: 'event',
		name: 'Plymouth Colony',
		position: { lon: -70.6673, lat: 41.9584 },
		validFrom: '1620-11-11',
		validTo: '1621-03-31',
		card: {
			title: 'Mayflower lands at Plymouth',
			dateLabel: 'Nov 1620 – Mar 1621',
			summary:
				'Separatist Pilgrims aboard the Mayflower established Plymouth Colony in present-day Massachusetts, forging an early New England model of settlement and self-government.'
		}
	},
	{
		id: 'event-salem-1692',
		type: 'event',
		name: 'Salem witch trials',
		position: { lon: -70.895, lat: 42.5195 },
		validFrom: '1692-02-01',
		validTo: '1693-05-31',
		card: {
			title: 'Salem witch trials',
			dateLabel: '1692–1693',
			summary:
				'Massachusetts authorities prosecuted dozens for witchcraft in Salem and nearby towns. The crisis exposed colonial fears, judicial excess, and tensions between frontier and orthodox Puritan society.'
		}
	},
	{
		id: 'event-haitian-revolution-1791',
		type: 'event',
		name: 'Haitian Revolution',
		position: { lon: -72.335, lat: 18.5944 },
		validFrom: '1791-08-21',
		validTo: '1804-01-01',
		card: {
			title: 'Haitian Revolution',
			dateLabel: '1791–1804',
			summary:
				'Enslaved people in Saint-Domingue rose against French rule, defeating European armies and establishing Haiti — the first independent Black republic and a shock to Atlantic slavery.'
		}
	},
	{
		id: 'event-boston-massacre-1770',
		type: 'event',
		name: 'Boston Massacre',
		position: { lon: -71.0572, lat: 42.3588 },
		validFrom: '1770-03-05',
		validTo: '1770-12-31',
		card: {
			title: 'Boston Massacre',
			dateLabel: '5 Mar 1770',
			summary:
				'British soldiers fired on a Boston crowd, killing five colonists. Propaganda and trials deepened colonial anger toward Crown authority and military occupation.'
		}
	},
	{
		id: 'event-revolution-start-1775',
		type: 'event',
		name: 'American Revolutionary War begins',
		position: { lon: -71.227, lat: 42.4699 },
		validFrom: '1775-04-19',
		validTo: '1775-12-31',
		card: {
			title: 'American Revolution — opening clashes',
			dateLabel: '19 Apr 1775',
			summary:
				'Fighting erupted at Lexington and Concord after British troops marched to seize colonial arms. The thirteen colonies moved from protest toward open war against Britain.'
		}
	},
	{
		id: 'event-declaration-1776',
		type: 'event',
		name: 'United States Declaration of Independence',
		position: { lon: -75.15, lat: 39.9496 },
		validFrom: '1776-07-04',
		validTo: '1776-12-31',
		card: {
			title: 'Declaration of Independence',
			dateLabel: '4 Jul 1776',
			summary:
				'Delegates in Philadelphia adopted the Declaration, asserting American independence and universal rights language that reshaped republican politics worldwide.'
		}
	},
	{
		id: 'event-saratoga-1777',
		type: 'event',
		name: 'Battles of Saratoga',
		position: { lon: -73.5841, lat: 43.002 },
		validFrom: '1777-09-19',
		validTo: '1777-10-31',
		card: {
			title: 'Battles of Saratoga',
			dateLabel: 'Sep–Oct 1777',
			summary:
				'American forces defeated a British army in New York, convincing France to openly aid the revolution — a turning point in the war for independence.'
		}
	},
	{
		id: 'event-yorktown-1781',
		type: 'event',
		name: 'Siege of Yorktown',
		position: { lon: -76.5097, lat: 37.2388 },
		validFrom: '1781-09-28',
		validTo: '1781-10-31',
		card: {
			title: 'Siege of Yorktown',
			dateLabel: 'Sep–Oct 1781',
			summary:
				'Combined American and French forces trapped the British army at Yorktown, Virginia. The surrender effectively ended major combat in the Revolutionary War.'
		}
	},
	{
		id: 'event-constitution-1787',
		type: 'event',
		name: 'United States Constitution',
		position: { lon: -75.1652, lat: 39.9526 },
		validFrom: '1787-09-17',
		validTo: '1788-06-30',
		card: {
			title: 'U.S. Constitution drafted',
			dateLabel: '17 Sep 1787',
			summary:
				'The Constitutional Convention in Philadelphia produced a federal charter balancing states and national power — the framework still governing the United States.'
		}
	},
	{
		id: 'event-louisiana-purchase-1803',
		type: 'event',
		name: 'Louisiana Purchase',
		position: { lon: -90.0715, lat: 29.9511 },
		validFrom: '1803-04-30',
		validTo: '1803-12-31',
		card: {
			title: 'Louisiana Purchase',
			dateLabel: '30 Apr 1803',
			summary:
				'The United States acquired Louisiana from France, doubling national territory and opening the Mississippi Valley to American settlement and trade.'
		}
	},
	{
		id: 'event-war-1812',
		type: 'event',
		name: 'War of 1812',
		position: { lon: -79.3832, lat: 43.6532 },
		validFrom: '1812-06-18',
		validTo: '1815-02-18',
		card: {
			title: 'War of 1812',
			dateLabel: '1812–1815',
			summary:
				'The United States fought Britain over trade, impressment, and western expansion. The conflict included invasion of Canada, naval clashes, and the burning of Washington.'
		}
	},
	{
		id: 'event-mexican-independence-1810',
		type: 'event',
		name: 'Mexican War of Independence',
		position: { lon: -101.182, lat: 19.703 },
		validFrom: '1810-09-16',
		validTo: '1821-09-27',
		card: {
			title: 'Mexican War of Independence',
			dateLabel: '1810–1821',
			summary:
				'Insurgents led by Hidalgo and later leaders fought Spanish rule. Independence in 1821 created the Mexican Empire and ended three centuries of colonial government.'
		}
	},
	{
		id: 'event-texas-revolution-1836',
		type: 'event',
		name: 'Texas Revolution',
		position: { lon: -98.4936, lat: 29.4241 },
		validFrom: '1836-02-23',
		validTo: '1836-04-21',
		card: {
			title: 'Texas Revolution',
			dateLabel: 'Feb–Apr 1836',
			summary:
				'Texian rebels fought Mexico after centralization policies. The Alamo siege and San Jacinto victory led to an independent Texas republic.'
		}
	},
	{
		id: 'event-trail-of-tears-1838',
		type: 'event',
		name: 'Trail of Tears',
		position: { lon: -94.5786, lat: 35.7478 },
		validFrom: '1838-05-01',
		validTo: '1839-03-31',
		card: {
			title: 'Trail of Tears',
			dateLabel: '1838–1839',
			summary:
				'Forced removal of Cherokee and other nations from the Southeast killed thousands on marches to Indian Territory — a defining trauma of U.S. expansion.'
		}
	},
	{
		id: 'event-mexican-american-war-1846',
		type: 'event',
		name: 'Mexican–American War',
		position: { lon: -100.3161, lat: 25.6866 },
		validFrom: '1846-04-25',
		validTo: '1848-02-02',
		card: {
			title: 'Mexican–American War',
			dateLabel: '1846–1848',
			summary:
				'War over Texas and border disputes ended with U.S. victory. Mexico lost roughly half its territory, reshaping the modern map of North America.'
		}
	},
	{
		id: 'event-gold-rush-1849',
		type: 'event',
		name: 'California Gold Rush',
		position: { lon: -121.8863, lat: 37.7749 },
		validFrom: '1848-01-24',
		validTo: '1855-12-31',
		card: {
			title: 'California Gold Rush',
			dateLabel: '1848–1855',
			summary:
				'Discovery of gold at Sutter’s Mill drew hundreds of thousands west, accelerating California’s population boom and U.S. continental integration.'
		}
	},
	{
		id: 'event-civil-war-start-1861',
		type: 'event',
		name: 'American Civil War begins',
		position: { lon: -79.9311, lat: 32.7765 },
		validFrom: '1861-04-12',
		validTo: '1861-12-31',
		card: {
			title: 'American Civil War begins',
			dateLabel: '12 Apr 1861',
			summary:
				'Confederate forces fired on Fort Sumter in Charleston harbor. Four years of war followed over slavery, union, and the meaning of the republic.'
		}
	},
	{
		id: 'event-emancipation-1863',
		type: 'event',
		name: 'Emancipation Proclamation',
		position: { lon: -77.0365, lat: 38.8977 },
		validFrom: '1863-01-01',
		validTo: '1863-12-31',
		card: {
			title: 'Emancipation Proclamation',
			dateLabel: '1 Jan 1863',
			summary:
				'President Lincoln declared enslaved people in rebelling states free, transforming the Civil War into an explicit struggle against slavery.'
		}
	},
	{
		id: 'event-gettysburg-1863',
		type: 'event',
		name: 'Battle of Gettysburg',
		position: { lon: -77.2311, lat: 39.8309 },
		validFrom: '1863-07-01',
		validTo: '1863-07-31',
		card: {
			title: 'Battle of Gettysburg',
			dateLabel: '1–3 Jul 1863',
			summary:
				'Union forces repelled Lee’s invasion of Pennsylvania in the war’s largest battle. Combined with Vicksburg, it marked a decisive shift toward Union victory.'
		}
	},
	{
		id: 'event-civil-war-end-1865',
		type: 'event',
		name: 'American Civil War ends',
		position: { lon: -77.4558, lat: 37.5407 },
		validFrom: '1865-04-09',
		validTo: '1865-12-31',
		card: {
			title: 'Civil War ends at Appomattox',
			dateLabel: '9 Apr 1865',
			summary:
				'Confederate General Lee surrendered to Grant in Virginia. The Union victory preserved the nation and triggered Reconstruction — and new struggles over citizenship.'
		}
	},
	{
		id: 'event-canadian-confederation-1867',
		type: 'event',
		name: 'Canadian Confederation',
		position: { lon: -75.6972, lat: 45.4215 },
		validFrom: '1867-07-01',
		validTo: '1867-12-31',
		card: {
			title: 'Canadian Confederation',
			dateLabel: '1 Jul 1867',
			summary:
				'The Dominion of Canada united Ontario, Quebec, New Brunswick, and Nova Scotia under a federal constitution — the foundation of modern Canada.'
		}
	},
	{
		id: 'event-spanish-american-war-1898',
		type: 'event',
		name: 'Spanish–American War',
		position: { lon: -82.3666, lat: 23.1136 },
		validFrom: '1898-04-21',
		validTo: '1898-12-10',
		card: {
			title: 'Spanish–American War',
			dateLabel: '1898',
			summary:
				'The United States defeated Spain, gaining Puerto Rico, Guam, and influence over Cuba and the Philippines — a turning point in U.S. overseas expansion.'
		}
	},
	{
		id: 'event-mexican-revolution-1910',
		type: 'event',
		name: 'Mexican Revolution',
		position: { lon: -99.1332, lat: 19.4326 },
		validFrom: '1910-11-20',
		validTo: '1920-12-31',
		card: {
			title: 'Mexican Revolution',
			dateLabel: '1910–1920',
			summary:
				'Armed uprisings against the Porfirio Díaz regime evolved into a decade of civil war and reform, reshaping land, labor, and state power in Mexico.'
		}
	},
	{
		id: 'event-wwi-us-entry-1917',
		type: 'event',
		name: 'U.S. entry into World War I',
		position: { lon: -77.0365, lat: 38.8977 },
		validFrom: '1917-04-06',
		validTo: '1918-11-11',
		card: {
			title: 'U.S. enters World War I',
			dateLabel: '6 Apr 1917',
			summary:
				'Congress declared war on Germany after submarine warfare and geopolitical shifts. American mobilization tipped the balance in the Great War’s final year.'
		}
	},
	{
		id: 'event-stock-crash-1929',
		type: 'event',
		name: 'Wall Street Crash of 1929',
		position: { lon: -74.0104, lat: 40.7075 },
		validFrom: '1929-10-29',
		validTo: '1930-06-30',
		card: {
			title: 'Wall Street Crash of 1929',
			dateLabel: 'Oct 1929',
			summary:
				'Panic selling on Wall Street triggered a global depression. Unemployment and bank failures devastated North American economies through the 1930s.'
		}
	},
	{
		id: 'event-pearl-harbor-1941',
		type: 'event',
		name: 'Attack on Pearl Harbor',
		position: { lon: -157.95, lat: 21.3644 },
		validFrom: '1941-12-07',
		validTo: '1942-06-30',
		card: {
			title: 'Attack on Pearl Harbor',
			dateLabel: '7 Dec 1941',
			summary:
				'Japan’s carrier strike on Hawaii killed over 2,400 Americans and drew the United States fully into World War II across the Pacific and Europe.'
		}
	},
	{
		id: 'event-wwii-victory-1945',
		type: 'event',
		name: 'Victory in World War II',
		position: { lon: -77.0365, lat: 38.8977 },
		validFrom: '1945-05-08',
		validTo: '1945-09-30',
		card: {
			title: 'World War II victory',
			dateLabel: 'May–Sep 1945',
			summary:
				'Allied victory in Europe and the Pacific ended the deadliest war in history. The United States emerged as a superpower shaping the postwar order.'
		}
	},
	{
		id: 'event-cuban-revolution-1959',
		type: 'event',
		name: 'Cuban Revolution',
		position: { lon: -82.3666, lat: 23.1136 },
		validFrom: '1959-01-01',
		validTo: '1959-12-31',
		card: {
			title: 'Cuban Revolution',
			dateLabel: '1959',
			summary:
				'Fidel Castro’s forces toppled the Batista government. Communist Cuba became a Cold War flashpoint at the doorstep of the United States.'
		}
	},
	{
		id: 'event-cuban-missile-crisis-1962',
		type: 'event',
		name: 'Cuban Missile Crisis',
		position: { lon: -82.3666, lat: 23.1136 },
		validFrom: '1962-10-16',
		validTo: '1962-11-30',
		card: {
			title: 'Cuban Missile Crisis',
			dateLabel: 'Oct–Nov 1962',
			summary:
				'U.S. discovery of Soviet nuclear missiles in Cuba brought superpowers to the brink of war. Diplomacy averted catastrophe but locked in Cold War rivalry.'
		}
	},
	{
		id: 'event-civil-rights-act-1964',
		type: 'event',
		name: 'Civil Rights Act of 1964',
		position: { lon: -77.0365, lat: 38.8977 },
		validFrom: '1964-07-02',
		validTo: '1964-12-31',
		card: {
			title: 'Civil Rights Act of 1964',
			dateLabel: '2 Jul 1964',
			summary:
				'Federal law banned discrimination in public accommodations and employment — a landmark victory of the civil rights movement after years of protest and violence.'
		}
	},
	{
		id: 'event-vietnam-escalation-1965',
		type: 'event',
		name: 'U.S. escalation in Vietnam',
		position: { lon: -77.0365, lat: 38.8977 },
		validFrom: '1965-03-08',
		validTo: '1973-01-27',
		card: {
			title: 'U.S. escalation in Vietnam',
			dateLabel: '1965–1973',
			summary:
				'Large-scale U.S. ground intervention in Vietnam divided American society, strained alliances, and reshaped defense and foreign policy for a generation.'
		}
	}
];
