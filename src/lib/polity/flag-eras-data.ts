export interface FlagEra {
	flagId: string;
	fromYear: number;
	toYear?: number;
}

/** Country code → ordered flag eras (newest first for lookup). */
export const FLAG_ERA_RULES: Record<string, FlagEra[]> = {
	RU: [
		{ flagId: 'ru', fromYear: 1992 },
		{ flagId: 'su', fromYear: 1922, toYear: 1991 },
		{ flagId: 'ru-empire', fromYear: 1547, toYear: 1921 }
	],
	DE: [
		{ flagId: 'de', fromYear: 1990 },
		{ flagId: 'de-west', fromYear: 1949, toYear: 1989 },
		{ flagId: 'de-ww2', fromYear: 1933, toYear: 1945 },
		{ flagId: 'de', fromYear: 1919, toYear: 1932 },
		{ flagId: 'de-empire', fromYear: 1871, toYear: 1918 }
	],
	DD: [
		{ flagId: 'de-ddr', fromYear: 1949, toYear: 1990 },
		{ flagId: 'de-east', fromYear: 1946, toYear: 1948 }
	],
	CN: [
		{ flagId: 'cn', fromYear: 1949 },
		{ flagId: 'cn-roc', fromYear: 1912, toYear: 1948 },
		{ flagId: 'cn-qing', fromYear: 1644, toYear: 1911 },
		{ flagId: 'cn-ming', fromYear: 1368, toYear: 1643 }
	],
	JP: [
		{ flagId: 'jp', fromYear: 1999 },
		{ flagId: 'jp', fromYear: 1870, toYear: 1998 },
		{ flagId: 'jp-mon', fromYear: 660, toYear: 1869 }
	],
	KR: [
		{ flagId: 'kr', fromYear: 1948 },
		{ flagId: 'kr-joseon', fromYear: 1392, toYear: 1910 }
	],
	TH: [
		{ flagId: 'th', fromYear: 1917 },
		{ flagId: 'th-kingdom', fromYear: 1238, toYear: 1916 }
	],
	IN: [
		{ flagId: 'in', fromYear: 1947 },
		{ flagId: 'in-british', fromYear: 1858, toYear: 1946 },
		{ flagId: 'in-mughal', fromYear: 1526, toYear: 1857 }
	],
	YU: [{ flagId: 'yu', fromYear: 1918, toYear: 2002 }],
	CS: [{ flagId: 'cs', fromYear: 1918, toYear: 1992 }],
	AT: [
		{ flagId: 'at', fromYear: 1918 },
		{ flagId: 'at-austria-hungary', fromYear: 1867, toYear: 1918 },
		{ flagId: 'at-empire', fromYear: 1804, toYear: 1866 }
	],
	TR: [
		{ flagId: 'tr', fromYear: 1923 },
		{ flagId: 'tr-ottoman', fromYear: 1299, toYear: 1922 }
	],
	IT: [
		{ flagId: 'it', fromYear: 1946 },
		{ flagId: 'it-fascist', fromYear: 1922, toYear: 1943 },
		{ flagId: 'it-kingdom', fromYear: 1861, toYear: 1945 }
	],
	ES: [
		{ flagId: 'es', fromYear: 1978 },
		{ flagId: 'es-franco', fromYear: 1936, toYear: 1977 },
		{ flagId: 'es-republic', fromYear: 1931, toYear: 1939 },
		{ flagId: 'es', fromYear: 1785, toYear: 1930 },
		{ flagId: 'es-burgundy', fromYear: 1506, toYear: 1784 }
	],
	GB: [
		{ flagId: 'gb', fromYear: 1801 },
		{ flagId: 'gb-union-1707', fromYear: 1707, toYear: 1800 }
	],
	IE: [
		{ flagId: 'ie', fromYear: 1922 },
		{ flagId: 'gb', fromYear: 1801, toYear: 1921 },
		{ flagId: 'gb-union-1707', fromYear: 1707, toYear: 1800 }
	],
	FR: [
		{ flagId: 'fr', fromYear: 1871 },
		{ flagId: 'fr-empire', fromYear: 1852, toYear: 1870 },
		{ flagId: 'fr-republic-2', fromYear: 1848, toYear: 1851 },
		{ flagId: 'fr-july', fromYear: 1830, toYear: 1847 },
		{ flagId: 'fr-bourbon', fromYear: 1815, toYear: 1830 },
		{ flagId: 'fr-empire', fromYear: 1804, toYear: 1814 },
		{ flagId: 'fr-consulate', fromYear: 1799, toYear: 1803 },
		{ flagId: 'fr-revolution', fromYear: 1790, toYear: 1798 },
		{ flagId: 'fr-bourbon', fromYear: 1000, toYear: 1789 }
	],
	NL: [
		{ flagId: 'nl', fromYear: 1945 },
		{ flagId: 'nl', fromYear: 1815, toYear: 1944 },
		{ flagId: 'nl-batavian', fromYear: 1795, toYear: 1805 },
		{ flagId: 'nl-prince', fromYear: 1572, toYear: 1794 }
	],
	BE: [
		{ flagId: 'be', fromYear: 1831 },
		{ flagId: 'nl', fromYear: 1815, toYear: 1830 },
		{ flagId: 'nl-prince', fromYear: 1581, toYear: 1814 }
	],
	SE: [
		{ flagId: 'se', fromYear: 1906 },
		{ flagId: 'se-union', fromYear: 1814, toYear: 1905 },
		{ flagId: 'se', fromYear: 1562, toYear: 1813 }
	],
	DK: [
		{ flagId: 'dk', fromYear: 1625 },
		{ flagId: 'dk', fromYear: 1536, toYear: 1814 },
		{ flagId: 'dk', fromYear: 1397, toYear: 1523 }
	],
	NO: [
		{ flagId: 'no', fromYear: 1905 },
		{ flagId: 'se-union', fromYear: 1814, toYear: 1904 },
		{ flagId: 'no', fromYear: 1741, toYear: 1813 }
	],
	HU: [
		{ flagId: 'hu', fromYear: 1989 },
		{ flagId: 'hu-ppr', fromYear: 1957, toYear: 1989 },
		{ flagId: 'hu-1956', fromYear: 1949, toYear: 1956 },
		{ flagId: 'hu-kingdom', fromYear: 1000, toYear: 1945 }
	],
	US: [{ flagId: 'us', fromYear: 1777 }],
	VN: [
		{ flagId: 'vn', fromYear: 1976 },
		{ flagId: 'vn-north', fromYear: 1945, toYear: 1975 },
		{ flagId: 'vn-dai-viet', fromYear: 1802, toYear: 1944 },
		{ flagId: 'vn-nguyen', fromYear: 1558, toYear: 1801 }
	],
	CA: [
		{ flagId: 'ca', fromYear: 1965 },
		{ flagId: 'gb', fromYear: 1763, toYear: 1964 },
		{ flagId: 'fr-kingdom', fromYear: 1534, toYear: 1762 }
	],
	MX: [
		{ flagId: 'mx', fromYear: 1824 },
		{ flagId: 'es', fromYear: 1521, toYear: 1823 }
	],
	CU: [
		{ flagId: 'cu', fromYear: 1902 },
		{ flagId: 'es', fromYear: 1492, toYear: 1901 }
	],
	HT: [
		{ flagId: 'ht', fromYear: 1804 },
		{ flagId: 'es', fromYear: 1492, toYear: 1803 }
	],
	BR: [
		{ flagId: 'br', fromYear: 1889 },
		{ flagId: 'br-empire', fromYear: 1822, toYear: 1888 },
		{ flagId: 'pt-kingdom', fromYear: 1500, toYear: 1821 }
	],
	PT: [
		{ flagId: 'pt', fromYear: 1910 },
		{ flagId: 'pt-kingdom', fromYear: 1139, toYear: 1910 }
	],
	GR: [
		{ flagId: 'gr', fromYear: 1974 },
		{ flagId: 'gr-junta', fromYear: 1967, toYear: 1974 },
		{ flagId: 'gr-kingdom', fromYear: 1832, toYear: 1973 }
	],
	PL: [
		{ flagId: 'pl', fromYear: 1989 },
		{ flagId: 'pl-ppr', fromYear: 1947, toYear: 1989 },
		{ flagId: 'pl', fromYear: 1918, toYear: 1946 },
		{ flagId: 'pl-kingdom', fromYear: 1569, toYear: 1795 }
	],
	RO: [
		{ flagId: 'ro', fromYear: 1989 },
		{ flagId: 'ro-communist', fromYear: 1965, toYear: 1989 },
		{ flagId: 'ro-ppr', fromYear: 1947, toYear: 1964 },
		{ flagId: 'ro-kingdom', fromYear: 1881, toYear: 1947 }
	],
	EG: [
		{ flagId: 'eg', fromYear: 1984 },
		{ flagId: 'eg-arab', fromYear: 1958, toYear: 1971 },
		{ flagId: 'eg-kingdom', fromYear: 1922, toYear: 1952 }
	],
	IR: [
		{ flagId: 'ir', fromYear: 1979 },
		{ flagId: 'ir-pahlavi', fromYear: 1925, toYear: 1978 },
		{ flagId: 'ir-safavid', fromYear: 1501, toYear: 1924 }
	],
	AF: [
		{ flagId: 'af', fromYear: 2004 },
		{ flagId: 'af-taliban-1996', fromYear: 1996, toYear: 2001 },
		{ flagId: 'af', fromYear: 1978, toYear: 1995 }
	],
	ET: [
		{ flagId: 'et', fromYear: 1996 },
		{ flagId: 'et-derg', fromYear: 1974, toYear: 1991 },
		{ flagId: 'et-empire', fromYear: 1270, toYear: 1974 }
	],
	ZA: [
		{ flagId: 'za', fromYear: 1994 },
		{ flagId: 'za-apartheid', fromYear: 1928, toYear: 1993 }
	],
	CSA: [{ flagId: 'csa', fromYear: 1861, toYear: 1865 }],
	TX: [{ flagId: 'tx', fromYear: 1836, toYear: 1845 }],
	PE: [
		{ flagId: 'pe', fromYear: 1824 },
		{ flagId: 'es', fromYear: 1532, toYear: 1823 }
	],
	CO: [
		{ flagId: 'co', fromYear: 1819 },
		{ flagId: 'es', fromYear: 1538, toYear: 1818 }
	],
	AR: [
		{ flagId: 'ar', fromYear: 1862 },
		{ flagId: 'ar', fromYear: 1816, toYear: 1861 },
		{ flagId: 'es', fromYear: 1541, toYear: 1815 }
	],
	CL: [
		{ flagId: 'cl', fromYear: 1818 },
		{ flagId: 'es', fromYear: 1541, toYear: 1817 }
	],
	BO: [
		{ flagId: 'bo', fromYear: 1825 },
		{ flagId: 'es', fromYear: 1538, toYear: 1824 }
	],
	EC: [
		{ flagId: 'ec', fromYear: 1822 },
		{ flagId: 'es', fromYear: 1534, toYear: 1821 }
	],
	UY: [
		{ flagId: 'uy', fromYear: 1828 },
		{ flagId: 'es', fromYear: 1624, toYear: 1827 }
	],
	PY: [
		{ flagId: 'py', fromYear: 1811 },
		{ flagId: 'es', fromYear: 1537, toYear: 1810 }
	],
	VE: [
		{ flagId: 've', fromYear: 1811 },
		{ flagId: 'es', fromYear: 1522, toYear: 1810 }
	],
	VA: [
		{ flagId: 'va', fromYear: 1929 },
		{ flagId: 'papal-states', fromYear: 754, toYear: 1870 }
	],
	'CN-TW': [{ flagId: 'tw', fromYear: 1912 }],
	AU: [
		{ flagId: 'au', fromYear: 1901 },
		{ flagId: 'gb', fromYear: 1788, toYear: 1900 }
	],
	NZ: [
		{ flagId: 'nz', fromYear: 1902 },
		{ flagId: 'gb', fromYear: 1840, toYear: 1901 }
	],
	UA: [
		{ flagId: 'ua', fromYear: 1992 },
		{ flagId: 'ua', fromYear: 1918, toYear: 1920 },
		{ flagId: 'ua', fromYear: 1991, toYear: 1991 }
	],
	BY: [
		{ flagId: 'by', fromYear: 1991 },
		{ flagId: 'by', fromYear: 1991, toYear: 1991 }
	],
	LT: [
		{ flagId: 'lt', fromYear: 1918 },
		{ flagId: 'lt', fromYear: 1918, toYear: 1940 }
	],
	LV: [
		{ flagId: 'lv', fromYear: 1918 },
		{ flagId: 'lv', fromYear: 1918, toYear: 1940 }
	],
	EE: [
		{ flagId: 'ee', fromYear: 1918 },
		{ flagId: 'ee', fromYear: 1918, toYear: 1940 }
	],
	FI: [
		{ flagId: 'fi', fromYear: 1918 },
		{ flagId: 'ru-empire', fromYear: 1809, toYear: 1917 }
	],
	IS: [
		{ flagId: 'is', fromYear: 1944 },
		{ flagId: 'dk', fromYear: 1380, toYear: 1943 }
	],
	CH: [{ flagId: 'ch', fromYear: 1848 }],
	LU: [{ flagId: 'lu', fromYear: 1839 }],
	VFR: [{ flagId: 'vfr', fromYear: 1940, toYear: 1944 }],
	SOP: [{ flagId: 'su', fromYear: 1939, toYear: 1945 }],
	RSI: [{ flagId: 'rsi', fromYear: 1943, toYear: 1945 }],
	ITK: [{ flagId: 'it-kingdom', fromYear: 1943, toYear: 1945 }],
	CZ: [
		{ flagId: 'cz', fromYear: 1993 },
		{ flagId: 'cz-protectorate', fromYear: 1939, toYear: 1945 }
	],
	SK: [
		{ flagId: 'sk', fromYear: 1993 },
		{ flagId: 'sk-ww2', fromYear: 1939, toYear: 1945 }
	],
	SI: [{ flagId: 'si', fromYear: 1991 }],
	HR: [
		{ flagId: 'hr', fromYear: 1991 },
		{ flagId: 'hr-ndh', fromYear: 1941, toYear: 1945 }
	],
	BA: [{ flagId: 'ba', fromYear: 1992 }],
	RS: [{ flagId: 'rs', fromYear: 1882 }],
	ME: [{ flagId: 'me', fromYear: 2006 }],
	MK: [{ flagId: 'mk', fromYear: 1991 }],
	AL: [{ flagId: 'al', fromYear: 1912 }],
	BG: [{ flagId: 'bg', fromYear: 1878 }]
};

/** ISO codes where flagcdn fallback is unsafe without a matching era rule. */
export const PREMODERN_UNSAFE_CODES = new Set([
	'AT',
	'BE',
	'CA',
	'CN',
	'DE',
	'DK',
	'ES',
	'FI',
	'FR',
	'GB',
	'IE',
	'IN',
	'IS',
	'IT',
	'NL',
	'NO',
	'PL',
	'PT',
	'RU',
	'SE',
	'TR',
	'US',
	'VA',
	'VN'
]);
