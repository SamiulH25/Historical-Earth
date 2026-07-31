import type { GranularityRule } from '$lib/types/data';

/** Timeline scrub step sizes — finer near wars, elections, and crises. */
export const DEFAULT_GRANULARITY_RULES: GranularityRule[] = [
	{
		regionId: 'north-america',
		from: '1600-01-01',
		to: '1774-12-31',
		stepDays: 365,
		reason: 'Colonial era — yearly stepping'
	},
	{
		regionId: 'north-america',
		from: '1775-01-01',
		to: '1789-12-31',
		stepDays: 90,
		reason: 'American Revolution and founding'
	},
	{
		regionId: 'north-america',
		from: '1790-01-01',
		to: '1859-12-31',
		stepDays: 365,
		reason: 'Early republic and antebellum United States'
	},
	{
		regionId: 'north-america',
		from: '1866-01-01',
		to: '1913-12-31',
		stepDays: 365,
		reason: 'Reconstruction through Gilded Age'
	},
	{
		regionId: 'north-america',
		from: '1914-01-01',
		to: '1918-12-31',
		stepDays: 30,
		reason: 'World War I'
	},
	{
		regionId: 'north-america',
		from: '1929-10-01',
		to: '1933-06-30',
		stepDays: 30,
		reason: 'Great Depression onset'
	},
	{
		regionId: 'north-america',
		from: '1941-12-01',
		to: '1945-09-30',
		stepDays: 30,
		reason: 'World War II — U.S. war years'
	},
	{
		regionId: 'north-america',
		from: '1950-01-01',
		to: '1970-12-31',
		stepDays: 180,
		reason: 'Cold War and civil rights era'
	},
	{
		regionId: 'north-america',
		from: '1970-01-01',
		to: '2026-12-31',
		stepDays: 365,
		reason: 'Default yearly stepping (1970–today)'
	},
	{
		regionId: 'north-america',
		from: '1775-04-01',
		to: '1781-12-31',
		stepDays: 30,
		reason: 'Revolutionary War combat years'
	},
	{
		regionId: 'north-america',
		from: '1812-06-01',
		to: '1815-03-31',
		stepDays: 30,
		reason: 'War of 1812'
	},
	{
		regionId: 'north-america',
		from: '1846-04-01',
		to: '1848-03-31',
		stepDays: 30,
		reason: 'Mexican–American War'
	},
	{
		regionId: 'north-america',
		from: '1861-04-12',
		to: '1865-04-09',
		stepDays: 30,
		reason: 'American Civil War (Fort Sumter to Appomattox)'
	},
	{
		regionId: 'north-america',
		from: '1898-04-01',
		to: '1898-12-31',
		stepDays: 30,
		reason: 'Spanish–American War'
	},
	{
		regionId: 'north-america',
		from: '1910-11-01',
		to: '1920-12-31',
		stepDays: 90,
		reason: 'Mexican Revolution'
	},
	{
		regionId: 'north-america',
		from: '1962-10-01',
		to: '1962-11-30',
		stepDays: 1,
		reason: 'Cuban Missile Crisis'
	},
	{
		regionId: 'north-america',
		from: '1965-03-01',
		to: '1973-03-31',
		stepDays: 90,
		reason: 'Vietnam War escalation window'
	},
	{
		regionId: 'north-america',
		from: '1972-06-01',
		to: '1974-12-31',
		stepDays: 30,
		reason: 'Watergate scandal'
	},
	{
		regionId: 'north-america',
		from: '1994-01-01',
		to: '1994-03-31',
		stepDays: 7,
		reason: 'NAFTA implementation window'
	},
	{
		regionId: 'north-america',
		from: '2000-10-01',
		to: '2001-03-31',
		stepDays: 7,
		reason: '2000 US election and presidential transition'
	},
	{
		regionId: 'north-america',
		from: '2001-09-01',
		to: '2001-10-31',
		stepDays: 1,
		reason: 'September 11 attacks and immediate aftermath'
	},
	{
		regionId: 'north-america',
		from: '2003-03-01',
		to: '2003-06-30',
		stepDays: 7,
		reason: 'Iraq War invasion window'
	},
	{
		regionId: 'north-america',
		from: '2005-08-20',
		to: '2005-09-15',
		stepDays: 1,
		reason: 'Hurricane Katrina Gulf Coast crisis'
	},
	{
		regionId: 'north-america',
		from: '2008-09-01',
		to: '2009-06-30',
		stepDays: 30,
		reason: 'Global financial crisis window'
	},
	{
		regionId: 'north-america',
		from: '2010-04-15',
		to: '2010-09-30',
		stepDays: 7,
		reason: 'Deepwater Horizon oil spill'
	},
	{
		regionId: 'north-america',
		from: '2016-10-01',
		to: '2017-02-28',
		stepDays: 30,
		reason: '2016 US election and inauguration'
	},
	{
		regionId: 'north-america',
		from: '2017-08-20',
		to: '2017-09-10',
		stepDays: 1,
		reason: 'Hurricane Harvey — Houston flood event'
	},
	{
		regionId: 'north-america',
		from: '2017-09-15',
		to: '2017-10-31',
		stepDays: 7,
		reason: 'Hurricane Maria — Puerto Rico landfall'
	},
	{
		regionId: 'north-america',
		from: '2020-03-01',
		to: '2021-06-30',
		stepDays: 7,
		reason: 'COVID-19 pandemic North America window'
	},
	{
		regionId: 'north-america',
		from: '2020-05-20',
		to: '2020-08-31',
		stepDays: 7,
		reason: 'George Floyd protests summer 2020'
	},
	{
		regionId: 'north-america',
		from: '2020-07-01',
		to: '2020-08-31',
		stepDays: 30,
		reason: 'USMCA entry into force period'
	},
	{
		regionId: 'north-america',
		from: '2021-01-01',
		to: '2021-02-28',
		stepDays: 1,
		reason: 'January 6 Capitol attack and aftermath'
	}
];
