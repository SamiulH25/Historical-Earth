import type { LeaderTerm } from '../leader-term.js';

/** ISO 3166-1 alpha-2 → leadership terms (Oceania & Pacific). */
export const OCEANIA_PACIFIC_LEADER_TERMS: Record<string, LeaderTerm[]> = {
	AU: [
		{ leaderName: 'Edmund Barton', leaderTitle: 'Prime Minister', fromYear: 1901, toYear: 1903 },
		{ leaderName: 'Alfred Deakin', leaderTitle: 'Prime Minister', fromYear: 1903, toYear: 1904 },
		{ leaderName: 'Chris Watson', leaderTitle: 'Prime Minister', fromYear: 1904, toYear: 1904 },
		{ leaderName: 'George Reid', leaderTitle: 'Prime Minister', fromYear: 1904, toYear: 1905 },
		{ leaderName: 'Alfred Deakin', leaderTitle: 'Prime Minister', fromYear: 1905, toYear: 1908 },
		{ leaderName: 'Andrew Fisher', leaderTitle: 'Prime Minister', fromYear: 1908, toYear: 1909 },
		{ leaderName: 'Alfred Deakin', leaderTitle: 'Prime Minister', fromYear: 1909, toYear: 1910 },
		{ leaderName: 'Andrew Fisher', leaderTitle: 'Prime Minister', fromYear: 1910, toYear: 1913 },
		{ leaderName: 'Joseph Cook', leaderTitle: 'Prime Minister', fromYear: 1913, toYear: 1914 },
		{ leaderName: 'Andrew Fisher', leaderTitle: 'Prime Minister', fromYear: 1914, toYear: 1915 },
		{ leaderName: 'Billy Hughes', leaderTitle: 'Prime Minister', fromYear: 1915, toYear: 1923 },
		{ leaderName: 'Stanley Bruce', leaderTitle: 'Prime Minister', fromYear: 1923, toYear: 1929 },
		{ leaderName: 'James Scullin', leaderTitle: 'Prime Minister', fromYear: 1929, toYear: 1932 },
		{ leaderName: 'Joseph Lyons', leaderTitle: 'Prime Minister', fromYear: 1932, toYear: 1939 },
		{ leaderName: 'Robert Menzies', leaderTitle: 'Prime Minister', fromYear: 1939, toYear: 1941 },
		{ leaderName: 'John Curtin', leaderTitle: 'Prime Minister', fromYear: 1941, toYear: 1945 },
		{ leaderName: 'Ben Chifley', leaderTitle: 'Prime Minister', fromYear: 1945, toYear: 1949 },
		{ leaderName: 'Robert Menzies', leaderTitle: 'Prime Minister', fromYear: 1949, toYear: 1966 },
		{ leaderName: 'Harold Holt', leaderTitle: 'Prime Minister', fromYear: 1966, toYear: 1967 },
		{ leaderName: 'John McEwen', leaderTitle: 'Prime Minister', fromYear: 1967, toYear: 1968 },
		{ leaderName: 'John Gorton', leaderTitle: 'Prime Minister', fromYear: 1968, toYear: 1971 },
		{ leaderName: 'William McMahon', leaderTitle: 'Prime Minister', fromYear: 1971, toYear: 1972 },
		{ leaderName: 'Gough Whitlam', leaderTitle: 'Prime Minister', fromYear: 1972, toYear: 1975 },
		{ leaderName: 'Malcolm Fraser', leaderTitle: 'Prime Minister', fromYear: 1975, toYear: 1983 },
		{ leaderName: 'Bob Hawke', leaderTitle: 'Prime Minister', fromYear: 1983, toYear: 1991 },
		{ leaderName: 'Paul Keating', leaderTitle: 'Prime Minister', fromYear: 1991, toYear: 1996 },
		{ leaderName: 'John Howard', leaderTitle: 'Prime Minister', fromYear: 1996, toYear: 2007 },
		{ leaderName: 'Kevin Rudd', leaderTitle: 'Prime Minister', fromYear: 2007, toYear: 2010 },
		{ leaderName: 'Julia Gillard', leaderTitle: 'Prime Minister', fromYear: 2010, toYear: 2013 },
		{ leaderName: 'Kevin Rudd', leaderTitle: 'Prime Minister', fromYear: 2013, toYear: 2013 },
		{ leaderName: 'Tony Abbott', leaderTitle: 'Prime Minister', fromYear: 2013, toYear: 2015 },
		{ leaderName: 'Malcolm Turnbull', leaderTitle: 'Prime Minister', fromYear: 2015, toYear: 2018 },
		{ leaderName: 'Scott Morrison', leaderTitle: 'Prime Minister', fromYear: 2018, toYear: 2022 },
		{ leaderName: 'Anthony Albanese', leaderTitle: 'Prime Minister', fromYear: 2022 }
	],
	NZ: [
		{ leaderName: 'Richard Seddon', leaderTitle: 'Prime Minister', fromYear: 1893, toYear: 1906 },
		{ leaderName: 'William Hall-Jones', leaderTitle: 'Prime Minister', fromYear: 1906, toYear: 1906 },
		{ leaderName: 'Joseph Ward', leaderTitle: 'Prime Minister', fromYear: 1906, toYear: 1912 },
		{ leaderName: 'Thomas Mackenzie', leaderTitle: 'Prime Minister', fromYear: 1912, toYear: 1912 },
		{ leaderName: 'William Massey', leaderTitle: 'Prime Minister', fromYear: 1912, toYear: 1925 },
		{ leaderName: 'Gordon Coates', leaderTitle: 'Prime Minister', fromYear: 1925, toYear: 1928 },
		{ leaderName: 'Joseph Ward', leaderTitle: 'Prime Minister', fromYear: 1928, toYear: 1930 },
		{ leaderName: 'George Forbes', leaderTitle: 'Prime Minister', fromYear: 1930, toYear: 1935 },
		{ leaderName: 'Michael Joseph Savage', leaderTitle: 'Prime Minister', fromYear: 1935, toYear: 1940 },
		{ leaderName: 'Peter Fraser', leaderTitle: 'Prime Minister', fromYear: 1940, toYear: 1949 },
		{ leaderName: 'Sidney Holland', leaderTitle: 'Prime Minister', fromYear: 1949, toYear: 1957 },
		{ leaderName: 'Walter Nash', leaderTitle: 'Prime Minister', fromYear: 1957, toYear: 1960 },
		{ leaderName: 'Keith Holyoake', leaderTitle: 'Prime Minister', fromYear: 1960, toYear: 1972 },
		{ leaderName: 'Norman Kirk', leaderTitle: 'Prime Minister', fromYear: 1972, toYear: 1974 },
		{ leaderName: 'Bill Rowling', leaderTitle: 'Prime Minister', fromYear: 1974, toYear: 1975 },
		{ leaderName: 'Robert Muldoon', leaderTitle: 'Prime Minister', fromYear: 1975, toYear: 1984 },
		{ leaderName: 'David Lange', leaderTitle: 'Prime Minister', fromYear: 1984, toYear: 1989 },
		{ leaderName: 'Geoffrey Palmer', leaderTitle: 'Prime Minister', fromYear: 1989, toYear: 1990 },
		{ leaderName: 'Mike Moore', leaderTitle: 'Prime Minister', fromYear: 1990, toYear: 1990 },
		{ leaderName: 'Jim Bolger', leaderTitle: 'Prime Minister', fromYear: 1990, toYear: 1997 },
		{ leaderName: 'Jenny Shipley', leaderTitle: 'Prime Minister', fromYear: 1997, toYear: 1999 },
		{ leaderName: 'Helen Clark', leaderTitle: 'Prime Minister', fromYear: 1999, toYear: 2008 },
		{ leaderName: 'John Key', leaderTitle: 'Prime Minister', fromYear: 2008, toYear: 2016 },
		{ leaderName: 'Bill English', leaderTitle: 'Prime Minister', fromYear: 2016, toYear: 2017 },
		{ leaderName: 'Jacinda Ardern', leaderTitle: 'Prime Minister', fromYear: 2017, toYear: 2023 },
		{ leaderName: 'Chris Hipkins', leaderTitle: 'Prime Minister', fromYear: 2023, toYear: 2023 },
		{ leaderName: 'Christopher Luxon', leaderTitle: 'Prime Minister', fromYear: 2023 }
	],
	PG: [
		{ leaderName: 'Michael Somare', leaderTitle: 'Prime Minister', fromYear: 1975, toYear: 1980 },
		{ leaderName: 'Julius Chan', leaderTitle: 'Prime Minister', fromYear: 1980, toYear: 1982 },
		{ leaderName: 'Michael Somare', leaderTitle: 'Prime Minister', fromYear: 1982, toYear: 1985 },
		{ leaderName: 'Paias Wingti', leaderTitle: 'Prime Minister', fromYear: 1985, toYear: 1988 },
		{ leaderName: 'Rabbie Namaliu', leaderTitle: 'Prime Minister', fromYear: 1988, toYear: 1992 },
		{ leaderName: 'Paias Wingti', leaderTitle: 'Prime Minister', fromYear: 1992, toYear: 1994 },
		{ leaderName: 'Julius Chan', leaderTitle: 'Prime Minister', fromYear: 1994, toYear: 1997 },
		{ leaderName: 'Bill Skate', leaderTitle: 'Prime Minister', fromYear: 1997, toYear: 1999 },
		{ leaderName: 'Mekere Morauta', leaderTitle: 'Prime Minister', fromYear: 1999, toYear: 2002 },
		{ leaderName: 'Michael Somare', leaderTitle: 'Prime Minister', fromYear: 2002, toYear: 2011 },
		{ leaderName: 'Peter O\'Neill', leaderTitle: 'Prime Minister', fromYear: 2011, toYear: 2019 },
		{ leaderName: 'James Marape', leaderTitle: 'Prime Minister', fromYear: 2019 }
	],
	FJ: [
		{ leaderName: 'Kamisese Mara', leaderTitle: 'Prime Minister', fromYear: 1970, toYear: 1992 },
		{ leaderName: 'Sitiveni Rabuka', leaderTitle: 'Prime Minister', fromYear: 1992, toYear: 1999 },
		{ leaderName: 'Mahendra Chaudhry', leaderTitle: 'Prime Minister', fromYear: 1999, toYear: 2000 },
		{ leaderName: 'Laisenia Qarase', leaderTitle: 'Prime Minister', fromYear: 2000, toYear: 2006 },
		{ leaderName: 'Frank Bainimarama', leaderTitle: 'Prime Minister', fromYear: 2007, toYear: 2022 },
		{ leaderName: 'Sitiveni Rabuka', leaderTitle: 'Prime Minister', fromYear: 2022 }
	],
	SB: [
		{ leaderName: 'Peter Kenilorea', leaderTitle: 'Prime Minister', fromYear: 1978, toYear: 1981 },
		{ leaderName: 'Manasseh Sogavare', leaderTitle: 'Prime Minister', fromYear: 2000, toYear: 2001 },
		{ leaderName: 'Manasseh Sogavare', leaderTitle: 'Prime Minister', fromYear: 2006, toYear: 2007 },
		{ leaderName: 'Manasseh Sogavare', leaderTitle: 'Prime Minister', fromYear: 2014, toYear: 2017 },
		{ leaderName: 'Manasseh Sogavare', leaderTitle: 'Prime Minister', fromYear: 2019, toYear: 2024 },
		{ leaderName: 'Jeremiah Manele', leaderTitle: 'Prime Minister', fromYear: 2024 }
	],
	VU: [
		{ leaderName: 'Walter Lini', leaderTitle: 'Prime Minister', fromYear: 1980, toYear: 1991 },
		{ leaderName: 'Charlot Salwai', leaderTitle: 'Prime Minister', fromYear: 2016, toYear: 2020 },
		{ leaderName: 'Bob Loughman', leaderTitle: 'Prime Minister', fromYear: 2020, toYear: 2022 },
		{ leaderName: 'Ishmael Kalsakau', leaderTitle: 'Prime Minister', fromYear: 2022, toYear: 2024 },
		{ leaderName: 'Charlot Salwai', leaderTitle: 'Prime Minister', fromYear: 2024 }
	],
	WS: [
		{ leaderName: 'Malietoa Tanumafili II', leaderTitle: 'O le Ao o le Malo', fromYear: 1962, toYear: 2007 },
		{ leaderName: 'Tuimaleali\'ifano Va\'aleto\'a Sualauvi II', leaderTitle: 'O le Ao o le Malo', fromYear: 2017 }
	],
	TO: [
		{ leaderName: 'Sālote Tupou III', leaderTitle: 'Queen', fromYear: 1918, toYear: 1965 },
		{ leaderName: 'Tāufaʻāhau Tupou IV', leaderTitle: 'King', fromYear: 1965, toYear: 2006 },
		{ leaderName: 'George Tupou V', leaderTitle: 'King', fromYear: 2006, toYear: 2012 },
		{ leaderName: 'Tupou VI', leaderTitle: 'King', fromYear: 2012 }
	],
	KI: [
		{ leaderName: 'Ieremia Tabai', leaderTitle: 'President', fromYear: 1979, toYear: 1991 },
		{ leaderName: 'Teatao Teannaki', leaderTitle: 'President', fromYear: 1991, toYear: 1994 },
		{ leaderName: 'Teburoro Tito', leaderTitle: 'President', fromYear: 1994, toYear: 1998 },
		{ leaderName: 'Teburoro Tito', leaderTitle: 'President', fromYear: 1998, toYear: 2003 },
		{ leaderName: 'Anote Tong', leaderTitle: 'President', fromYear: 2003, toYear: 2016 },
		{ leaderName: 'Taneti Maamau', leaderTitle: 'President', fromYear: 2016 }
	],
	FM: [
		{ leaderName: 'Tosiwo Nakayama', leaderTitle: 'President', fromYear: 1979, toYear: 1987 },
		{ leaderName: 'John Haglelgam', leaderTitle: 'President', fromYear: 1987, toYear: 1991 },
		{ leaderName: 'Bailey Olter', leaderTitle: 'President', fromYear: 1991, toYear: 1997 },
		{ leaderName: 'Leo Falcam', leaderTitle: 'President', fromYear: 1999, toYear: 2003 },
		{ leaderName: 'Joseph Urusemal', leaderTitle: 'President', fromYear: 2003, toYear: 2007 },
		{ leaderName: 'Emanuel Mori', leaderTitle: 'President', fromYear: 2007, toYear: 2015 },
		{ leaderName: 'Peter Christian', leaderTitle: 'President', fromYear: 2015, toYear: 2019 },
		{ leaderName: 'David Panuelo', leaderTitle: 'President', fromYear: 2019, toYear: 2023 },
		{ leaderName: 'Wesley Simina', leaderTitle: 'President', fromYear: 2023 }
	],
	MH: [
		{ leaderName: 'Amata Kabua', leaderTitle: 'President', fromYear: 1979, toYear: 1996 },
		{ leaderName: 'Imata Kabua', leaderTitle: 'President', fromYear: 1997, toYear: 2000 },
		{ leaderName: 'Kessai Note', leaderTitle: 'President', fromYear: 2000, toYear: 2008 },
		{ leaderName: 'Litokwa Tomeing', leaderTitle: 'President', fromYear: 2008, toYear: 2009 },
		{ leaderName: 'Christopher Loeak', leaderTitle: 'President', fromYear: 2012, toYear: 2016 },
		{ leaderName: 'Hilda Heine', leaderTitle: 'President', fromYear: 2016, toYear: 2020 },
		{ leaderName: 'David Kabua', leaderTitle: 'President', fromYear: 2020 }
	],
	PW: [
		{ leaderName: 'Haruo Remeliik', leaderTitle: 'President', fromYear: 1981, toYear: 1985 },
		{ leaderName: 'Lazarus Salii', leaderTitle: 'President', fromYear: 1985, toYear: 1988 },
		{ leaderName: 'Ngiratkel Etpison', leaderTitle: 'President', fromYear: 1989, toYear: 1993 },
		{ leaderName: 'Kuniwo Nakamura', leaderTitle: 'President', fromYear: 1993, toYear: 2001 },
		{ leaderName: 'Tommy Remengesau', leaderTitle: 'President', fromYear: 2001, toYear: 2009 },
		{ leaderName: 'Johnson Toribiong', leaderTitle: 'President', fromYear: 2009, toYear: 2013 },
		{ leaderName: 'Tommy Remengesau', leaderTitle: 'President', fromYear: 2013, toYear: 2021 },
		{ leaderName: 'Surangel Whipps Jr.', leaderTitle: 'President', fromYear: 2021 }
	],
	NR: [
		{ leaderName: 'Hammer DeRoburt', leaderTitle: 'President', fromYear: 1968, toYear: 1989 },
		{ leaderName: 'Kenas Aroi', leaderTitle: 'President', fromYear: 1989, toYear: 1989 },
		{ leaderName: 'Bernard Dowiyogo', leaderTitle: 'President', fromYear: 1976, toYear: 2003 },
		{ leaderName: 'Ludwig Scotty', leaderTitle: 'President', fromYear: 2003, toYear: 2007 },
		{ leaderName: 'Marcus Stephen', leaderTitle: 'President', fromYear: 2007, toYear: 2011 },
		{ leaderName: 'Baron Waqa', leaderTitle: 'President', fromYear: 2013, toYear: 2019 },
		{ leaderName: 'Lionel Aingimea', leaderTitle: 'President', fromYear: 2019, toYear: 2022 },
		{ leaderName: 'Russ Kun', leaderTitle: 'President', fromYear: 2022 }
	],
	TV: [
		{ leaderName: 'Toaripi Lauti', leaderTitle: 'Prime Minister', fromYear: 1978, toYear: 1981 },
		{ leaderName: 'Tomasi Puapua', leaderTitle: 'Prime Minister', fromYear: 1981, toYear: 1989 },
		{ leaderName: 'Bikenibeu Paeniu', leaderTitle: 'Prime Minister', fromYear: 1989, toYear: 1993 },
		{ leaderName: 'Kamuta Latasi', leaderTitle: 'Prime Minister', fromYear: 1993, toYear: 1996 },
		{ leaderName: 'Bikenibeu Paeniu', leaderTitle: 'Prime Minister', fromYear: 1996, toYear: 1999 },
		{ leaderName: 'Ionatana Ionatana', leaderTitle: 'Prime Minister', fromYear: 1999, toYear: 2000 },
		{ leaderName: 'Faimalaga Luka', leaderTitle: 'Prime Minister', fromYear: 2001, toYear: 2002 },
		{ leaderName: 'Saufatu Sopoanga', leaderTitle: 'Prime Minister', fromYear: 2002, toYear: 2006 },
		{ leaderName: 'Apisai Ielemia', leaderTitle: 'Prime Minister', fromYear: 2006, toYear: 2010 },
		{ leaderName: 'Maatia Toafa', leaderTitle: 'Prime Minister', fromYear: 2010, toYear: 2010 },
		{ leaderName: 'Willy Telavi', leaderTitle: 'Prime Minister', fromYear: 2010, toYear: 2013 },
		{ leaderName: 'Enele Sopoaga', leaderTitle: 'Prime Minister', fromYear: 2013, toYear: 2019 },
		{ leaderName: 'Kausea Natano', leaderTitle: 'Prime Minister', fromYear: 2019, toYear: 2023 },
		{ leaderName: 'Feleti Teo', leaderTitle: 'Prime Minister', fromYear: 2024 }
	],
	NC: [
		{ leaderName: 'Jacques Chirac', leaderTitle: 'President', fromYear: 1995, toYear: 2007 },
		{ leaderName: 'Nicolas Sarkozy', leaderTitle: 'President', fromYear: 2007, toYear: 2012 },
		{ leaderName: 'François Hollande', leaderTitle: 'President', fromYear: 2012, toYear: 2017 },
		{ leaderName: 'Emmanuel Macron', leaderTitle: 'President', fromYear: 2017 }
	],
	PF: [
		{ leaderName: 'Jacques Chirac', leaderTitle: 'President', fromYear: 1995, toYear: 2007 },
		{ leaderName: 'Nicolas Sarkozy', leaderTitle: 'President', fromYear: 2007, toYear: 2012 },
		{ leaderName: 'François Hollande', leaderTitle: 'President', fromYear: 2012, toYear: 2017 },
		{ leaderName: 'Emmanuel Macron', leaderTitle: 'President', fromYear: 2017 }
	]
};
