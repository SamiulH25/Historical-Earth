import type { LeaderTerm } from '../leader-term.js';

/** ISO 3166-1 alpha-2 → leadership terms (East Africa & Horn). */
export const EAST_AFRICA_HORN_LEADER_TERMS: Record<string, LeaderTerm[]> = {
	ET: [
		{ leaderName: 'Fasilides', leaderTitle: 'Emperor', fromYear: 1632, toYear: 1667 },
		{ leaderName: 'Iyasu I', leaderTitle: 'Emperor', fromYear: 1682, toYear: 1706 },
		{ leaderName: 'Tewodros II', leaderTitle: 'Emperor', fromYear: 1855, toYear: 1868 },
		{ leaderName: 'Yohannes IV', leaderTitle: 'Emperor', fromYear: 1872, toYear: 1889 },
		{ leaderName: 'Menelik II', leaderTitle: 'Emperor', fromYear: 1889, toYear: 1913 },
		{ leaderName: 'Iyasu V', leaderTitle: 'Emperor', fromYear: 1913, toYear: 1916 },
		{ leaderName: 'Haile Selassie', leaderTitle: 'Emperor', fromYear: 1916, toYear: 1974 },
		{ leaderName: 'Aman Mikael Andom', leaderTitle: 'Chairman', fromYear: 1974, toYear: 1974 },
		{ leaderName: 'Mengistu Haile Mariam', leaderTitle: 'Chairman', fromYear: 1977, toYear: 1987 },
		{ leaderName: 'Mengistu Haile Mariam', leaderTitle: 'President', fromYear: 1987, toYear: 1991 },
		{ leaderName: 'Meles Zenawi', leaderTitle: 'Prime Minister', fromYear: 1995, toYear: 2012 },
		{ leaderName: 'Hailemariam Desalegn', leaderTitle: 'Prime Minister', fromYear: 2012, toYear: 2018 },
		{ leaderName: 'Abiy Ahmed', leaderTitle: 'Prime Minister', fromYear: 2018 }
	],
	ER: [
		{ leaderName: 'Isaias Afwerki', leaderTitle: 'President', fromYear: 1993 }
	],
	DJ: [
		{ leaderName: 'Hassan Gouled Aptidon', leaderTitle: 'President', fromYear: 1977, toYear: 1999 },
		{ leaderName: 'Ismaïl Omar Guelleh', leaderTitle: 'President', fromYear: 1999 }
	],
	SO: [
		{ leaderName: 'Aden Abdullah Osman Daar', leaderTitle: 'President', fromYear: 1960, toYear: 1967 },
		{ leaderName: 'Abdirashid Ali Shermarke', leaderTitle: 'President', fromYear: 1967, toYear: 1969 },
		{ leaderName: 'Siad Barre', leaderTitle: 'President', fromYear: 1969, toYear: 1991 },
		{ leaderName: 'Ali Mahdi Muhammad', leaderTitle: 'President', fromYear: 1991, toYear: 1997 },
		{ leaderName: 'Abdiqasim Salad Hassan', leaderTitle: 'President', fromYear: 2000, toYear: 2004 },
		{ leaderName: 'Abdullahi Yusuf Ahmed', leaderTitle: 'President', fromYear: 2004, toYear: 2008 },
		{ leaderName: 'Sharif Sheikh Ahmed', leaderTitle: 'President', fromYear: 2009, toYear: 2012 },
		{ leaderName: 'Hassan Sheikh Mohamud', leaderTitle: 'President', fromYear: 2012, toYear: 2017 },
		{ leaderName: 'Mohamed Abdullahi Farmaajo', leaderTitle: 'President', fromYear: 2017, toYear: 2022 },
		{ leaderName: 'Hassan Sheikh Mohamud', leaderTitle: 'President', fromYear: 2022 }
	],
	KE: [
		{ leaderName: 'Jomo Kenyatta', leaderTitle: 'President', fromYear: 1964, toYear: 1978 },
		{ leaderName: 'Daniel arap Moi', leaderTitle: 'President', fromYear: 1978, toYear: 2002 },
		{ leaderName: 'Mwai Kibaki', leaderTitle: 'President', fromYear: 2002, toYear: 2013 },
		{ leaderName: 'Uhuru Kenyatta', leaderTitle: 'President', fromYear: 2013, toYear: 2022 },
		{ leaderName: 'William Ruto', leaderTitle: 'President', fromYear: 2022 }
	],
	UG: [
		{ leaderName: 'Milton Obote', leaderTitle: 'Prime Minister', fromYear: 1962, toYear: 1966 },
		{ leaderName: 'Milton Obote', leaderTitle: 'President', fromYear: 1966, toYear: 1971 },
		{ leaderName: 'Idi Amin', leaderTitle: 'President', fromYear: 1971, toYear: 1979 },
		{ leaderName: 'Yusuf Lule', leaderTitle: 'President', fromYear: 1979, toYear: 1979 },
		{ leaderName: 'Godfrey Binaisa', leaderTitle: 'President', fromYear: 1979, toYear: 1980 },
		{ leaderName: 'Milton Obote', leaderTitle: 'President', fromYear: 1980, toYear: 1985 },
		{ leaderName: 'Tito Okello', leaderTitle: 'President', fromYear: 1985, toYear: 1986 },
		{ leaderName: 'Yoweri Museveni', leaderTitle: 'President', fromYear: 1986 }
	],
	TZ: [
		{ leaderName: 'Julius Nyerere', leaderTitle: 'President', fromYear: 1964, toYear: 1985 },
		{ leaderName: 'Ali Hassan Mwinyi', leaderTitle: 'President', fromYear: 1985, toYear: 1995 },
		{ leaderName: 'Benjamin Mkapa', leaderTitle: 'President', fromYear: 1995, toYear: 2005 },
		{ leaderName: 'Jakaya Kikwete', leaderTitle: 'President', fromYear: 2005, toYear: 2015 },
		{ leaderName: 'John Magufuli', leaderTitle: 'President', fromYear: 2015, toYear: 2021 },
		{ leaderName: 'Samia Suluhu Hassan', leaderTitle: 'President', fromYear: 2021 }
	],
	RW: [
		{ leaderName: 'Grégoire Kayibanda', leaderTitle: 'President', fromYear: 1962, toYear: 1973 },
		{ leaderName: 'Juvénal Habyarimana', leaderTitle: 'President', fromYear: 1973, toYear: 1994 },
		{ leaderName: 'Théodore Sindikubwabo', leaderTitle: 'President', fromYear: 1994, toYear: 1994 },
		{ leaderName: 'Pasteur Bizimungu', leaderTitle: 'President', fromYear: 1994, toYear: 2000 },
		{ leaderName: 'Paul Kagame', leaderTitle: 'President', fromYear: 2000 }
	],
	BI: [
		{ leaderName: 'Michel Micombero', leaderTitle: 'President', fromYear: 1966, toYear: 1976 },
		{ leaderName: 'Jean-Baptiste Bagaza', leaderTitle: 'President', fromYear: 1976, toYear: 1987 },
		{ leaderName: 'Pierre Buyoya', leaderTitle: 'President', fromYear: 1987, toYear: 1993 },
		{ leaderName: 'Melchior Ndadaye', leaderTitle: 'President', fromYear: 1993, toYear: 1993 },
		{ leaderName: 'Cyprien Ntaryamira', leaderTitle: 'President', fromYear: 1994, toYear: 1994 },
		{ leaderName: 'Sylvestre Ntibantunganya', leaderTitle: 'President', fromYear: 1994, toYear: 1996 },
		{ leaderName: 'Pierre Buyoya', leaderTitle: 'President', fromYear: 1996, toYear: 2003 },
		{ leaderName: 'Domitien Ndayizeye', leaderTitle: 'President', fromYear: 2003, toYear: 2005 },
		{ leaderName: 'Pierre Nkurunziza', leaderTitle: 'President', fromYear: 2005, toYear: 2020 },
		{ leaderName: 'Évariste Ndayishimiye', leaderTitle: 'President', fromYear: 2020 }
	],
	SS: [
		{ leaderName: 'Salva Kiir Mayardit', leaderTitle: 'President', fromYear: 2011 }
	],
	MG: [
		{ leaderName: 'Andrianampoinimerina', leaderTitle: 'King', fromYear: 1787, toYear: 1810 },
		{ leaderName: 'Radama I', leaderTitle: 'King', fromYear: 1810, toYear: 1828 },
		{ leaderName: 'Ranavalona I', leaderTitle: 'Queen', fromYear: 1828, toYear: 1861 },
		{ leaderName: 'Ranavalona III', leaderTitle: 'Queen', fromYear: 1883, toYear: 1897 },
		{ leaderName: 'Philibert Tsiranana', leaderTitle: 'President', fromYear: 1960, toYear: 1972 },
		{ leaderName: 'Didier Ratsiraka', leaderTitle: 'President', fromYear: 1975, toYear: 1993 },
		{ leaderName: 'Albert Zafy', leaderTitle: 'President', fromYear: 1993, toYear: 1996 },
		{ leaderName: 'Didier Ratsiraka', leaderTitle: 'President', fromYear: 1997, toYear: 2002 },
		{ leaderName: 'Marc Ravalomanana', leaderTitle: 'President', fromYear: 2002, toYear: 2009 },
		{ leaderName: 'Andry Rajoelina', leaderTitle: 'President', fromYear: 2009 }
	]
};
