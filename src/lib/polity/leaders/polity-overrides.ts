import type { LeaderTerm } from '../leader-term.js';

/** Leaders keyed by Cliopatria / basemap polity name when ISO lookup is wrong or shared. */
export const POLITY_LEADER_TERMS: Record<string, LeaderTerm[]> = {
	England: [
		{ leaderName: 'Elizabeth I', leaderTitle: 'Queen', fromYear: 1558, toYear: 1603 },
		{ leaderName: 'James I', leaderTitle: 'King', fromYear: 1603, toYear: 1625 }
	],
	'Kingdom of England': [
		{ leaderName: 'Elizabeth I', leaderTitle: 'Queen', fromYear: 1558, toYear: 1603 },
		{ leaderName: 'James I', leaderTitle: 'King', fromYear: 1603, toYear: 1625 }
	],
	'England and Ireland': [
		{ leaderName: 'Elizabeth I', leaderTitle: 'Queen', fromYear: 1558, toYear: 1603 },
		{ leaderName: 'James I', leaderTitle: 'King', fromYear: 1603, toYear: 1625 },
		{ leaderName: 'Charles I', leaderTitle: 'King', fromYear: 1625, toYear: 1649 }
	],
	Scotland: [
		{ leaderName: 'James VI', leaderTitle: 'King', fromYear: 1567, toYear: 1625 },
		{ leaderName: 'Charles I', leaderTitle: 'King', fromYear: 1625, toYear: 1649 }
	],
	Sardinia: [
		{ leaderName: 'Charles Emmanuel I', leaderTitle: 'Duke of Savoy', fromYear: 1580, toYear: 1630 }
	],
	'Japan (Warring States)': [
		{ leaderName: 'Tokugawa Ieyasu', leaderTitle: 'Shogun', fromYear: 1603, toYear: 1605 },
		{ leaderName: 'Toyotomi Hideyoshi', leaderTitle: 'Kampaku', fromYear: 1585, toYear: 1598 }
	],
	Ayutthaya: [
		{ leaderName: 'Naresuan', leaderTitle: 'King', fromYear: 1590, toYear: 1605 },
		{ leaderName: 'Ekathotsarot', leaderTitle: 'King', fromYear: 1605, toYear: 1610 }
	],
	'Ayutthaya Kingdom': [
		{ leaderName: 'Naresuan', leaderTitle: 'King', fromYear: 1590, toYear: 1605 }
	],
	'French Consulate': [
		{ leaderName: 'Napoleon Bonaparte', leaderTitle: 'First Consul', fromYear: 1799, toYear: 1804 }
	]
};
