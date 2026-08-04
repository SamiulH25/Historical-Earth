import type { LeaderTerm } from '../leader-term.js';

/** ISO 3166-1 alpha-2 → leadership terms (Russia & Caucasus). */
export const RUSSIA_CAUCASUS_LEADER_TERMS: Record<string, LeaderTerm[]> = {
	RU: [
		{ leaderName: 'Ivan IV', leaderTitle: 'Tsar', fromYear: 1547, toYear: 1584 },
		{ leaderName: 'Boris Godunov', leaderTitle: 'Tsar', fromYear: 1598, toYear: 1605 },
		{ leaderName: 'Vasily IV', leaderTitle: 'Tsar', fromYear: 1606, toYear: 1612 },
		{ leaderName: 'Michael I', leaderTitle: 'Tsar', fromYear: 1613, toYear: 1645 },
		{ leaderName: 'Alexis I', leaderTitle: 'Tsar', fromYear: 1645, toYear: 1676 },
		{ leaderName: 'Feodor III', leaderTitle: 'Tsar', fromYear: 1676, toYear: 1682 },
		{ leaderName: 'Peter I', leaderTitle: 'Emperor', fromYear: 1682, toYear: 1725 },
		{ leaderName: 'Catherine I', leaderTitle: 'Empress', fromYear: 1725, toYear: 1727 },
		{ leaderName: 'Peter II', leaderTitle: 'Emperor', fromYear: 1727, toYear: 1730 },
		{ leaderName: 'Anna', leaderTitle: 'Empress', fromYear: 1730, toYear: 1740 },
		{ leaderName: 'Elizabeth', leaderTitle: 'Empress', fromYear: 1741, toYear: 1762 },
		{ leaderName: 'Peter III', leaderTitle: 'Emperor', fromYear: 1762, toYear: 1762 },
		{ leaderName: 'Catherine II', leaderTitle: 'Empress', fromYear: 1762, toYear: 1796 },
		{ leaderName: 'Paul I', leaderTitle: 'Emperor', fromYear: 1796, toYear: 1801 },
		{ leaderName: 'Alexander I', leaderTitle: 'Emperor', fromYear: 1801, toYear: 1825 },
		{ leaderName: 'Nicholas I', leaderTitle: 'Emperor', fromYear: 1825, toYear: 1855 },
		{ leaderName: 'Alexander II', leaderTitle: 'Emperor', fromYear: 1855, toYear: 1881 },
		{ leaderName: 'Alexander III', leaderTitle: 'Emperor', fromYear: 1881, toYear: 1894 },
		{ leaderName: 'Nicholas II', leaderTitle: 'Emperor', fromYear: 1894, toYear: 1917 },
		{ leaderName: 'Vladimir Lenin', leaderTitle: 'Chairman of the Council of People\'s Commissars', fromYear: 1917, toYear: 1924 },
		{ leaderName: 'Joseph Stalin', leaderTitle: 'General Secretary', fromYear: 1924, toYear: 1953 },
		{ leaderName: 'Nikita Khrushchev', leaderTitle: 'First Secretary', fromYear: 1953, toYear: 1964 },
		{ leaderName: 'Leonid Brezhnev', leaderTitle: 'General Secretary', fromYear: 1964, toYear: 1982 },
		{ leaderName: 'Yuri Andropov', leaderTitle: 'General Secretary', fromYear: 1982, toYear: 1984 },
		{ leaderName: 'Konstantin Chernenko', leaderTitle: 'General Secretary', fromYear: 1984, toYear: 1985 },
		{ leaderName: 'Mikhail Gorbachev', leaderTitle: 'General Secretary', fromYear: 1985, toYear: 1991 },
		{ leaderName: 'Boris Yeltsin', leaderTitle: 'President', fromYear: 1991, toYear: 1999 },
		{ leaderName: 'Vladimir Putin', leaderTitle: 'President', fromYear: 2000, toYear: 2008 },
		{ leaderName: 'Dmitry Medvedev', leaderTitle: 'President', fromYear: 2008, toYear: 2012 },
		{ leaderName: 'Vladimir Putin', leaderTitle: 'President', fromYear: 2012 }
	],
	GE: [
		{ leaderName: 'Heraclius II', leaderTitle: 'King', fromYear: 1762, toYear: 1798 },
		{ leaderName: 'George XII', leaderTitle: 'King', fromYear: 1798, toYear: 1800 },
		{ leaderName: 'Zviad Gamsakhurdia', leaderTitle: 'President', fromYear: 1991, toYear: 1992 },
		{ leaderName: 'Eduard Shevardnadze', leaderTitle: 'President', fromYear: 1995, toYear: 2003 },
		{ leaderName: 'Mikheil Saakashvili', leaderTitle: 'President', fromYear: 2004, toYear: 2013 },
		{ leaderName: 'Giorgi Margvelashvili', leaderTitle: 'President', fromYear: 2013, toYear: 2018 },
		{ leaderName: 'Salome Zourabichvili', leaderTitle: 'President', fromYear: 2018 }
	],
	AM: [
		{ leaderName: 'Levon Ter-Petrosyan', leaderTitle: 'President', fromYear: 1991, toYear: 1998 },
		{ leaderName: 'Robert Kocharyan', leaderTitle: 'President', fromYear: 1998, toYear: 2008 },
		{ leaderName: 'Serzh Sargsyan', leaderTitle: 'President', fromYear: 2008, toYear: 2018 },
		{ leaderName: 'Nikol Pashinyan', leaderTitle: 'Prime Minister', fromYear: 2018 }
	],
	AZ: [
		{ leaderName: 'Abulfaz Elchibey', leaderTitle: 'President', fromYear: 1992, toYear: 1993 },
		{ leaderName: 'Heydar Aliyev', leaderTitle: 'President', fromYear: 1993, toYear: 2003 },
		{ leaderName: 'Ilham Aliyev', leaderTitle: 'President', fromYear: 2003 }
	]
};
