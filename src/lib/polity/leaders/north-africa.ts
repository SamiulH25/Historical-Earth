import type { LeaderTerm } from '../leader-term.js';

/** ISO 3166-1 alpha-2 → leadership terms (North Africa). */
export const NORTH_AFRICA_LEADER_TERMS: Record<string, LeaderTerm[]> = {
	MA: [
		{ leaderName: 'Muhammad IV', leaderTitle: 'Sultan', fromYear: 1859, toYear: 1873 },
		{ leaderName: 'Hassan I', leaderTitle: 'Sultan', fromYear: 1873, toYear: 1894 },
		{ leaderName: 'Abdelaziz', leaderTitle: 'Sultan', fromYear: 1894, toYear: 1908 },
		{ leaderName: 'Abdelhafid', leaderTitle: 'Sultan', fromYear: 1908, toYear: 1912 },
		{ leaderName: 'Yusef', leaderTitle: 'Sultan', fromYear: 1912, toYear: 1927 },
		{ leaderName: 'Mohammed V', leaderTitle: 'Sultan', fromYear: 1927, toYear: 1957 },
		{ leaderName: 'Mohammed V', leaderTitle: 'King', fromYear: 1957, toYear: 1961 },
		{ leaderName: 'Hassan II', leaderTitle: 'King', fromYear: 1961, toYear: 1999 },
		{ leaderName: 'Mohammed VI', leaderTitle: 'King', fromYear: 1999 }
	],
	DZ: [
		{ leaderName: 'Ferhat Abbas', leaderTitle: 'President', fromYear: 1962, toYear: 1963 },
		{ leaderName: 'Ahmed Ben Bella', leaderTitle: 'President', fromYear: 1963, toYear: 1965 },
		{ leaderName: 'Houari Boumédiène', leaderTitle: 'President', fromYear: 1965, toYear: 1978 },
		{ leaderName: 'Chadli Bendjedid', leaderTitle: 'President', fromYear: 1979, toYear: 1992 },
		{ leaderName: 'Mohamed Boudiaf', leaderTitle: 'President', fromYear: 1992, toYear: 1992 },
		{ leaderName: 'Ali Kafi', leaderTitle: 'President', fromYear: 1992, toYear: 1994 },
		{ leaderName: 'Liamine Zéroual', leaderTitle: 'President', fromYear: 1994, toYear: 1999 },
		{ leaderName: 'Abdelaziz Bouteflika', leaderTitle: 'President', fromYear: 1999, toYear: 2019 },
		{ leaderName: 'Abdelmadjid Tebboune', leaderTitle: 'President', fromYear: 2019 }
	],
	TN: [
		{ leaderName: 'Husain II', leaderTitle: 'Bey', fromYear: 1824, toYear: 1835 },
		{ leaderName: 'Ahmad I', leaderTitle: 'Bey', fromYear: 1835, toYear: 1855 },
		{ leaderName: 'Muhammad III', leaderTitle: 'Bey', fromYear: 1855, toYear: 1859 },
		{ leaderName: 'Muhammad IV', leaderTitle: 'Bey', fromYear: 1859, toYear: 1882 },
		{ leaderName: 'Ali III', leaderTitle: 'Bey', fromYear: 1882, toYear: 1902 },
		{ leaderName: 'Muhammad V', leaderTitle: 'Bey', fromYear: 1902, toYear: 1906 },
		{ leaderName: 'Muhammad VI', leaderTitle: 'Bey', fromYear: 1906, toYear: 1922 },
		{ leaderName: 'Muhammad VII', leaderTitle: 'Bey', fromYear: 1922, toYear: 1929 },
		{ leaderName: 'Ahmad II', leaderTitle: 'Bey', fromYear: 1929, toYear: 1942 },
		{ leaderName: 'Muhammad VIII', leaderTitle: 'Bey', fromYear: 1942, toYear: 1957 },
		{ leaderName: 'Habib Bourguiba', leaderTitle: 'President', fromYear: 1957, toYear: 1987 },
		{ leaderName: 'Zine El Abidine Ben Ali', leaderTitle: 'President', fromYear: 1987, toYear: 2011 },
		{ leaderName: 'Fouad Mebazaa', leaderTitle: 'President', fromYear: 2011, toYear: 2011 },
		{ leaderName: 'Moncef Marzouki', leaderTitle: 'President', fromYear: 2011, toYear: 2014 },
		{ leaderName: 'Beji Caid Essebsi', leaderTitle: 'President', fromYear: 2014, toYear: 2019 },
		{ leaderName: 'Kais Saied', leaderTitle: 'President', fromYear: 2019 }
	],
	LY: [
		{ leaderName: 'Idris I', leaderTitle: 'King', fromYear: 1951, toYear: 1969 },
		{ leaderName: 'Muammar Gaddafi', leaderTitle: 'Brotherly Leader', fromYear: 1969, toYear: 2011 },
		{ leaderName: 'Mustafa Abdul Jalil', leaderTitle: 'Chairman', fromYear: 2011, toYear: 2012 },
		{ leaderName: 'Mohamed Magariaf', leaderTitle: 'President', fromYear: 2012, toYear: 2013 },
		{ leaderName: 'Nouri Abusahmain', leaderTitle: 'President', fromYear: 2013, toYear: 2014 },
		{ leaderName: 'Aguila Saleh', leaderTitle: 'Speaker', fromYear: 2014, toYear: 2022 },
		{ leaderName: 'Mohamed al-Menfi', leaderTitle: 'President', fromYear: 2021 }
	],
	EG: [
		{ leaderName: 'Selim I', leaderTitle: 'Sultan', fromYear: 1517, toYear: 1520 },
		{ leaderName: 'Suleiman the Magnificent', leaderTitle: 'Sultan', fromYear: 1520, toYear: 1566 },
		{ leaderName: 'Muhammad Ali', leaderTitle: 'Wāli', fromYear: 1805, toYear: 1848 },
		{ leaderName: 'Abbas I', leaderTitle: 'Wāli', fromYear: 1848, toYear: 1854 },
		{ leaderName: 'Sa\'id', leaderTitle: 'Wāli', fromYear: 1854, toYear: 1863 },
		{ leaderName: 'Isma\'il', leaderTitle: 'Khedive', fromYear: 1863, toYear: 1879 },
		{ leaderName: 'Tewfik', leaderTitle: 'Khedive', fromYear: 1879, toYear: 1892 },
		{ leaderName: 'Abbas II', leaderTitle: 'Khedive', fromYear: 1892, toYear: 1914 },
		{ leaderName: 'Fuad I', leaderTitle: 'King', fromYear: 1922, toYear: 1936 },
		{ leaderName: 'Farouk', leaderTitle: 'King', fromYear: 1936, toYear: 1952 },
		{ leaderName: 'Muhammad Naguib', leaderTitle: 'President', fromYear: 1953, toYear: 1954 },
		{ leaderName: 'Gamal Abdel Nasser', leaderTitle: 'President', fromYear: 1954, toYear: 1970 },
		{ leaderName: 'Anwar Sadat', leaderTitle: 'President', fromYear: 1970, toYear: 1981 },
		{ leaderName: 'Hosni Mubarak', leaderTitle: 'President', fromYear: 1981, toYear: 2011 },
		{ leaderName: 'Mohamed Morsi', leaderTitle: 'President', fromYear: 2012, toYear: 2013 },
		{ leaderName: 'Abdel Fattah el-Sisi', leaderTitle: 'President', fromYear: 2014 }
	],
	SD: [
		{ leaderName: 'Muhammad Ahmad', leaderTitle: 'Mahdi', fromYear: 1881, toYear: 1885 },
		{ leaderName: 'Abdallahi ibn Muhammad', leaderTitle: 'Khalifa', fromYear: 1885, toYear: 1899 },
		{ leaderName: 'Isma\'il Ayyub Pasha', leaderTitle: 'Governor-General', fromYear: 1899, toYear: 1916 },
		{ leaderName: 'Reginald Wingate', leaderTitle: 'Governor-General', fromYear: 1916, toYear: 1919 },
		{ leaderName: 'Lee Stack', leaderTitle: 'Governor-General', fromYear: 1924, toYear: 1926 },
		{ leaderName: 'Ismail al-Azhari', leaderTitle: 'Prime Minister', fromYear: 1954, toYear: 1956 },
		{ leaderName: 'Ibrahim Abboud', leaderTitle: 'President', fromYear: 1958, toYear: 1964 },
		{ leaderName: 'Gaafar Nimeiry', leaderTitle: 'President', fromYear: 1969, toYear: 1985 },
		{ leaderName: 'Sadiq al-Mahdi', leaderTitle: 'Prime Minister', fromYear: 1986, toYear: 1989 },
		{ leaderName: 'Omar al-Bashir', leaderTitle: 'President', fromYear: 1989, toYear: 2019 },
		{ leaderName: 'Abdel Fattah al-Burhan', leaderTitle: 'Chairman', fromYear: 2019 }
	],
	EH: [
		{ leaderName: 'Brahim Ghali', leaderTitle: 'President', fromYear: 2016 }
	],
	MR: [
		{ leaderName: 'Moktar Ould Daddah', leaderTitle: 'President', fromYear: 1960, toYear: 1978 },
		{ leaderName: 'Mustafa Ould Salek', leaderTitle: 'President', fromYear: 1978, toYear: 1979 },
		{ leaderName: 'Mohamed Khouna Ould Haidalla', leaderTitle: 'President', fromYear: 1980, toYear: 1984 },
		{ leaderName: 'Maaouya Ould Sid\'Ahmed Taya', leaderTitle: 'President', fromYear: 1984, toYear: 2005 },
		{ leaderName: 'Ely Ould Mohamed Vall', leaderTitle: 'President', fromYear: 2005, toYear: 2007 },
		{ leaderName: 'Sidi Mohamed Ould Cheikh Abdallahi', leaderTitle: 'President', fromYear: 2007, toYear: 2008 },
		{ leaderName: 'Mohamed Ould Abdel Aziz', leaderTitle: 'President', fromYear: 2009, toYear: 2019 },
		{ leaderName: 'Mohamed Ould Ghazouani', leaderTitle: 'President', fromYear: 2019 }
	]
};
