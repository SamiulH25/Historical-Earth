import type { LeaderTerm } from '../leader-term.js';

/** ISO 3166-1 alpha-2 → leadership terms (Middle East focus). */
export const MIDDLE_EAST_LEADER_TERMS: Record<string, LeaderTerm[]> = {
	TR: [
		{ leaderName: 'Abdul Hamid II', leaderTitle: 'Sultan', fromYear: 1876, toYear: 1909 },
		{ leaderName: 'Mehmed V', leaderTitle: 'Sultan', fromYear: 1909, toYear: 1918 },
		{ leaderName: 'Mehmed VI', leaderTitle: 'Sultan', fromYear: 1918, toYear: 1922 },
		{ leaderName: 'Mustafa Kemal Atatürk', leaderTitle: 'President', fromYear: 1923, toYear: 1938 },
		{ leaderName: 'İsmet İnönü', leaderTitle: 'President', fromYear: 1938, toYear: 1950 },
		{ leaderName: 'Celâl Bayar', leaderTitle: 'President', fromYear: 1950, toYear: 1960 },
		{ leaderName: 'Cemal Gürsel', leaderTitle: 'President', fromYear: 1960, toYear: 1966 },
		{ leaderName: 'Cevdet Sunay', leaderTitle: 'President', fromYear: 1966, toYear: 1973 },
		{ leaderName: 'Fahri Korutürk', leaderTitle: 'President', fromYear: 1973, toYear: 1980 },
		{ leaderName: 'Kenan Evren', leaderTitle: 'President', fromYear: 1980, toYear: 1989 },
		{ leaderName: 'Turgut Özal', leaderTitle: 'President', fromYear: 1989, toYear: 1993 },
		{ leaderName: 'Süleyman Demirel', leaderTitle: 'President', fromYear: 1993, toYear: 2000 },
		{ leaderName: 'Ahmet Necdet Sezer', leaderTitle: 'President', fromYear: 2000, toYear: 2007 },
		{ leaderName: 'Abdullah Gül', leaderTitle: 'President', fromYear: 2007, toYear: 2014 },
		{ leaderName: 'Recep Tayyip Erdoğan', leaderTitle: 'President', fromYear: 2014 }
	],
	IR: [
		{ leaderName: 'Ismail I', leaderTitle: 'Shah', fromYear: 1501, toYear: 1524 },
		{ leaderName: 'Tahmasp I', leaderTitle: 'Shah', fromYear: 1524, toYear: 1576 },
		{ leaderName: 'Abbas I', leaderTitle: 'Shah', fromYear: 1588, toYear: 1629 },
		{ leaderName: 'Agha Mohammad Khan', leaderTitle: 'Shah', fromYear: 1796, toYear: 1797 },
		{ leaderName: 'Fath-Ali Shah', leaderTitle: 'Shah', fromYear: 1797, toYear: 1834 },
		{ leaderName: 'Naser al-Din Shah', leaderTitle: 'Shah', fromYear: 1848, toYear: 1896 },
		{ leaderName: 'Mozaffar ad-Din Shah', leaderTitle: 'Shah', fromYear: 1896, toYear: 1907 },
		{ leaderName: 'Mohammad Ali Shah', leaderTitle: 'Shah', fromYear: 1907, toYear: 1909 },
		{ leaderName: 'Ahmad Shah Qajar', leaderTitle: 'Shah', fromYear: 1909, toYear: 1925 },
		{ leaderName: 'Reza Shah', leaderTitle: 'Shah', fromYear: 1925, toYear: 1941 },
		{ leaderName: 'Mohammad Reza Pahlavi', leaderTitle: 'Shah', fromYear: 1941, toYear: 1979 },
		{ leaderName: 'Ruhollah Khomeini', leaderTitle: 'Supreme Leader', fromYear: 1979, toYear: 1989 },
		{ leaderName: 'Ali Khamenei', leaderTitle: 'Supreme Leader', fromYear: 1989 }
	],
	SA: [
		{ leaderName: 'Ibn Saud', leaderTitle: 'King', fromYear: 1932, toYear: 1953 },
		{ leaderName: 'Saud', leaderTitle: 'King', fromYear: 1953, toYear: 1964 },
		{ leaderName: 'Faisal', leaderTitle: 'King', fromYear: 1964, toYear: 1975 },
		{ leaderName: 'Khalid', leaderTitle: 'King', fromYear: 1975, toYear: 1982 },
		{ leaderName: 'Fahd', leaderTitle: 'King', fromYear: 1982, toYear: 2005 },
		{ leaderName: 'Abdullah', leaderTitle: 'King', fromYear: 2005, toYear: 2015 },
		{ leaderName: 'Salman', leaderTitle: 'King', fromYear: 2015 }
	],
	IL: [
		{ leaderName: 'David Ben-Gurion', leaderTitle: 'Prime Minister', fromYear: 1948, toYear: 1954 },
		{ leaderName: 'Moshe Sharett', leaderTitle: 'Prime Minister', fromYear: 1954, toYear: 1955 },
		{ leaderName: 'David Ben-Gurion', leaderTitle: 'Prime Minister', fromYear: 1955, toYear: 1963 },
		{ leaderName: 'Levi Eshkol', leaderTitle: 'Prime Minister', fromYear: 1963, toYear: 1969 },
		{ leaderName: 'Golda Meir', leaderTitle: 'Prime Minister', fromYear: 1969, toYear: 1974 },
		{ leaderName: 'Yitzhak Rabin', leaderTitle: 'Prime Minister', fromYear: 1974, toYear: 1977 },
		{ leaderName: 'Menachem Begin', leaderTitle: 'Prime Minister', fromYear: 1977, toYear: 1983 },
		{ leaderName: 'Yitzhak Shamir', leaderTitle: 'Prime Minister', fromYear: 1983, toYear: 1984 },
		{ leaderName: 'Shimon Peres', leaderTitle: 'Prime Minister', fromYear: 1984, toYear: 1986 },
		{ leaderName: 'Yitzhak Shamir', leaderTitle: 'Prime Minister', fromYear: 1986, toYear: 1992 },
		{ leaderName: 'Yitzhak Rabin', leaderTitle: 'Prime Minister', fromYear: 1992, toYear: 1995 },
		{ leaderName: 'Shimon Peres', leaderTitle: 'Prime Minister', fromYear: 1995, toYear: 1996 },
		{ leaderName: 'Benjamin Netanyahu', leaderTitle: 'Prime Minister', fromYear: 1996, toYear: 1999 },
		{ leaderName: 'Ehud Barak', leaderTitle: 'Prime Minister', fromYear: 1999, toYear: 2001 },
		{ leaderName: 'Ariel Sharon', leaderTitle: 'Prime Minister', fromYear: 2001, toYear: 2006 },
		{ leaderName: 'Ehud Olmert', leaderTitle: 'Prime Minister', fromYear: 2006, toYear: 2009 },
		{ leaderName: 'Benjamin Netanyahu', leaderTitle: 'Prime Minister', fromYear: 2009, toYear: 2021 },
		{ leaderName: 'Naftali Bennett', leaderTitle: 'Prime Minister', fromYear: 2021, toYear: 2022 },
		{ leaderName: 'Yair Lapid', leaderTitle: 'Prime Minister', fromYear: 2022, toYear: 2022 },
		{ leaderName: 'Benjamin Netanyahu', leaderTitle: 'Prime Minister', fromYear: 2022 }
	],
	IQ: [
		{ leaderName: 'Faisal I', leaderTitle: 'King', fromYear: 1921, toYear: 1933 },
		{ leaderName: 'Ghazi', leaderTitle: 'King', fromYear: 1933, toYear: 1939 },
		{ leaderName: 'Faisal II', leaderTitle: 'King', fromYear: 1939, toYear: 1958 },
		{ leaderName: 'Abdul Karim Qasim', leaderTitle: 'Prime Minister', fromYear: 1958, toYear: 1963 },
		{ leaderName: 'Ahmed Hassan al-Bakr', leaderTitle: 'President', fromYear: 1968, toYear: 1979 },
		{ leaderName: 'Saddam Hussein', leaderTitle: 'President', fromYear: 1979, toYear: 2003 },
		{ leaderName: 'Jalal Talabani', leaderTitle: 'President', fromYear: 2005, toYear: 2014 },
		{ leaderName: 'Fuad Masum', leaderTitle: 'President', fromYear: 2014, toYear: 2018 },
		{ leaderName: 'Barham Salih', leaderTitle: 'President', fromYear: 2018, toYear: 2022 },
		{ leaderName: 'Abdul Latif Rashid', leaderTitle: 'President', fromYear: 2022 }
	],
	EG: [
		{ leaderName: 'Selim I', leaderTitle: 'Sultan', fromYear: 1517, toYear: 1520 },
		{ leaderName: 'Suleiman the Magnificent', leaderTitle: 'Sultan', fromYear: 1520, toYear: 1566 },
		{ leaderName: 'Muhammad Ali', leaderTitle: 'Wāli', fromYear: 1805, toYear: 1848 },
		{ leaderName: 'Abbas I', leaderTitle: 'Wāli', fromYear: 1848, toYear: 1854 },
		{ leaderName: 'Fuad I', leaderTitle: 'King', fromYear: 1922, toYear: 1936 },
		{ leaderName: 'Farouk', leaderTitle: 'King', fromYear: 1936, toYear: 1952 },
		{ leaderName: 'Muhammad Naguib', leaderTitle: 'President', fromYear: 1953, toYear: 1954 },
		{ leaderName: 'Gamal Abdel Nasser', leaderTitle: 'President', fromYear: 1954, toYear: 1970 },
		{ leaderName: 'Anwar Sadat', leaderTitle: 'President', fromYear: 1970, toYear: 1981 },
		{ leaderName: 'Hosni Mubarak', leaderTitle: 'President', fromYear: 1981, toYear: 2011 },
		{ leaderName: 'Mohamed Morsi', leaderTitle: 'President', fromYear: 2012, toYear: 2013 },
		{ leaderName: 'Abdel Fattah el-Sisi', leaderTitle: 'President', fromYear: 2014 }
	]
};
