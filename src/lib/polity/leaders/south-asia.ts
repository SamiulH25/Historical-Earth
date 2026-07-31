import type { LeaderTerm } from '../leader-term.js';

/** ISO 3166-1 alpha-2 → leadership terms (South Asia). */
export const SA_LEADER_TERMS: Record<string, LeaderTerm[]> = {
	IN: [
		{ leaderName: 'Jawaharlal Nehru', leaderTitle: 'Prime Minister', fromYear: 1947, toYear: 1964 },
		{ leaderName: 'Gulzarilal Nanda', leaderTitle: 'Prime Minister', fromYear: 1964, toYear: 1964 },
		{ leaderName: 'Lal Bahadur Shastri', leaderTitle: 'Prime Minister', fromYear: 1964, toYear: 1966 },
		{ leaderName: 'Indira Gandhi', leaderTitle: 'Prime Minister', fromYear: 1966, toYear: 1977 },
		{ leaderName: 'Morarji Desai', leaderTitle: 'Prime Minister', fromYear: 1977, toYear: 1979 },
		{ leaderName: 'Charan Singh', leaderTitle: 'Prime Minister', fromYear: 1979, toYear: 1980 },
		{ leaderName: 'Indira Gandhi', leaderTitle: 'Prime Minister', fromYear: 1980, toYear: 1984 },
		{ leaderName: 'Rajiv Gandhi', leaderTitle: 'Prime Minister', fromYear: 1984, toYear: 1989 },
		{ leaderName: 'V. P. Singh', leaderTitle: 'Prime Minister', fromYear: 1989, toYear: 1990 },
		{ leaderName: 'Chandra Shekhar', leaderTitle: 'Prime Minister', fromYear: 1990, toYear: 1991 },
		{ leaderName: 'P. V. Narasimha Rao', leaderTitle: 'Prime Minister', fromYear: 1991, toYear: 1996 },
		{ leaderName: 'Atal Bihari Vajpayee', leaderTitle: 'Prime Minister', fromYear: 1996, toYear: 1996 },
		{ leaderName: 'H. D. Deve Gowda', leaderTitle: 'Prime Minister', fromYear: 1996, toYear: 1997 },
		{ leaderName: 'I. K. Gujral', leaderTitle: 'Prime Minister', fromYear: 1997, toYear: 1998 },
		{ leaderName: 'Atal Bihari Vajpayee', leaderTitle: 'Prime Minister', fromYear: 1998, toYear: 2004 },
		{ leaderName: 'Manmohan Singh', leaderTitle: 'Prime Minister', fromYear: 2004, toYear: 2014 },
		{ leaderName: 'Narendra Modi', leaderTitle: 'Prime Minister', fromYear: 2014 }
	],
	PK: [
		{ leaderName: 'Muhammad Ali Jinnah', leaderTitle: 'Governor-General', fromYear: 1947, toYear: 1948 },
		{ leaderName: 'Liaquat Ali Khan', leaderTitle: 'Prime Minister', fromYear: 1947, toYear: 1951 },
		{ leaderName: 'Khawaja Nazimuddin', leaderTitle: 'Prime Minister', fromYear: 1951, toYear: 1953 },
		{ leaderName: 'Muhammad Ali Bogra', leaderTitle: 'Prime Minister', fromYear: 1953, toYear: 1955 },
		{ leaderName: 'Chaudhry Muhammad Ali', leaderTitle: 'Prime Minister', fromYear: 1955, toYear: 1956 },
		{ leaderName: 'Huseyn Shaheed Suhrawardy', leaderTitle: 'Prime Minister', fromYear: 1956, toYear: 1957 },
		{ leaderName: 'Ibrahim Ismail Chundrigar', leaderTitle: 'Prime Minister', fromYear: 1957, toYear: 1957 },
		{ leaderName: 'Feroz Khan Noon', leaderTitle: 'Prime Minister', fromYear: 1957, toYear: 1958 },
		{ leaderName: 'Ayub Khan', leaderTitle: 'President', fromYear: 1958, toYear: 1969 },
		{ leaderName: 'Yahya Khan', leaderTitle: 'President', fromYear: 1969, toYear: 1971 },
		{ leaderName: 'Zulfikar Ali Bhutto', leaderTitle: 'Prime Minister', fromYear: 1973, toYear: 1977 },
		{ leaderName: 'Muhammad Zia-ul-Haq', leaderTitle: 'President', fromYear: 1977, toYear: 1988 },
		{ leaderName: 'Benazir Bhutto', leaderTitle: 'Prime Minister', fromYear: 1988, toYear: 1990 },
		{ leaderName: 'Nawaz Sharif', leaderTitle: 'Prime Minister', fromYear: 1990, toYear: 1993 },
		{ leaderName: 'Benazir Bhutto', leaderTitle: 'Prime Minister', fromYear: 1993, toYear: 1996 },
		{ leaderName: 'Nawaz Sharif', leaderTitle: 'Prime Minister', fromYear: 1997, toYear: 1999 },
		{ leaderName: 'Pervez Musharraf', leaderTitle: 'President', fromYear: 1999, toYear: 2008 },
		{ leaderName: 'Yousaf Raza Gillani', leaderTitle: 'Prime Minister', fromYear: 2008, toYear: 2012 },
		{ leaderName: 'Raja Pervaiz Ashraf', leaderTitle: 'Prime Minister', fromYear: 2012, toYear: 2013 },
		{ leaderName: 'Nawaz Sharif', leaderTitle: 'Prime Minister', fromYear: 2013, toYear: 2017 },
		{ leaderName: 'Shahid Khaqan Abbasi', leaderTitle: 'Prime Minister', fromYear: 2017, toYear: 2018 },
		{ leaderName: 'Imran Khan', leaderTitle: 'Prime Minister', fromYear: 2018, toYear: 2022 },
		{ leaderName: 'Shehbaz Sharif', leaderTitle: 'Prime Minister', fromYear: 2022 }
	],
	BD: [
		{ leaderName: 'Sheikh Mujibur Rahman', leaderTitle: 'Prime Minister', fromYear: 1972, toYear: 1975 },
		{ leaderName: 'Khondaker Mostaq Ahmad', leaderTitle: 'President', fromYear: 1975, toYear: 1975 },
		{ leaderName: 'Ziaur Rahman', leaderTitle: 'President', fromYear: 1977, toYear: 1981 },
		{ leaderName: 'Abdus Sattar', leaderTitle: 'President', fromYear: 1981, toYear: 1982 },
		{ leaderName: 'Hussain Muhammad Ershad', leaderTitle: 'President', fromYear: 1982, toYear: 1990 },
		{ leaderName: 'Khaleda Zia', leaderTitle: 'Prime Minister', fromYear: 1991, toYear: 1996 },
		{ leaderName: 'Sheikh Hasina', leaderTitle: 'Prime Minister', fromYear: 1996, toYear: 2001 },
		{ leaderName: 'Khaleda Zia', leaderTitle: 'Prime Minister', fromYear: 2001, toYear: 2006 },
		{ leaderName: 'Fakhruddin Ahmed', leaderTitle: 'Chief Adviser', fromYear: 2007, toYear: 2008 },
		{ leaderName: 'Sheikh Hasina', leaderTitle: 'Prime Minister', fromYear: 2009, toYear: 2024 },
		{ leaderName: 'Muhammad Yunus', leaderTitle: 'Chief Adviser', fromYear: 2024 }
	],
	AF: [
		{ leaderName: 'Mohammed Zahir Shah', leaderTitle: 'King', fromYear: 1933, toYear: 1973 },
		{ leaderName: 'Mohammad Daoud Khan', leaderTitle: 'President', fromYear: 1973, toYear: 1978 },
		{ leaderName: 'Nur Muhammad Taraki', leaderTitle: 'General Secretary', fromYear: 1978, toYear: 1979 },
		{ leaderName: 'Hafizullah Amin', leaderTitle: 'General Secretary', fromYear: 1979, toYear: 1979 },
		{ leaderName: 'Babrak Karmal', leaderTitle: 'General Secretary', fromYear: 1979, toYear: 1986 },
		{ leaderName: 'Mohammad Najibullah', leaderTitle: 'President', fromYear: 1987, toYear: 1992 },
		{ leaderName: 'Burhanuddin Rabbani', leaderTitle: 'President', fromYear: 1992, toYear: 1996 },
		{ leaderName: 'Mullah Omar', leaderTitle: 'Emir', fromYear: 1996, toYear: 2001 },
		{ leaderName: 'Hamid Karzai', leaderTitle: 'President', fromYear: 2001, toYear: 2014 },
		{ leaderName: 'Ashraf Ghani', leaderTitle: 'President', fromYear: 2014, toYear: 2021 },
		{ leaderName: 'Hibatullah Akhundzada', leaderTitle: 'Emir', fromYear: 2021 }
	],
	LK: [
		{ leaderName: 'William Gopallawa', leaderTitle: 'President', fromYear: 1972, toYear: 1978 },
		{ leaderName: 'J. R. Jayewardene', leaderTitle: 'President', fromYear: 1978, toYear: 1989 },
		{ leaderName: 'Ranasinghe Premadasa', leaderTitle: 'President', fromYear: 1989, toYear: 1993 },
		{ leaderName: 'Dingiri Banda Wijetunga', leaderTitle: 'President', fromYear: 1993, toYear: 1994 },
		{ leaderName: 'Chandrika Kumaratunga', leaderTitle: 'President', fromYear: 1994, toYear: 2005 },
		{ leaderName: 'Mahinda Rajapaksa', leaderTitle: 'President', fromYear: 2005, toYear: 2015 },
		{ leaderName: 'Maithripala Sirisena', leaderTitle: 'President', fromYear: 2015, toYear: 2019 },
		{ leaderName: 'Gotabaya Rajapaksa', leaderTitle: 'President', fromYear: 2019, toYear: 2022 },
		{ leaderName: 'Ranil Wickremesinghe', leaderTitle: 'President', fromYear: 2022, toYear: 2024 },
		{ leaderName: 'Anura Kumara Dissanayake', leaderTitle: 'President', fromYear: 2024 }
	],
	NP: [
		{ leaderName: 'Tribhuvan', leaderTitle: 'King', fromYear: 1911, toYear: 1955 },
		{ leaderName: 'Mahendra', leaderTitle: 'King', fromYear: 1955, toYear: 1972 },
		{ leaderName: 'Birendra', leaderTitle: 'King', fromYear: 1972, toYear: 2001 },
		{ leaderName: 'Gyanendra', leaderTitle: 'King', fromYear: 2001, toYear: 2008 },
		{ leaderName: 'Ram Baran Yadav', leaderTitle: 'President', fromYear: 2008, toYear: 2015 },
		{ leaderName: 'Bidya Devi Bhandari', leaderTitle: 'President', fromYear: 2015, toYear: 2023 },
		{ leaderName: 'Ram Chandra Poudel', leaderTitle: 'President', fromYear: 2023 }
	],
	BT: [
		{ leaderName: 'Ugyen Wangchuck', leaderTitle: 'King', fromYear: 1907, toYear: 1926 },
		{ leaderName: 'Jigme Wangchuck', leaderTitle: 'King', fromYear: 1926, toYear: 1952 },
		{ leaderName: 'Jigme Dorji Wangchuck', leaderTitle: 'King', fromYear: 1952, toYear: 1972 },
		{ leaderName: 'Jigme Singye Wangchuck', leaderTitle: 'King', fromYear: 1972, toYear: 2006 },
		{ leaderName: 'Jigme Khesar Namgyel Wangchuck', leaderTitle: 'King', fromYear: 2006 }
	],
	MV: [
		{ leaderName: 'Mohamed Amin Didi', leaderTitle: 'President', fromYear: 1953, toYear: 1954 },
		{ leaderName: 'Ibrahim Nasir', leaderTitle: 'President', fromYear: 1968, toYear: 1978 },
		{ leaderName: 'Maumoon Abdul Gayoom', leaderTitle: 'President', fromYear: 1978, toYear: 2008 },
		{ leaderName: 'Mohamed Nasheed', leaderTitle: 'President', fromYear: 2008, toYear: 2012 },
		{ leaderName: 'Abdulla Yameen', leaderTitle: 'President', fromYear: 2013, toYear: 2018 },
		{ leaderName: 'Ibrahim Mohamed Solih', leaderTitle: 'President', fromYear: 2018, toYear: 2023 },
		{ leaderName: 'Mohamed Muizzu', leaderTitle: 'President', fromYear: 2023 }
	]
};
