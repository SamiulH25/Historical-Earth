import type { LeaderTerm } from '../leader-term.js';

/** ISO 3166-1 alpha-2 → leadership terms (Southeast Asia). */
export const SOUTHEAST_ASIA_LEADER_TERMS: Record<string, LeaderTerm[]> = {
	TH: [
		{ leaderName: 'Chulalongkorn', leaderTitle: 'King', fromYear: 1868, toYear: 1910 },
		{ leaderName: 'Vajiravudh', leaderTitle: 'King', fromYear: 1910, toYear: 1925 },
		{ leaderName: 'Prajadhipok', leaderTitle: 'King', fromYear: 1925, toYear: 1935 },
		{ leaderName: 'Plaek Phibunsongkhram', leaderTitle: 'Prime Minister', fromYear: 1938, toYear: 1944 },
		{ leaderName: 'Plaek Phibunsongkhram', leaderTitle: 'Prime Minister', fromYear: 1948, toYear: 1957 },
		{ leaderName: 'Bhumibol Adulyadej', leaderTitle: 'King', fromYear: 1946, toYear: 2016 },
		{ leaderName: 'Maha Vajiralongkorn', leaderTitle: 'King', fromYear: 2016 }
	],
	VN: [
		{ leaderName: 'Ho Chi Minh', leaderTitle: 'President', fromYear: 1945, toYear: 1969 },
		{ leaderName: 'Ton Duc Thang', leaderTitle: 'President', fromYear: 1969, toYear: 1980 },
		{ leaderName: 'Le Duan', leaderTitle: 'General Secretary', fromYear: 1960, toYear: 1986 },
		{ leaderName: 'Vo Chi Cong', leaderTitle: 'President', fromYear: 1987, toYear: 1992 },
		{ leaderName: 'Le Duc Anh', leaderTitle: 'President', fromYear: 1992, toYear: 1997 },
		{ leaderName: 'Tran Duc Luong', leaderTitle: 'President', fromYear: 1997, toYear: 2006 },
		{ leaderName: 'Nguyen Minh Triet', leaderTitle: 'President', fromYear: 2006, toYear: 2011 },
		{ leaderName: 'Truong Tan Sang', leaderTitle: 'President', fromYear: 2011, toYear: 2016 },
		{ leaderName: 'Tran Dai Quang', leaderTitle: 'President', fromYear: 2016, toYear: 2018 },
		{ leaderName: 'Nguyen Phu Trong', leaderTitle: 'General Secretary', fromYear: 2011, toYear: 2024 },
		{ leaderName: 'To Lam', leaderTitle: 'President', fromYear: 2024 }
	],
	ID: [
		{ leaderName: 'Sukarno', leaderTitle: 'President', fromYear: 1945, toYear: 1967 },
		{ leaderName: 'Suharto', leaderTitle: 'President', fromYear: 1967, toYear: 1998 },
		{ leaderName: 'B. J. Habibie', leaderTitle: 'President', fromYear: 1998, toYear: 1999 },
		{ leaderName: 'Abdurrahman Wahid', leaderTitle: 'President', fromYear: 1999, toYear: 2001 },
		{ leaderName: 'Megawati Sukarnoputri', leaderTitle: 'President', fromYear: 2001, toYear: 2004 },
		{ leaderName: 'Susilo Bambang Yudhoyono', leaderTitle: 'President', fromYear: 2004, toYear: 2014 },
		{ leaderName: 'Joko Widodo', leaderTitle: 'President', fromYear: 2014, toYear: 2024 },
		{ leaderName: 'Prabowo Subianto', leaderTitle: 'President', fromYear: 2024 }
	],
	PH: [
		{ leaderName: 'Manuel L. Quezon', leaderTitle: 'President', fromYear: 1935, toYear: 1944 },
		{ leaderName: 'Sergio Osmeña', leaderTitle: 'President', fromYear: 1944, toYear: 1946 },
		{ leaderName: 'Manuel Roxas', leaderTitle: 'President', fromYear: 1946, toYear: 1948 },
		{ leaderName: 'Elpidio Quirino', leaderTitle: 'President', fromYear: 1948, toYear: 1953 },
		{ leaderName: 'Ramon Magsaysay', leaderTitle: 'President', fromYear: 1953, toYear: 1957 },
		{ leaderName: 'Carlos P. Garcia', leaderTitle: 'President', fromYear: 1957, toYear: 1961 },
		{ leaderName: 'Diosdado Macapagal', leaderTitle: 'President', fromYear: 1961, toYear: 1965 },
		{ leaderName: 'Ferdinand Marcos', leaderTitle: 'President', fromYear: 1965, toYear: 1986 },
		{ leaderName: 'Corazon Aquino', leaderTitle: 'President', fromYear: 1986, toYear: 1992 },
		{ leaderName: 'Fidel V. Ramos', leaderTitle: 'President', fromYear: 1992, toYear: 1998 },
		{ leaderName: 'Joseph Estrada', leaderTitle: 'President', fromYear: 1998, toYear: 2001 },
		{ leaderName: 'Gloria Macapagal Arroyo', leaderTitle: 'President', fromYear: 2001, toYear: 2010 },
		{ leaderName: 'Benigno Aquino III', leaderTitle: 'President', fromYear: 2010, toYear: 2016 },
		{ leaderName: 'Rodrigo Duterte', leaderTitle: 'President', fromYear: 2016, toYear: 2022 },
		{ leaderName: 'Bongbong Marcos', leaderTitle: 'President', fromYear: 2022 }
	],
	MY: [
		{ leaderName: 'Tunku Abdul Rahman', leaderTitle: 'Prime Minister', fromYear: 1957, toYear: 1970 },
		{ leaderName: 'Abdul Razak Hussein', leaderTitle: 'Prime Minister', fromYear: 1970, toYear: 1976 },
		{ leaderName: 'Hussein Onn', leaderTitle: 'Prime Minister', fromYear: 1976, toYear: 1981 },
		{ leaderName: 'Mahathir Mohamad', leaderTitle: 'Prime Minister', fromYear: 1981, toYear: 2003 },
		{ leaderName: 'Abdullah Ahmad Badawi', leaderTitle: 'Prime Minister', fromYear: 2003, toYear: 2009 },
		{ leaderName: 'Najib Razak', leaderTitle: 'Prime Minister', fromYear: 2009, toYear: 2018 },
		{ leaderName: 'Mahathir Mohamad', leaderTitle: 'Prime Minister', fromYear: 2018, toYear: 2020 },
		{ leaderName: 'Muhyiddin Yassin', leaderTitle: 'Prime Minister', fromYear: 2020, toYear: 2021 },
		{ leaderName: 'Ismail Sabri Yaakob', leaderTitle: 'Prime Minister', fromYear: 2021, toYear: 2022 },
		{ leaderName: 'Anwar Ibrahim', leaderTitle: 'Prime Minister', fromYear: 2022 }
	],
	MM: [
		{ leaderName: 'Aung San', leaderTitle: 'Premier', fromYear: 1947, toYear: 1947 },
		{ leaderName: 'U Nu', leaderTitle: 'Prime Minister', fromYear: 1948, toYear: 1958 },
		{ leaderName: 'Ne Win', leaderTitle: 'Chairman', fromYear: 1962, toYear: 1988 },
		{ leaderName: 'Than Shwe', leaderTitle: 'Chairman', fromYear: 1992, toYear: 2011 },
		{ leaderName: 'Thein Sein', leaderTitle: 'President', fromYear: 2011, toYear: 2016 },
		{ leaderName: 'Htin Kyaw', leaderTitle: 'President', fromYear: 2016, toYear: 2018 },
		{ leaderName: 'Win Myint', leaderTitle: 'President', fromYear: 2018, toYear: 2021 },
		{ leaderName: 'Min Aung Hlaing', leaderTitle: 'Chairman', fromYear: 2021 }
	],
	SG: [
		{ leaderName: 'Lee Kuan Yew', leaderTitle: 'Prime Minister', fromYear: 1959, toYear: 1990 },
		{ leaderName: 'Goh Chok Tong', leaderTitle: 'Prime Minister', fromYear: 1990, toYear: 2004 },
		{ leaderName: 'Lee Hsien Loong', leaderTitle: 'Prime Minister', fromYear: 2004, toYear: 2024 },
		{ leaderName: 'Lawrence Wong', leaderTitle: 'Prime Minister', fromYear: 2024 }
	],
	KH: [
		{ leaderName: 'Norodom Sihanouk', leaderTitle: 'King', fromYear: 1941, toYear: 1955 },
		{ leaderName: 'Norodom Sihanouk', leaderTitle: 'Head of State', fromYear: 1960, toYear: 1970 },
		{ leaderName: 'Lon Nol', leaderTitle: 'President', fromYear: 1970, toYear: 1975 },
		{ leaderName: 'Pol Pot', leaderTitle: 'Prime Minister', fromYear: 1976, toYear: 1979 },
		{ leaderName: 'Hun Sen', leaderTitle: 'Prime Minister', fromYear: 1985 }
	],
	LA: [
		{ leaderName: 'Souphanouvong', leaderTitle: 'President', fromYear: 1975, toYear: 1991 },
		{ leaderName: 'Kaysone Phomvihane', leaderTitle: 'President', fromYear: 1991, toYear: 1992 },
		{ leaderName: 'Khamtai Siphandon', leaderTitle: 'President', fromYear: 1998, toYear: 2006 },
		{ leaderName: 'Choummaly Sayasone', leaderTitle: 'President', fromYear: 2006, toYear: 2016 },
		{ leaderName: 'Bounnhang Vorachith', leaderTitle: 'President', fromYear: 2016, toYear: 2021 },
		{ leaderName: 'Thongloun Sisoulith', leaderTitle: 'President', fromYear: 2021 }
	]
};
