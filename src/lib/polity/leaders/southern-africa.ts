import type { LeaderTerm } from '../leader-term.js';

/** ISO 3166-1 alpha-2 → leadership terms (Southern Africa). */
export const SOUTHERN_AFRICA_LEADER_TERMS: Record<string, LeaderTerm[]> = {
	ZA: [
		{ leaderName: 'Shaka', leaderTitle: 'King', fromYear: 1816, toYear: 1828 },
		{ leaderName: 'Dingane', leaderTitle: 'King', fromYear: 1828, toYear: 1840 },
		{ leaderName: 'Mpande', leaderTitle: 'King', fromYear: 1840, toYear: 1872 },
		{ leaderName: 'Cetshwayo', leaderTitle: 'King', fromYear: 1872, toYear: 1884 },
		{ leaderName: 'Paul Kruger', leaderTitle: 'President', fromYear: 1883, toYear: 1902 },
		{ leaderName: 'Louis Botha', leaderTitle: 'Prime Minister', fromYear: 1910, toYear: 1919 },
		{ leaderName: 'Jan Smuts', leaderTitle: 'Prime Minister', fromYear: 1919, toYear: 1924 },
		{ leaderName: 'J. B. M. Hertzog', leaderTitle: 'Prime Minister', fromYear: 1924, toYear: 1939 },
		{ leaderName: 'Jan Smuts', leaderTitle: 'Prime Minister', fromYear: 1939, toYear: 1948 },
		{ leaderName: 'Daniel Malan', leaderTitle: 'Prime Minister', fromYear: 1948, toYear: 1954 },
		{ leaderName: 'Johannes Strijdom', leaderTitle: 'Prime Minister', fromYear: 1954, toYear: 1958 },
		{ leaderName: 'Hendrik Verwoerd', leaderTitle: 'Prime Minister', fromYear: 1958, toYear: 1966 },
		{ leaderName: 'B. J. Vorster', leaderTitle: 'Prime Minister', fromYear: 1966, toYear: 1978 },
		{ leaderName: 'P. W. Botha', leaderTitle: 'State President', fromYear: 1978, toYear: 1989 },
		{ leaderName: 'F. W. de Klerk', leaderTitle: 'State President', fromYear: 1989, toYear: 1994 },
		{ leaderName: 'Nelson Mandela', leaderTitle: 'President', fromYear: 1994, toYear: 1999 },
		{ leaderName: 'Thabo Mbeki', leaderTitle: 'President', fromYear: 1999, toYear: 2008 },
		{ leaderName: 'Kgalema Motlanthe', leaderTitle: 'President', fromYear: 2008, toYear: 2009 },
		{ leaderName: 'Jacob Zuma', leaderTitle: 'President', fromYear: 2009, toYear: 2018 },
		{ leaderName: 'Cyril Ramaphosa', leaderTitle: 'President', fromYear: 2018 }
	],
	NA: [
		{ leaderName: 'Sam Nujoma', leaderTitle: 'President', fromYear: 1990, toYear: 2005 },
		{ leaderName: 'Hifikepunye Pohamba', leaderTitle: 'President', fromYear: 2005, toYear: 2015 },
		{ leaderName: 'Hage Geingob', leaderTitle: 'President', fromYear: 2015, toYear: 2024 },
		{ leaderName: 'Nangolo Mbumba', leaderTitle: 'President', fromYear: 2024 }
	],
	BW: [
		{ leaderName: 'Seretse Khama', leaderTitle: 'President', fromYear: 1966, toYear: 1980 },
		{ leaderName: 'Quett Masire', leaderTitle: 'President', fromYear: 1980, toYear: 1998 },
		{ leaderName: 'Festus Mogae', leaderTitle: 'President', fromYear: 1998, toYear: 2008 },
		{ leaderName: 'Ian Khama', leaderTitle: 'President', fromYear: 2008, toYear: 2018 },
		{ leaderName: 'Mokgweetsi Masisi', leaderTitle: 'President', fromYear: 2018 }
	],
	ZW: [
		{ leaderName: 'Ian Smith', leaderTitle: 'Prime Minister', fromYear: 1964, toYear: 1979 },
		{ leaderName: 'Abel Muzorewa', leaderTitle: 'Prime Minister', fromYear: 1979, toYear: 1980 },
		{ leaderName: 'Robert Mugabe', leaderTitle: 'Prime Minister', fromYear: 1980, toYear: 1987 },
		{ leaderName: 'Robert Mugabe', leaderTitle: 'President', fromYear: 1987, toYear: 2017 },
		{ leaderName: 'Emmerson Mnangagwa', leaderTitle: 'President', fromYear: 2017 }
	],
	ZM: [
		{ leaderName: 'Kenneth Kaunda', leaderTitle: 'President', fromYear: 1964, toYear: 1991 },
		{ leaderName: 'Frederick Chiluba', leaderTitle: 'President', fromYear: 1991, toYear: 2002 },
		{ leaderName: 'Levy Mwanawasa', leaderTitle: 'President', fromYear: 2002, toYear: 2008 },
		{ leaderName: 'Rupiah Banda', leaderTitle: 'President', fromYear: 2008, toYear: 2011 },
		{ leaderName: 'Michael Sata', leaderTitle: 'President', fromYear: 2011, toYear: 2014 },
		{ leaderName: 'Edgar Lungu', leaderTitle: 'President', fromYear: 2015, toYear: 2021 },
		{ leaderName: 'Hakainde Hichilema', leaderTitle: 'President', fromYear: 2021 }
	],
	MW: [
		{ leaderName: 'Hastings Banda', leaderTitle: 'President', fromYear: 1966, toYear: 1994 },
		{ leaderName: 'Bakili Muluzi', leaderTitle: 'President', fromYear: 1994, toYear: 2004 },
		{ leaderName: 'Bingu wa Mutharika', leaderTitle: 'President', fromYear: 2004, toYear: 2012 },
		{ leaderName: 'Joyce Banda', leaderTitle: 'President', fromYear: 2012, toYear: 2014 },
		{ leaderName: 'Peter Mutharika', leaderTitle: 'President', fromYear: 2014, toYear: 2020 },
		{ leaderName: 'Lazarus Chakwera', leaderTitle: 'President', fromYear: 2020 }
	],
	MZ: [
		{ leaderName: 'Samora Machel', leaderTitle: 'President', fromYear: 1975, toYear: 1986 },
		{ leaderName: 'Joaquim Chissano', leaderTitle: 'President', fromYear: 1986, toYear: 2005 },
		{ leaderName: 'Armando Guebuza', leaderTitle: 'President', fromYear: 2005, toYear: 2015 },
		{ leaderName: 'Filipe Nyusi', leaderTitle: 'President', fromYear: 2015 }
	],
	LS: [
		{ leaderName: 'Moshoeshoe II', leaderTitle: 'King', fromYear: 1966, toYear: 1990 },
		{ leaderName: 'Letsie III', leaderTitle: 'King', fromYear: 1990, toYear: 1995 },
		{ leaderName: 'Moshoeshoe II', leaderTitle: 'King', fromYear: 1995, toYear: 1996 },
		{ leaderName: 'Letsie III', leaderTitle: 'King', fromYear: 1996 },
		{ leaderName: 'Ntsu Mokhehle', leaderTitle: 'Prime Minister', fromYear: 1993, toYear: 1998 },
		{ leaderName: 'Pakalitha Mosisili', leaderTitle: 'Prime Minister', fromYear: 1998, toYear: 2012 },
		{ leaderName: 'Tom Thabane', leaderTitle: 'Prime Minister', fromYear: 2012, toYear: 2015 },
		{ leaderName: 'Pakalitha Mosisili', leaderTitle: 'Prime Minister', fromYear: 2015, toYear: 2017 },
		{ leaderName: 'Tom Thabane', leaderTitle: 'Prime Minister', fromYear: 2017, toYear: 2020 },
		{ leaderName: 'Moeketsi Majoro', leaderTitle: 'Prime Minister', fromYear: 2020, toYear: 2022 },
		{ leaderName: 'Sam Matekane', leaderTitle: 'Prime Minister', fromYear: 2022 }
	],
	SZ: [
		{ leaderName: 'Sobhuza II', leaderTitle: 'King', fromYear: 1921, toYear: 1982 },
		{ leaderName: 'Mswati III', leaderTitle: 'King', fromYear: 1986 },
		{ leaderName: 'Barnabas Dlamini', leaderTitle: 'Prime Minister', fromYear: 2008, toYear: 2018 },
		{ leaderName: 'Ambrose Mandvulo Dlamini', leaderTitle: 'Prime Minister', fromYear: 2018, toYear: 2020 },
		{ leaderName: 'Cleopas Dlamini', leaderTitle: 'Prime Minister', fromYear: 2021, toYear: 2023 },
		{ leaderName: 'Russell Dlamini', leaderTitle: 'Prime Minister', fromYear: 2023 }
	],
	AO: [
		{ leaderName: 'Agostinho Neto', leaderTitle: 'President', fromYear: 1975, toYear: 1979 },
		{ leaderName: 'José Eduardo dos Santos', leaderTitle: 'President', fromYear: 1979, toYear: 2017 },
		{ leaderName: 'João Lourenço', leaderTitle: 'President', fromYear: 2017 }
	],
	CD: [
		{ leaderName: 'Mobutu Sese Seko', leaderTitle: 'President', fromYear: 1965, toYear: 1997 },
		{ leaderName: 'Laurent-Désiré Kabila', leaderTitle: 'President', fromYear: 1997, toYear: 2001 },
		{ leaderName: 'Joseph Kabila', leaderTitle: 'President', fromYear: 2001, toYear: 2019 },
		{ leaderName: 'Félix Tshisekedi', leaderTitle: 'President', fromYear: 2019 }
	],
	CG: [
		{ leaderName: 'Fulbert Youlou', leaderTitle: 'President', fromYear: 1960, toYear: 1963 },
		{ leaderName: 'Alphonse Massamba-Débat', leaderTitle: 'President', fromYear: 1963, toYear: 1968 },
		{ leaderName: 'Marien Ngouabi', leaderTitle: 'President', fromYear: 1968, toYear: 1977 },
		{ leaderName: 'Denis Sassou Nguesso', leaderTitle: 'President', fromYear: 1979, toYear: 1992 },
		{ leaderName: 'Pascal Lissouba', leaderTitle: 'President', fromYear: 1992, toYear: 1997 },
		{ leaderName: 'Denis Sassou Nguesso', leaderTitle: 'President', fromYear: 1997 }
	],
	GA: [
		{ leaderName: 'Léon M\'ba', leaderTitle: 'President', fromYear: 1960, toYear: 1967 },
		{ leaderName: 'Omar Bongo', leaderTitle: 'President', fromYear: 1967, toYear: 2009 },
		{ leaderName: 'Ali Bongo Ondimba', leaderTitle: 'President', fromYear: 2009, toYear: 2023 },
		{ leaderName: 'Brice Oligui Nguema', leaderTitle: 'President', fromYear: 2023 }
	],
	CM: [
		{ leaderName: 'Ahmadou Ahidjo', leaderTitle: 'President', fromYear: 1960, toYear: 1982 },
		{ leaderName: 'Paul Biya', leaderTitle: 'President', fromYear: 1982 }
	],
	CF: [
		{ leaderName: 'David Dacko', leaderTitle: 'President', fromYear: 1960, toYear: 1966 },
		{ leaderName: 'Jean-Bédel Bokassa', leaderTitle: 'President', fromYear: 1966, toYear: 1976 },
		{ leaderName: 'Jean-Bédel Bokassa', leaderTitle: 'Emperor', fromYear: 1976, toYear: 1979 },
		{ leaderName: 'David Dacko', leaderTitle: 'President', fromYear: 1979, toYear: 1981 },
		{ leaderName: 'André Kolingba', leaderTitle: 'President', fromYear: 1981, toYear: 1993 },
		{ leaderName: 'Ange-Félix Patassé', leaderTitle: 'President', fromYear: 1993, toYear: 2003 },
		{ leaderName: 'François Bozizé', leaderTitle: 'President', fromYear: 2003, toYear: 2013 },
		{ leaderName: 'Michel Djotodia', leaderTitle: 'President', fromYear: 2013, toYear: 2014 },
		{ leaderName: 'Catherine Samba-Panza', leaderTitle: 'President', fromYear: 2014, toYear: 2016 },
		{ leaderName: 'Faustin-Archange Touadéra', leaderTitle: 'President', fromYear: 2016 }
	],
	GQ: [
		{ leaderName: 'Francisco Macías Nguema', leaderTitle: 'President', fromYear: 1968, toYear: 1979 },
		{ leaderName: 'Teodoro Obiang Nguema Mbasogo', leaderTitle: 'President', fromYear: 1979 }
	],
	ST: [
		{ leaderName: 'Manuel Pinto da Costa', leaderTitle: 'President', fromYear: 1975, toYear: 1991 },
		{ leaderName: 'Miguel Trovoada', leaderTitle: 'President', fromYear: 1991, toYear: 2001 },
		{ leaderName: 'Fradique de Menezes', leaderTitle: 'President', fromYear: 2001, toYear: 2011 },
		{ leaderName: 'Manuel Pinto da Costa', leaderTitle: 'President', fromYear: 2011, toYear: 2016 },
		{ leaderName: 'Evaristo Carvalho', leaderTitle: 'President', fromYear: 2016, toYear: 2021 },
		{ leaderName: 'Carlos Vila Nova', leaderTitle: 'President', fromYear: 2021 }
	]
};
