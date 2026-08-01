/**
 * Curated head-of-state / head-of-government by ISO 3166-1 alpha-2 and year.
 * Shared by the data build pipeline and runtime border labels.
 */

import { ANDEAN_SOUTHERN_CONE_LEADER_TERMS } from './leaders/andean-southern-cone.js';
import { BRAZIL_LEADER_TERMS } from './leaders/brazil.js';
import { BRITISH_ISLES_LEADER_TERMS } from './leaders/british-isles.js';
import { CHINA_TAIWAN_MONGOLIA_LEADER_TERMS } from './leaders/china-taiwan-mongolia.js';
import { EAST_AFRICA_HORN_LEADER_TERMS } from './leaders/east-africa-horn.js';
import { EASTERN_EUROPE_LEADER_TERMS } from './leaders/eastern-europe.js';
import { JAPAN_KOREA_LEADER_TERMS } from './leaders/japan-korea.js';
import { MIDDLE_EAST_LEADER_TERMS } from './leaders/middle-east.js';
import { NORDICS_BALTICS_LEADER_TERMS } from './leaders/nordics-baltics.js';
import { NORTH_AFRICA_LEADER_TERMS } from './leaders/north-africa.js';
import { OCEANIA_PACIFIC_LEADER_TERMS } from './leaders/oceania-pacific.js';
import { RUSSIA_CAUCASUS_LEADER_TERMS } from './leaders/russia-caucasus.js';
import { SA_LEADER_TERMS } from './leaders/south-asia.js';
import { SOUTHERN_AFRICA_LEADER_TERMS } from './leaders/southern-africa.js';
import { WEST_AFRICA_LEADER_TERMS } from './leaders/west-africa.js';
import { SOUTH_AMERICA_NORTH_LEADER_TERMS } from './leaders/south-america-north.js';
import { SOUTHEAST_ASIA_LEADER_TERMS } from './leaders/southeast-asia.js';
import { WESTERN_EUROPE_LEADER_TERMS } from './leaders/western-europe.js';
import { POLITY_LEADER_TERMS } from './leaders/polity-overrides.js';
import type { LeaderTerm } from './leader-term.js';

export type { LeaderTerm } from './leader-term.js';

/** ISO 3166-1 alpha-2 → leadership terms (North America focus). */
const NA_LEADER_TERMS: Record<string, LeaderTerm[]> = {
	US: [
		{ leaderName: 'George Washington', leaderTitle: 'President', fromYear: 1789, toYear: 1797 },
		{ leaderName: 'John Adams', leaderTitle: 'President', fromYear: 1797, toYear: 1801 },
		{ leaderName: 'Thomas Jefferson', leaderTitle: 'President', fromYear: 1801, toYear: 1809 },
		{ leaderName: 'James Madison', leaderTitle: 'President', fromYear: 1809, toYear: 1817 },
		{ leaderName: 'James Monroe', leaderTitle: 'President', fromYear: 1817, toYear: 1825 },
		{ leaderName: 'John Quincy Adams', leaderTitle: 'President', fromYear: 1825, toYear: 1829 },
		{ leaderName: 'Andrew Jackson', leaderTitle: 'President', fromYear: 1829, toYear: 1837 },
		{ leaderName: 'Martin Van Buren', leaderTitle: 'President', fromYear: 1837, toYear: 1841 },
		{ leaderName: 'William Henry Harrison', leaderTitle: 'President', fromYear: 1841, toYear: 1841 },
		{ leaderName: 'John Tyler', leaderTitle: 'President', fromYear: 1841, toYear: 1845 },
		{ leaderName: 'James K. Polk', leaderTitle: 'President', fromYear: 1845, toYear: 1849 },
		{ leaderName: 'Zachary Taylor', leaderTitle: 'President', fromYear: 1849, toYear: 1850 },
		{ leaderName: 'Millard Fillmore', leaderTitle: 'President', fromYear: 1850, toYear: 1853 },
		{ leaderName: 'Franklin Pierce', leaderTitle: 'President', fromYear: 1853, toYear: 1857 },
		{ leaderName: 'James Buchanan', leaderTitle: 'President', fromYear: 1857, toYear: 1861 },
		{ leaderName: 'Abraham Lincoln', leaderTitle: 'President', fromYear: 1861, toYear: 1865 },
		{ leaderName: 'Andrew Johnson', leaderTitle: 'President', fromYear: 1866, toYear: 1869 },
		{ leaderName: 'Ulysses S. Grant', leaderTitle: 'President', fromYear: 1869, toYear: 1877 },
		{ leaderName: 'Rutherford B. Hayes', leaderTitle: 'President', fromYear: 1877, toYear: 1881 },
		{ leaderName: 'James A. Garfield', leaderTitle: 'President', fromYear: 1881, toYear: 1881 },
		{ leaderName: 'Chester A. Arthur', leaderTitle: 'President', fromYear: 1881, toYear: 1885 },
		{ leaderName: 'Grover Cleveland', leaderTitle: 'President', fromYear: 1885, toYear: 1889 },
		{ leaderName: 'Benjamin Harrison', leaderTitle: 'President', fromYear: 1889, toYear: 1893 },
		{ leaderName: 'Grover Cleveland', leaderTitle: 'President', fromYear: 1893, toYear: 1897 },
		{ leaderName: 'William McKinley', leaderTitle: 'President', fromYear: 1897, toYear: 1901 },
		{ leaderName: 'Theodore Roosevelt', leaderTitle: 'President', fromYear: 1901, toYear: 1909 },
		{ leaderName: 'William Howard Taft', leaderTitle: 'President', fromYear: 1909, toYear: 1913 },
		{ leaderName: 'Woodrow Wilson', leaderTitle: 'President', fromYear: 1913, toYear: 1921 },
		{ leaderName: 'Warren G. Harding', leaderTitle: 'President', fromYear: 1921, toYear: 1923 },
		{ leaderName: 'Calvin Coolidge', leaderTitle: 'President', fromYear: 1923, toYear: 1929 },
		{ leaderName: 'Herbert Hoover', leaderTitle: 'President', fromYear: 1929, toYear: 1933 },
		{ leaderName: 'Franklin D. Roosevelt', leaderTitle: 'President', fromYear: 1933, toYear: 1945 },
		{ leaderName: 'Harry S. Truman', leaderTitle: 'President', fromYear: 1945, toYear: 1953 },
		{ leaderName: 'Dwight D. Eisenhower', leaderTitle: 'President', fromYear: 1953, toYear: 1961 },
		{ leaderName: 'John F. Kennedy', leaderTitle: 'President', fromYear: 1961, toYear: 1963 },
		{ leaderName: 'Lyndon B. Johnson', leaderTitle: 'President', fromYear: 1963, toYear: 1969 },
		{ leaderName: 'Richard Nixon', leaderTitle: 'President', fromYear: 1969, toYear: 1974 },
		{ leaderName: 'Gerald Ford', leaderTitle: 'President', fromYear: 1974, toYear: 1977 },
		{ leaderName: 'Jimmy Carter', leaderTitle: 'President', fromYear: 1977, toYear: 1981 },
		{ leaderName: 'Ronald Reagan', leaderTitle: 'President', fromYear: 1981, toYear: 1989 },
		{ leaderName: 'George H. W. Bush', leaderTitle: 'President', fromYear: 1989, toYear: 1993 },
		{ leaderName: 'Bill Clinton', leaderTitle: 'President', fromYear: 1993, toYear: 2000 },
		{ leaderName: 'George W. Bush', leaderTitle: 'President', fromYear: 2001, toYear: 2008 },
		{ leaderName: 'Barack Obama', leaderTitle: 'President', fromYear: 2009, toYear: 2016 },
		{ leaderName: 'Donald Trump', leaderTitle: 'President', fromYear: 2017, toYear: 2020 },
		{ leaderName: 'Joe Biden', leaderTitle: 'President', fromYear: 2021, toYear: 2024 },
		{ leaderName: 'Donald Trump', leaderTitle: 'President', fromYear: 2025 }
	],
	CSA: [
		{ leaderName: 'Jefferson Davis', leaderTitle: 'President', fromYear: 1861, toYear: 1865 }
	],
	CA: [
		{ leaderName: 'John A. Macdonald', leaderTitle: 'Prime Minister', fromYear: 1867, toYear: 1873 },
		{ leaderName: 'Alexander Mackenzie', leaderTitle: 'Prime Minister', fromYear: 1873, toYear: 1878 },
		{ leaderName: 'John A. Macdonald', leaderTitle: 'Prime Minister', fromYear: 1878, toYear: 1891 },
		{ leaderName: 'Wilfrid Laurier', leaderTitle: 'Prime Minister', fromYear: 1896, toYear: 1911 },
		{ leaderName: 'Robert Borden', leaderTitle: 'Prime Minister', fromYear: 1911, toYear: 1920 },
		{ leaderName: 'William Lyon Mackenzie King', leaderTitle: 'Prime Minister', fromYear: 1921, toYear: 1926 },
		{ leaderName: 'Richard Bennett', leaderTitle: 'Prime Minister', fromYear: 1930, toYear: 1935 },
		{ leaderName: 'William Lyon Mackenzie King', leaderTitle: 'Prime Minister', fromYear: 1935, toYear: 1948 },
		{ leaderName: 'Louis St. Laurent', leaderTitle: 'Prime Minister', fromYear: 1948, toYear: 1957 },
		{ leaderName: 'John Diefenbaker', leaderTitle: 'Prime Minister', fromYear: 1957, toYear: 1963 },
		{ leaderName: 'Lester B. Pearson', leaderTitle: 'Prime Minister', fromYear: 1963, toYear: 1968 },
		{ leaderName: 'Pierre Trudeau', leaderTitle: 'Prime Minister', fromYear: 1968, toYear: 1979 },
		{ leaderName: 'Joe Clark', leaderTitle: 'Prime Minister', fromYear: 1979, toYear: 1980 },
		{ leaderName: 'Pierre Trudeau', leaderTitle: 'Prime Minister', fromYear: 1980, toYear: 1984 },
		{ leaderName: 'Brian Mulroney', leaderTitle: 'Prime Minister', fromYear: 1984, toYear: 1993 },
		{ leaderName: 'Jean Chrétien', leaderTitle: 'Prime Minister', fromYear: 1993, toYear: 2003 },
		{ leaderName: 'Paul Martin', leaderTitle: 'Prime Minister', fromYear: 2004, toYear: 2006 },
		{ leaderName: 'Stephen Harper', leaderTitle: 'Prime Minister', fromYear: 2006, toYear: 2015 },
		{ leaderName: 'Justin Trudeau', leaderTitle: 'Prime Minister', fromYear: 2015, toYear: 2024 },
		{ leaderName: 'Mark Carney', leaderTitle: 'Prime Minister', fromYear: 2025 }
	],
	MX: [
		{ leaderName: 'Guadalupe Victoria', leaderTitle: 'President', fromYear: 1824, toYear: 1829 },
		{ leaderName: 'Antonio López de Santa Anna', leaderTitle: 'President', fromYear: 1833, toYear: 1855 },
		{ leaderName: 'Benito Juárez', leaderTitle: 'President', fromYear: 1858, toYear: 1872 },
		{ leaderName: 'Porfirio Díaz', leaderTitle: 'President', fromYear: 1876, toYear: 1911 },
		{ leaderName: 'Francisco I. Madero', leaderTitle: 'President', fromYear: 1911, toYear: 1913 },
		{ leaderName: 'Venustiano Carranza', leaderTitle: 'President', fromYear: 1917, toYear: 1920 },
		{ leaderName: 'Lázaro Cárdenas', leaderTitle: 'President', fromYear: 1934, toYear: 1940 },
		{ leaderName: 'Miguel Alemán', leaderTitle: 'President', fromYear: 1946, toYear: 1952 },
		{ leaderName: 'Adolfo López Mateos', leaderTitle: 'President', fromYear: 1958, toYear: 1964 },
		{ leaderName: 'Gustavo Díaz Ordaz', leaderTitle: 'President', fromYear: 1964, toYear: 1970 },
		{ leaderName: 'Luis Echeverría', leaderTitle: 'President', fromYear: 1970, toYear: 1976 },
		{ leaderName: 'José López Portillo', leaderTitle: 'President', fromYear: 1976, toYear: 1982 },
		{ leaderName: 'Miguel de la Madrid', leaderTitle: 'President', fromYear: 1982, toYear: 1988 },
		{ leaderName: 'Carlos Salinas', leaderTitle: 'President', fromYear: 1988, toYear: 1994 },
		{ leaderName: 'Ernesto Zedillo', leaderTitle: 'President', fromYear: 1994, toYear: 2000 },
		{ leaderName: 'Vicente Fox', leaderTitle: 'President', fromYear: 2001, toYear: 2006 },
		{ leaderName: 'Felipe Calderón', leaderTitle: 'President', fromYear: 2007, toYear: 2012 },
		{ leaderName: 'Enrique Peña Nieto', leaderTitle: 'President', fromYear: 2013, toYear: 2018 },
		{ leaderName: 'Andrés Manuel López Obrador', leaderTitle: 'President', fromYear: 2019, toYear: 2024 },
		{ leaderName: 'Claudia Sheinbaum', leaderTitle: 'President', fromYear: 2024 }
	],
	CU: [
		{ leaderName: 'Fidel Castro', leaderTitle: 'President', fromYear: 1976, toYear: 2008 },
		{ leaderName: 'Raúl Castro', leaderTitle: 'President', fromYear: 2008, toYear: 2018 },
		{ leaderName: 'Miguel Díaz-Canel', leaderTitle: 'President', fromYear: 2019 }
	],
	GT: [
		{ leaderName: 'Alfonso Portillo', leaderTitle: 'President', fromYear: 2000, toYear: 2004 },
		{ leaderName: 'Óscar Berger', leaderTitle: 'President', fromYear: 2004, toYear: 2008 },
		{ leaderName: 'Álvaro Colom', leaderTitle: 'President', fromYear: 2008, toYear: 2012 },
		{ leaderName: 'Otto Pérez Molina', leaderTitle: 'President', fromYear: 2012, toYear: 2015 },
		{ leaderName: 'Alejandro Giammattei', leaderTitle: 'President', fromYear: 2020 }
	],
	BZ: [
		{ leaderName: 'Said Musa', leaderTitle: 'Prime Minister', fromYear: 1998, toYear: 2008 },
		{ leaderName: 'Dean Barrow', leaderTitle: 'Prime Minister', fromYear: 2008, toYear: 2020 },
		{ leaderName: 'Johnny Briceño', leaderTitle: 'Prime Minister', fromYear: 2020 }
	],
	HN: [
		{ leaderName: 'Carlos Flores', leaderTitle: 'President', fromYear: 1998, toYear: 2002 },
		{ leaderName: 'Ricardo Maduro', leaderTitle: 'President', fromYear: 2002, toYear: 2006 },
		{ leaderName: 'Manuel Zelaya', leaderTitle: 'President', fromYear: 2006, toYear: 2009 },
		{ leaderName: 'Porfirio Lobo', leaderTitle: 'President', fromYear: 2010, toYear: 2014 },
		{ leaderName: 'Juan Orlando Hernández', leaderTitle: 'President', fromYear: 2014, toYear: 2022 },
		{ leaderName: 'Xiomara Castro', leaderTitle: 'President', fromYear: 2022 }
	],
	NI: [
		{ leaderName: 'Arnoldo Alemán', leaderTitle: 'President', fromYear: 1997, toYear: 2002 },
		{ leaderName: 'Enrique Bolaños', leaderTitle: 'President', fromYear: 2002, toYear: 2007 },
		{ leaderName: 'Daniel Ortega', leaderTitle: 'President', fromYear: 2007 }
	],
	CR: [
		{ leaderName: 'Miguel Ángel Rodríguez', leaderTitle: 'President', fromYear: 1998, toYear: 2002 },
		{ leaderName: 'Abel Pacheco', leaderTitle: 'President', fromYear: 2002, toYear: 2006 },
		{ leaderName: 'Óscar Arias', leaderTitle: 'President', fromYear: 2006, toYear: 2010 },
		{ leaderName: 'Laura Chinchilla', leaderTitle: 'President', fromYear: 2010, toYear: 2014 },
		{ leaderName: 'Luis Guillermo Solís', leaderTitle: 'President', fromYear: 2014, toYear: 2018 },
		{ leaderName: 'Carlos Alvarado', leaderTitle: 'President', fromYear: 2018, toYear: 2022 },
		{ leaderName: 'Rodrigo Chaves', leaderTitle: 'President', fromYear: 2022 }
	],
	PA: [
		{ leaderName: 'Mireya Moscoso', leaderTitle: 'President', fromYear: 1999, toYear: 2004 },
		{ leaderName: 'Martín Torrijos', leaderTitle: 'President', fromYear: 2004, toYear: 2009 },
		{ leaderName: 'Ricardo Martinelli', leaderTitle: 'President', fromYear: 2009, toYear: 2014 },
		{ leaderName: 'Juan Carlos Varela', leaderTitle: 'President', fromYear: 2014, toYear: 2019 },
		{ leaderName: 'Laurentino Cortizo', leaderTitle: 'President', fromYear: 2019, toYear: 2024 },
		{ leaderName: 'José Raúl Mulino', leaderTitle: 'President', fromYear: 2024 }
	],
	HT: [
		{ leaderName: 'René Préval', leaderTitle: 'President', fromYear: 1996, toYear: 2001 },
		{ leaderName: 'Jean-Bertrand Aristide', leaderTitle: 'President', fromYear: 2001, toYear: 2004 },
		{ leaderName: 'Boniface Alexandre', leaderTitle: 'President', fromYear: 2004, toYear: 2006 },
		{ leaderName: 'René Préval', leaderTitle: 'President', fromYear: 2006, toYear: 2011 },
		{ leaderName: 'Michel Martelly', leaderTitle: 'President', fromYear: 2011, toYear: 2016 },
		{ leaderName: 'Jovenel Moïse', leaderTitle: 'President', fromYear: 2017, toYear: 2021 }
	],
	DO: [
		{ leaderName: 'Hipólito Mejía', leaderTitle: 'President', fromYear: 2000, toYear: 2004 },
		{ leaderName: 'Leonel Fernández', leaderTitle: 'President', fromYear: 2004, toYear: 2012 },
		{ leaderName: 'Danilo Medina', leaderTitle: 'President', fromYear: 2012, toYear: 2020 },
		{ leaderName: 'Luis Abinader', leaderTitle: 'President', fromYear: 2020 }
	],
	JM: [
		{ leaderName: 'P. J. Patterson', leaderTitle: 'Prime Minister', fromYear: 1992, toYear: 2006 },
		{ leaderName: 'Portia Simpson-Miller', leaderTitle: 'Prime Minister', fromYear: 2006, toYear: 2007 },
		{ leaderName: 'Bruce Golding', leaderTitle: 'Prime Minister', fromYear: 2007, toYear: 2011 },
		{ leaderName: 'Andrew Holness', leaderTitle: 'Prime Minister', fromYear: 2016 }
	],
	TT: [
		{ leaderName: 'Basdeo Panday', leaderTitle: 'Prime Minister', fromYear: 1995, toYear: 2001 },
		{ leaderName: 'Patrick Manning', leaderTitle: 'Prime Minister', fromYear: 2001, toYear: 2010 },
		{ leaderName: 'Kamla Persad-Bissessar', leaderTitle: 'Prime Minister', fromYear: 2010, toYear: 2015 },
		{ leaderName: 'Keith Rowley', leaderTitle: 'Prime Minister', fromYear: 2015 }
	],
	BS: [
		{ leaderName: 'Hubert Ingraham', leaderTitle: 'Prime Minister', fromYear: 1992, toYear: 2002 },
		{ leaderName: 'Perry Christie', leaderTitle: 'Prime Minister', fromYear: 2002, toYear: 2017 },
		{ leaderName: 'Hubert Minnis', leaderTitle: 'Prime Minister', fromYear: 2017, toYear: 2021 },
		{ leaderName: 'Philip Davis', leaderTitle: 'Prime Minister', fromYear: 2021 }
	],
	AG: [
		{ leaderName: 'Lester Bird', leaderTitle: 'Prime Minister', fromYear: 1994, toYear: 2004 },
		{ leaderName: 'Baldwin Spencer', leaderTitle: 'Prime Minister', fromYear: 2004, toYear: 2014 },
		{ leaderName: 'Gaston Browne', leaderTitle: 'Prime Minister', fromYear: 2014 }
	],
	BB: [
		{ leaderName: 'Owen Arthur', leaderTitle: 'Prime Minister', fromYear: 1994, toYear: 2008 },
		{ leaderName: 'David Thompson', leaderTitle: 'Prime Minister', fromYear: 2008, toYear: 2010 },
		{ leaderName: 'Freundel Stuart', leaderTitle: 'Prime Minister', fromYear: 2010, toYear: 2018 },
		{ leaderName: 'Mia Mottley', leaderTitle: 'Prime Minister', fromYear: 2018 }
	],
	GD: [
		{ leaderName: 'Keith Mitchell', leaderTitle: 'Prime Minister', fromYear: 1995, toYear: 2008 },
		{ leaderName: 'Tillman Thomas', leaderTitle: 'Prime Minister', fromYear: 2008, toYear: 2013 },
		{ leaderName: 'Keith Mitchell', leaderTitle: 'Prime Minister', fromYear: 2013 }
	],
	KN: [
		{ leaderName: 'Denzil Douglas', leaderTitle: 'Prime Minister', fromYear: 1995, toYear: 2015 },
		{ leaderName: 'Timothy Harris', leaderTitle: 'Prime Minister', fromYear: 2015, toYear: 2022 },
		{ leaderName: 'Terrance Drew', leaderTitle: 'Prime Minister', fromYear: 2022 }
	],
	LC: [
		{ leaderName: 'Kenny Anthony', leaderTitle: 'Prime Minister', fromYear: 1997, toYear: 2006 },
		{ leaderName: 'Stephenson King', leaderTitle: 'Prime Minister', fromYear: 2007, toYear: 2011 },
		{ leaderName: 'Kenny Anthony', leaderTitle: 'Prime Minister', fromYear: 2011, toYear: 2016 },
		{ leaderName: 'Allen Chastanet', leaderTitle: 'Prime Minister', fromYear: 2016, toYear: 2021 },
		{ leaderName: 'Philip J. Pierre', leaderTitle: 'Prime Minister', fromYear: 2021 }
	],
	VC: [
		{ leaderName: 'Ralph Gonsalves', leaderTitle: 'Prime Minister', fromYear: 2001 }
	],
	DM: [
		{ leaderName: 'Roosevelt Skerrit', leaderTitle: 'Prime Minister', fromYear: 2004 }
	],
	GL: [
		{ leaderName: 'Jonathan Motzfeldt', leaderTitle: 'Prime Minister', fromYear: 1997, toYear: 2001 },
		{ leaderName: 'Hans Enoksen', leaderTitle: 'Prime Minister', fromYear: 2002, toYear: 2009 },
		{ leaderName: 'Kuupik Kleist', leaderTitle: 'Prime Minister', fromYear: 2009, toYear: 2013 },
		{ leaderName: 'Aleqa Hammond', leaderTitle: 'Prime Minister', fromYear: 2013, toYear: 2014 },
		{ leaderName: 'Kim Kielsen', leaderTitle: 'Prime Minister', fromYear: 2014, toYear: 2021 },
		{ leaderName: 'Múte Bourup Egede', leaderTitle: 'Prime Minister', fromYear: 2021 }
	],
	PR: [
		{ leaderName: 'Pedro Rosselló', leaderTitle: 'Governor', fromYear: 1993, toYear: 2001 },
		{ leaderName: 'Sila Calderón', leaderTitle: 'Governor', fromYear: 2001, toYear: 2005 },
		{ leaderName: 'Aníbal Acevedo Vilá', leaderTitle: 'Governor', fromYear: 2005, toYear: 2009 },
		{ leaderName: 'Luis Fortuño', leaderTitle: 'Governor', fromYear: 2009, toYear: 2013 },
		{ leaderName: 'Alejandro García Padilla', leaderTitle: 'Governor', fromYear: 2013, toYear: 2017 },
		{ leaderName: 'Ricardo Rosselló', leaderTitle: 'Governor', fromYear: 2017, toYear: 2019 },
		{ leaderName: 'Wanda Vázquez', leaderTitle: 'Governor', fromYear: 2019, toYear: 2021 },
		{ leaderName: 'Pedro Pierluisi', leaderTitle: 'Governor', fromYear: 2021 }
	],
	VI: [
		{ leaderName: 'Charles Turnbull', leaderTitle: 'Governor', fromYear: 1995, toYear: 2007 },
		{ leaderName: 'John de Jongh', leaderTitle: 'Governor', fromYear: 2007, toYear: 2015 },
		{ leaderName: 'Kenneth Mapp', leaderTitle: 'Governor', fromYear: 2015, toYear: 2019 },
		{ leaderName: 'Albert Bryan', leaderTitle: 'Governor', fromYear: 2019 }
	],
	AI: [
		{ leaderName: 'Elizabeth II', leaderTitle: 'Queen', fromYear: 1952, toYear: 2022 },
		{ leaderName: 'Charles III', leaderTitle: 'King', fromYear: 2022 }
	],
	BM: [
		{ leaderName: 'Elizabeth II', leaderTitle: 'Queen', fromYear: 1952, toYear: 2022 },
		{ leaderName: 'Charles III', leaderTitle: 'King', fromYear: 2022 }
	],
	KY: [
		{ leaderName: 'Elizabeth II', leaderTitle: 'Queen', fromYear: 1952, toYear: 2022 },
		{ leaderName: 'Charles III', leaderTitle: 'King', fromYear: 2022 }
	],
	VG: [
		{ leaderName: 'Elizabeth II', leaderTitle: 'Queen', fromYear: 1952, toYear: 2022 },
		{ leaderName: 'Charles III', leaderTitle: 'King', fromYear: 2022 }
	],
	TC: [
		{ leaderName: 'Elizabeth II', leaderTitle: 'Queen', fromYear: 1952, toYear: 2022 },
		{ leaderName: 'Charles III', leaderTitle: 'King', fromYear: 2022 }
	],
	MS: [
		{ leaderName: 'Elizabeth II', leaderTitle: 'Queen', fromYear: 1952, toYear: 2022 },
		{ leaderName: 'Charles III', leaderTitle: 'King', fromYear: 2022 }
	],
	AW: [
		{ leaderName: 'Beatrix', leaderTitle: 'Queen', fromYear: 1980, toYear: 2013 },
		{ leaderName: 'Willem-Alexander', leaderTitle: 'King', fromYear: 2013 }
	],
	CW: [
		{ leaderName: 'Beatrix', leaderTitle: 'Queen', fromYear: 1980, toYear: 2013 },
		{ leaderName: 'Willem-Alexander', leaderTitle: 'King', fromYear: 2013 }
	],
	SX: [
		{ leaderName: 'Beatrix', leaderTitle: 'Queen', fromYear: 1980, toYear: 2013 },
		{ leaderName: 'Willem-Alexander', leaderTitle: 'King', fromYear: 2013 }
	],
	BQ: [
		{ leaderName: 'Beatrix', leaderTitle: 'Queen', fromYear: 1980, toYear: 2013 },
		{ leaderName: 'Willem-Alexander', leaderTitle: 'King', fromYear: 2013 }
	],
	PM: [
		{ leaderName: 'Jacques Chirac', leaderTitle: 'President', fromYear: 1995, toYear: 2007 },
		{ leaderName: 'Nicolas Sarkozy', leaderTitle: 'President', fromYear: 2007, toYear: 2012 },
		{ leaderName: 'François Hollande', leaderTitle: 'President', fromYear: 2012, toYear: 2017 },
		{ leaderName: 'Emmanuel Macron', leaderTitle: 'President', fromYear: 2017 }
	],
	MF: [
		{ leaderName: 'Jacques Chirac', leaderTitle: 'President', fromYear: 1995, toYear: 2007 },
		{ leaderName: 'Nicolas Sarkozy', leaderTitle: 'President', fromYear: 2007, toYear: 2012 },
		{ leaderName: 'François Hollande', leaderTitle: 'President', fromYear: 2012, toYear: 2017 },
		{ leaderName: 'Emmanuel Macron', leaderTitle: 'President', fromYear: 2017 }
	],
	BL: [
		{ leaderName: 'Jacques Chirac', leaderTitle: 'President', fromYear: 1995, toYear: 2007 },
		{ leaderName: 'Nicolas Sarkozy', leaderTitle: 'President', fromYear: 2007, toYear: 2012 },
		{ leaderName: 'François Hollande', leaderTitle: 'President', fromYear: 2012, toYear: 2017 },
		{ leaderName: 'Emmanuel Macron', leaderTitle: 'President', fromYear: 2017 }
	],
	GP: [
		{ leaderName: 'Jacques Chirac', leaderTitle: 'President', fromYear: 1995, toYear: 2007 },
		{ leaderName: 'Nicolas Sarkozy', leaderTitle: 'President', fromYear: 2007, toYear: 2012 },
		{ leaderName: 'François Hollande', leaderTitle: 'President', fromYear: 2012, toYear: 2017 },
		{ leaderName: 'Emmanuel Macron', leaderTitle: 'President', fromYear: 2017 }
	],
	MQ: [
		{ leaderName: 'Jacques Chirac', leaderTitle: 'President', fromYear: 1995, toYear: 2007 },
		{ leaderName: 'Nicolas Sarkozy', leaderTitle: 'President', fromYear: 2007, toYear: 2012 },
		{ leaderName: 'François Hollande', leaderTitle: 'President', fromYear: 2012, toYear: 2017 },
		{ leaderName: 'Emmanuel Macron', leaderTitle: 'President', fromYear: 2017 }
	]
};

const LEADER_TERMS: Record<string, LeaderTerm[]> = {
	...NA_LEADER_TERMS,
	...ANDEAN_SOUTHERN_CONE_LEADER_TERMS,
	...BRAZIL_LEADER_TERMS,
	...BRITISH_ISLES_LEADER_TERMS,
	...CHINA_TAIWAN_MONGOLIA_LEADER_TERMS,
	...EAST_AFRICA_HORN_LEADER_TERMS,
	...EASTERN_EUROPE_LEADER_TERMS,
	...JAPAN_KOREA_LEADER_TERMS,
	...MIDDLE_EAST_LEADER_TERMS,
	...NORDICS_BALTICS_LEADER_TERMS,
	...NORTH_AFRICA_LEADER_TERMS,
	...OCEANIA_PACIFIC_LEADER_TERMS,
	...RUSSIA_CAUCASUS_LEADER_TERMS,
	...SA_LEADER_TERMS,
	...SOUTH_AMERICA_NORTH_LEADER_TERMS,
	...SOUTHERN_AFRICA_LEADER_TERMS,
	...WEST_AFRICA_LEADER_TERMS,
	...WESTERN_EUROPE_LEADER_TERMS,
	...SOUTHEAST_ASIA_LEADER_TERMS
};

export interface LeaderInfo {
	leaderName: string;
	leaderTitle: string;
}

export function getLeaderYearFromDate(isoDate: string): number {
	return Number(isoDate.slice(0, 4));
}

export function getLeaderForYear(countryCode: string, year: number): LeaderInfo | undefined {
	const code = countryCode.trim().toUpperCase();
	const terms = LEADER_TERMS[code];
	if (!terms?.length) return undefined;

	// Prefer the latest matching term when handover years overlap.
	for (const term of [...terms].sort((a, b) => b.fromYear - a.fromYear)) {
		if (year >= term.fromYear && (term.toYear === undefined || year <= term.toYear)) {
			return { leaderName: term.leaderName, leaderTitle: term.leaderTitle };
		}
	}

	return undefined;
}

export function getLeaderForPolity(polityName: string, year: number): LeaderInfo | undefined {
	const terms = POLITY_LEADER_TERMS[polityName.trim()];
	if (!terms?.length) return undefined;

	for (const term of [...terms].sort((a, b) => b.fromYear - a.fromYear)) {
		if (year >= term.fromYear && (term.toYear === undefined || year <= term.toYear)) {
			return { leaderName: term.leaderName, leaderTitle: term.leaderTitle };
		}
	}

	return undefined;
}

export function resolveLeader(
	polityName: string,
	countryCode: string | undefined,
	year: number
): LeaderInfo | undefined {
	return getLeaderForPolity(polityName, year) ?? (countryCode ? getLeaderForYear(countryCode, year) : undefined);
}
