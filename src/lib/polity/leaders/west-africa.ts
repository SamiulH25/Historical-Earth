import type { LeaderTerm } from '../leader-term.js';

/** ISO 3166-1 alpha-2 → leadership terms (West Africa). */
export const WEST_AFRICA_LEADER_TERMS: Record<string, LeaderTerm[]> = {
	SN: [
		{ leaderName: 'Léopold Sédar Senghor', leaderTitle: 'President', fromYear: 1960, toYear: 1980 },
		{ leaderName: 'Abdou Diouf', leaderTitle: 'President', fromYear: 1981, toYear: 2000 },
		{ leaderName: 'Abdoulaye Wade', leaderTitle: 'President', fromYear: 2000, toYear: 2012 },
		{ leaderName: 'Macky Sall', leaderTitle: 'President', fromYear: 2012, toYear: 2024 },
		{ leaderName: 'Bassirou Diomaye Faye', leaderTitle: 'President', fromYear: 2024 }
	],
	GM: [
		{ leaderName: 'Dawda Jawara', leaderTitle: 'President', fromYear: 1970, toYear: 1994 },
		{ leaderName: 'Yahya Jammeh', leaderTitle: 'President', fromYear: 1994, toYear: 2017 },
		{ leaderName: 'Adama Barrow', leaderTitle: 'President', fromYear: 2017 }
	],
	GW: [
		{ leaderName: 'Luís Cabral', leaderTitle: 'President', fromYear: 1974, toYear: 1980 },
		{ leaderName: 'João Bernardo Vieira', leaderTitle: 'President', fromYear: 1980, toYear: 1999 },
		{ leaderName: 'Kumba Ialá', leaderTitle: 'President', fromYear: 2000, toYear: 2003 },
		{ leaderName: 'João Bernardo Vieira', leaderTitle: 'President', fromYear: 2005, toYear: 2009 },
		{ leaderName: 'José Mário Vaz', leaderTitle: 'President', fromYear: 2014, toYear: 2020 },
		{ leaderName: 'Umaro Sissoco Embaló', leaderTitle: 'President', fromYear: 2020 }
	],
	GN: [
		{ leaderName: 'Ahmed Sékou Touré', leaderTitle: 'President', fromYear: 1958, toYear: 1984 },
		{ leaderName: 'Lansana Conté', leaderTitle: 'President', fromYear: 1984, toYear: 2008 },
		{ leaderName: 'Moussa Dadis Camara', leaderTitle: 'President', fromYear: 2008, toYear: 2010 },
		{ leaderName: 'Alpha Condé', leaderTitle: 'President', fromYear: 2010, toYear: 2021 },
		{ leaderName: 'Mamady Doumbouya', leaderTitle: 'President', fromYear: 2021 }
	],
	SL: [
		{ leaderName: 'Milton Margai', leaderTitle: 'Prime Minister', fromYear: 1961, toYear: 1964 },
		{ leaderName: 'Albert Margai', leaderTitle: 'Prime Minister', fromYear: 1964, toYear: 1967 },
		{ leaderName: 'Siaka Stevens', leaderTitle: 'President', fromYear: 1971, toYear: 1985 },
		{ leaderName: 'Joseph Saidu Momoh', leaderTitle: 'President', fromYear: 1985, toYear: 1992 },
		{ leaderName: 'Ahmad Tejan Kabbah', leaderTitle: 'President', fromYear: 1996, toYear: 2007 },
		{ leaderName: 'Ernest Bai Koroma', leaderTitle: 'President', fromYear: 2007, toYear: 2018 },
		{ leaderName: 'Julius Maada Bio', leaderTitle: 'President', fromYear: 2018 }
	],
	LR: [
		{ leaderName: 'William Tubman', leaderTitle: 'President', fromYear: 1944, toYear: 1971 },
		{ leaderName: 'William Tolbert', leaderTitle: 'President', fromYear: 1971, toYear: 1980 },
		{ leaderName: 'Samuel Doe', leaderTitle: 'President', fromYear: 1980, toYear: 1990 },
		{ leaderName: 'Charles Taylor', leaderTitle: 'President', fromYear: 1997, toYear: 2003 },
		{ leaderName: 'Ellen Johnson Sirleaf', leaderTitle: 'President', fromYear: 2006, toYear: 2018 },
		{ leaderName: 'George Weah', leaderTitle: 'President', fromYear: 2018, toYear: 2024 },
		{ leaderName: 'Joseph Boakai', leaderTitle: 'President', fromYear: 2024 }
	],
	CI: [
		{ leaderName: 'Félix Houphouët-Boigny', leaderTitle: 'President', fromYear: 1960, toYear: 1993 },
		{ leaderName: 'Henri Konan Bédié', leaderTitle: 'President', fromYear: 1993, toYear: 1999 },
		{ leaderName: 'Robert Guéï', leaderTitle: 'President', fromYear: 1999, toYear: 2000 },
		{ leaderName: 'Laurent Gbagbo', leaderTitle: 'President', fromYear: 2000, toYear: 2011 },
		{ leaderName: 'Alassane Ouattara', leaderTitle: 'President', fromYear: 2010 }
	],
	GH: [
		{ leaderName: 'Osei Tutu', leaderTitle: 'Asantehene', fromYear: 1701, toYear: 1717 },
		{ leaderName: 'Opoku Ware I', leaderTitle: 'Asantehene', fromYear: 1720, toYear: 1750 },
		{ leaderName: 'Osei Kwadwo', leaderTitle: 'Asantehene', fromYear: 1764, toYear: 1777 },
		{ leaderName: 'Osei Bonsu', leaderTitle: 'Asantehene', fromYear: 1800, toYear: 1824 },
		{ leaderName: 'Kwame Nkrumah', leaderTitle: 'President', fromYear: 1960, toYear: 1966 },
		{ leaderName: 'Joseph Arthur Ankrah', leaderTitle: 'Chairman', fromYear: 1966, toYear: 1969 },
		{ leaderName: 'Edward Akufo-Addo', leaderTitle: 'President', fromYear: 1970, toYear: 1972 },
		{ leaderName: 'Ignatius Kutu Acheampong', leaderTitle: 'Chairman', fromYear: 1972, toYear: 1978 },
		{ leaderName: 'Jerry Rawlings', leaderTitle: 'Chairman', fromYear: 1979, toYear: 1979 },
		{ leaderName: 'Hilla Limann', leaderTitle: 'President', fromYear: 1979, toYear: 1981 },
		{ leaderName: 'Jerry Rawlings', leaderTitle: 'President', fromYear: 1981, toYear: 2001 },
		{ leaderName: 'John Kufuor', leaderTitle: 'President', fromYear: 2001, toYear: 2009 },
		{ leaderName: 'John Atta Mills', leaderTitle: 'President', fromYear: 2009, toYear: 2012 },
		{ leaderName: 'John Mahama', leaderTitle: 'President', fromYear: 2012, toYear: 2017 },
		{ leaderName: 'Nana Akufo-Addo', leaderTitle: 'President', fromYear: 2017, toYear: 2025 },
		{ leaderName: 'John Mahama', leaderTitle: 'President', fromYear: 2025 }
	],
	TG: [
		{ leaderName: 'Sylvanus Olympio', leaderTitle: 'President', fromYear: 1960, toYear: 1963 },
		{ leaderName: 'Nicolas Grunitzky', leaderTitle: 'President', fromYear: 1963, toYear: 1967 },
		{ leaderName: 'Gnassingbé Eyadéma', leaderTitle: 'President', fromYear: 1967, toYear: 2005 },
		{ leaderName: 'Faure Gnassingbé', leaderTitle: 'President', fromYear: 2005 }
	],
	BJ: [
		{ leaderName: 'Hubert Maga', leaderTitle: 'President', fromYear: 1960, toYear: 1963 },
		{ leaderName: 'Christophe Soglo', leaderTitle: 'President', fromYear: 1963, toYear: 1963 },
		{ leaderName: 'Sourou-Migan Apithy', leaderTitle: 'President', fromYear: 1964, toYear: 1965 },
		{ leaderName: 'Mathieu Kérékou', leaderTitle: 'President', fromYear: 1972, toYear: 1991 },
		{ leaderName: 'Nicéphore Soglo', leaderTitle: 'President', fromYear: 1991, toYear: 1996 },
		{ leaderName: 'Mathieu Kérékou', leaderTitle: 'President', fromYear: 1996, toYear: 2006 },
		{ leaderName: 'Yayi Boni', leaderTitle: 'President', fromYear: 2006, toYear: 2016 },
		{ leaderName: 'Patrice Talon', leaderTitle: 'President', fromYear: 2016 }
	],
	NG: [
		{ leaderName: 'Ewuare', leaderTitle: 'Oba', fromYear: 1440, toYear: 1473 },
		{ leaderName: 'Esigie', leaderTitle: 'Oba', fromYear: 1504, toYear: 1550 },
		{ leaderName: 'Alafin Abiodun', leaderTitle: 'Alafin', fromYear: 1770, toYear: 1789 },
		{ leaderName: 'Usman dan Fodio', leaderTitle: 'Caliph', fromYear: 1804, toYear: 1817 },
		{ leaderName: 'Muhammad Bello', leaderTitle: 'Caliph', fromYear: 1817, toYear: 1837 },
		{ leaderName: 'Nnamdi Azikiwe', leaderTitle: 'Governor-General', fromYear: 1960, toYear: 1963 },
		{ leaderName: 'Nnamdi Azikiwe', leaderTitle: 'President', fromYear: 1963, toYear: 1966 },
		{ leaderName: 'Yakubu Gowon', leaderTitle: 'Head of State', fromYear: 1966, toYear: 1975 },
		{ leaderName: 'Murtala Mohammed', leaderTitle: 'Head of State', fromYear: 1975, toYear: 1976 },
		{ leaderName: 'Olusegun Obasanjo', leaderTitle: 'Head of State', fromYear: 1976, toYear: 1979 },
		{ leaderName: 'Shehu Shagari', leaderTitle: 'President', fromYear: 1979, toYear: 1983 },
		{ leaderName: 'Muhammadu Buhari', leaderTitle: 'Head of State', fromYear: 1983, toYear: 1985 },
		{ leaderName: 'Ibrahim Babangida', leaderTitle: 'President', fromYear: 1985, toYear: 1993 },
		{ leaderName: 'Sani Abacha', leaderTitle: 'Head of State', fromYear: 1993, toYear: 1998 },
		{ leaderName: 'Abdulsalami Abubakar', leaderTitle: 'Head of State', fromYear: 1998, toYear: 1999 },
		{ leaderName: 'Olusegun Obasanjo', leaderTitle: 'President', fromYear: 1999, toYear: 2007 },
		{ leaderName: 'Umaru Yar\'Adua', leaderTitle: 'President', fromYear: 2007, toYear: 2010 },
		{ leaderName: 'Goodluck Jonathan', leaderTitle: 'President', fromYear: 2010, toYear: 2015 },
		{ leaderName: 'Muhammadu Buhari', leaderTitle: 'President', fromYear: 2015, toYear: 2023 },
		{ leaderName: 'Bola Tinubu', leaderTitle: 'President', fromYear: 2023 }
	],
	NE: [
		{ leaderName: 'Hamani Diori', leaderTitle: 'President', fromYear: 1960, toYear: 1974 },
		{ leaderName: 'Seyni Kountché', leaderTitle: 'President', fromYear: 1974, toYear: 1987 },
		{ leaderName: 'Ali Saibou', leaderTitle: 'President', fromYear: 1987, toYear: 1993 },
		{ leaderName: 'Mahamane Ousmane', leaderTitle: 'President', fromYear: 1993, toYear: 1996 },
		{ leaderName: 'Ibrahim Baré Maïnassara', leaderTitle: 'President', fromYear: 1996, toYear: 1999 },
		{ leaderName: 'Mamadou Tandja', leaderTitle: 'President', fromYear: 1999, toYear: 2010 },
		{ leaderName: 'Salou Djibo', leaderTitle: 'President', fromYear: 2010, toYear: 2011 },
		{ leaderName: 'Mahamadou Issoufou', leaderTitle: 'President', fromYear: 2011, toYear: 2021 },
		{ leaderName: 'Mohamed Bazoum', leaderTitle: 'President', fromYear: 2021, toYear: 2023 },
		{ leaderName: 'Abdourahamane Tchiani', leaderTitle: 'President', fromYear: 2023 }
	],
	BF: [
		{ leaderName: 'Maurice Yaméogo', leaderTitle: 'President', fromYear: 1960, toYear: 1966 },
		{ leaderName: 'Sangoulé Lamizana', leaderTitle: 'President', fromYear: 1966, toYear: 1980 },
		{ leaderName: 'Saye Zerbo', leaderTitle: 'President', fromYear: 1980, toYear: 1982 },
		{ leaderName: 'Jean-Baptiste Ouédraogo', leaderTitle: 'President', fromYear: 1982, toYear: 1983 },
		{ leaderName: 'Thomas Sankara', leaderTitle: 'President', fromYear: 1983, toYear: 1987 },
		{ leaderName: 'Blaise Compaoré', leaderTitle: 'President', fromYear: 1987, toYear: 2014 },
		{ leaderName: 'Roch Marc Christian Kaboré', leaderTitle: 'President', fromYear: 2015, toYear: 2022 },
		{ leaderName: 'Paul-Henri Sandaogo Damiba', leaderTitle: 'President', fromYear: 2022, toYear: 2022 },
		{ leaderName: 'Ibrahim Traoré', leaderTitle: 'President', fromYear: 2022 }
	],
	ML: [
		{ leaderName: 'Sundiata Keita', leaderTitle: 'Mansa', fromYear: 1235, toYear: 1255 },
		{ leaderName: 'Mansa Musa', leaderTitle: 'Mansa', fromYear: 1312, toYear: 1337 },
		{ leaderName: 'Sulayman', leaderTitle: 'Mansa', fromYear: 1341, toYear: 1360 },
		{ leaderName: 'Sunni Ali', leaderTitle: 'Emperor', fromYear: 1464, toYear: 1492 },
		{ leaderName: 'Askia Mohammad I', leaderTitle: 'Emperor', fromYear: 1493, toYear: 1528 },
		{ leaderName: 'Samori Ture', leaderTitle: 'Emperor', fromYear: 1878, toYear: 1898 },
		{ leaderName: 'Modibo Keïta', leaderTitle: 'President', fromYear: 1960, toYear: 1968 },
		{ leaderName: 'Moussa Traoré', leaderTitle: 'President', fromYear: 1968, toYear: 1991 },
		{ leaderName: 'Alpha Oumar Konaré', leaderTitle: 'President', fromYear: 1992, toYear: 2002 },
		{ leaderName: 'Amadou Toumani Touré', leaderTitle: 'President', fromYear: 2002, toYear: 2012 },
		{ leaderName: 'Ibrahim Boubacar Keïta', leaderTitle: 'President', fromYear: 2013, toYear: 2020 },
		{ leaderName: 'Assimi Goïta', leaderTitle: 'President', fromYear: 2021 }
	],
	CV: [
		{ leaderName: 'Aristides Pereira', leaderTitle: 'President', fromYear: 1975, toYear: 1991 },
		{ leaderName: 'António Mascarenhas Monteiro', leaderTitle: 'President', fromYear: 1991, toYear: 2001 },
		{ leaderName: 'Pedro Pires', leaderTitle: 'President', fromYear: 2001, toYear: 2011 },
		{ leaderName: 'Jorge Carlos Fonseca', leaderTitle: 'President', fromYear: 2011, toYear: 2021 },
		{ leaderName: 'José Maria Neves', leaderTitle: 'President', fromYear: 2021 }
	]
};
