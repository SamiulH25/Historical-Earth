import type { LeaderTerm } from '../leader-term.js';

/** ISO 3166-1 alpha-2 → leadership terms (China, Taiwan & Mongolia). */
export const CHINA_TAIWAN_MONGOLIA_LEADER_TERMS: Record<string, LeaderTerm[]> = {
	CN: [
		// Ming dynasty (1368–1644)
		{ leaderName: 'Wanli', leaderTitle: 'Emperor', fromYear: 1572, toYear: 1620 },
		{ leaderName: 'Taichang', leaderTitle: 'Emperor', fromYear: 1620, toYear: 1620 },
		{ leaderName: 'Tianqi', leaderTitle: 'Emperor', fromYear: 1620, toYear: 1627 },
		{ leaderName: 'Chongzhen', leaderTitle: 'Emperor', fromYear: 1627, toYear: 1644 },
		// Qing dynasty
		{ leaderName: 'Shunzhi', leaderTitle: 'Emperor', fromYear: 1644, toYear: 1661 },
		{ leaderName: 'Kangxi', leaderTitle: 'Emperor', fromYear: 1661, toYear: 1722 },
		{ leaderName: 'Yongzheng', leaderTitle: 'Emperor', fromYear: 1722, toYear: 1735 },
		{ leaderName: 'Qianlong', leaderTitle: 'Emperor', fromYear: 1735, toYear: 1796 },
		{ leaderName: 'Jiaqing', leaderTitle: 'Emperor', fromYear: 1796, toYear: 1820 },
		{ leaderName: 'Daoguang', leaderTitle: 'Emperor', fromYear: 1820, toYear: 1850 },
		{ leaderName: 'Xianfeng', leaderTitle: 'Emperor', fromYear: 1850, toYear: 1861 },
		{ leaderName: 'Tongzhi', leaderTitle: 'Emperor', fromYear: 1861, toYear: 1875 },
		{ leaderName: 'Guangxu', leaderTitle: 'Emperor', fromYear: 1875, toYear: 1908 },
		{ leaderName: 'Puyi', leaderTitle: 'Emperor', fromYear: 1908, toYear: 1912 },
		// Republic of China (mainland)
		{ leaderName: 'Sun Yat-sen', leaderTitle: 'President', fromYear: 1912, toYear: 1912 },
		{ leaderName: 'Yuan Shikai', leaderTitle: 'President', fromYear: 1912, toYear: 1916 },
		{ leaderName: 'Chiang Kai-shek', leaderTitle: 'President', fromYear: 1928, toYear: 1949 },
		// People's Republic of China
		{ leaderName: 'Mao Zedong', leaderTitle: 'Chairman', fromYear: 1949, toYear: 1976 },
		{ leaderName: 'Hua Guofeng', leaderTitle: 'Chairman', fromYear: 1976, toYear: 1978 },
		{ leaderName: 'Deng Xiaoping', leaderTitle: 'Paramount Leader', fromYear: 1978, toYear: 1989 },
		{ leaderName: 'Jiang Zemin', leaderTitle: 'General Secretary', fromYear: 1989, toYear: 2002 },
		{ leaderName: 'Hu Jintao', leaderTitle: 'General Secretary', fromYear: 2002, toYear: 2012 },
		{ leaderName: 'Xi Jinping', leaderTitle: 'General Secretary', fromYear: 2012 }
	],
	TW: [
		{ leaderName: 'Chiang Kai-shek', leaderTitle: 'President', fromYear: 1949, toYear: 1975 },
		{ leaderName: 'Yen Chia-kan', leaderTitle: 'President', fromYear: 1975, toYear: 1978 },
		{ leaderName: 'Chiang Ching-kuo', leaderTitle: 'President', fromYear: 1978, toYear: 1988 },
		{ leaderName: 'Lee Teng-hui', leaderTitle: 'President', fromYear: 1988, toYear: 2000 },
		{ leaderName: 'Chen Shui-bian', leaderTitle: 'President', fromYear: 2000, toYear: 2008 },
		{ leaderName: 'Ma Ying-jeou', leaderTitle: 'President', fromYear: 2008, toYear: 2016 },
		{ leaderName: 'Tsai Ing-wen', leaderTitle: 'President', fromYear: 2016, toYear: 2024 },
		{ leaderName: 'Lai Ching-te', leaderTitle: 'President', fromYear: 2024 }
	],
	MN: [
		{ leaderName: 'Bogd Khan', leaderTitle: 'Khan', fromYear: 1911, toYear: 1924 },
		{ leaderName: 'Choibalsan', leaderTitle: 'General Secretary', fromYear: 1928, toYear: 1952 },
		{ leaderName: 'Yumjaagiin Tsedenbal', leaderTitle: 'General Secretary', fromYear: 1952, toYear: 1984 },
		{ leaderName: 'Jambyn Batmönkh', leaderTitle: 'General Secretary', fromYear: 1984, toYear: 1990 },
		{ leaderName: 'Punsalmaagiin Ochirbat', leaderTitle: 'President', fromYear: 1990, toYear: 1997 },
		{ leaderName: 'Natsagiin Bagabandi', leaderTitle: 'President', fromYear: 1997, toYear: 2005 },
		{ leaderName: 'Nambaryn Enkhbayar', leaderTitle: 'President', fromYear: 2005, toYear: 2009 },
		{ leaderName: 'Tsakhiagiin Elbegdorj', leaderTitle: 'President', fromYear: 2009, toYear: 2017 },
		{ leaderName: 'Khaltmaagiin Battulga', leaderTitle: 'President', fromYear: 2017, toYear: 2021 },
		{ leaderName: 'Ukhnaagiin Khürelsükh', leaderTitle: 'President', fromYear: 2021 }
	],
	HK: [
		{ leaderName: 'Chris Patten', leaderTitle: 'Governor', fromYear: 1992, toYear: 1997 },
		{ leaderName: 'Tung Chee-hwa', leaderTitle: 'Chief Executive', fromYear: 1997, toYear: 2005 },
		{ leaderName: 'Donald Tsang', leaderTitle: 'Chief Executive', fromYear: 2005, toYear: 2012 },
		{ leaderName: 'Leung Chun-ying', leaderTitle: 'Chief Executive', fromYear: 2012, toYear: 2017 },
		{ leaderName: 'Carrie Lam', leaderTitle: 'Chief Executive', fromYear: 2017, toYear: 2022 },
		{ leaderName: 'John Lee', leaderTitle: 'Chief Executive', fromYear: 2022 }
	],
	MO: [
		{ leaderName: 'Vasco Rocha Vieira', leaderTitle: 'Governor', fromYear: 1991, toYear: 1999 },
		{ leaderName: 'Edmund Ho', leaderTitle: 'Chief Executive', fromYear: 1999, toYear: 2009 },
		{ leaderName: 'Fernando Chui', leaderTitle: 'Chief Executive', fromYear: 2009, toYear: 2019 },
		{ leaderName: 'Ho Iat Seng', leaderTitle: 'Chief Executive', fromYear: 2019 }
	]
};
