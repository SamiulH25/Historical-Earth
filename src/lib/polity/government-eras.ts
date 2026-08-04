/**
 * Era-specific government and polity classification for regime changes.
 */

import type { GovernmentType, PolityType } from './governmentTypes.js';

export interface PolityMetadata {
	governmentType: GovernmentType;
	polityType: PolityType;
}

export interface GovernmentEra extends PolityMetadata {
	fromYear: number;
	toYear?: number;
}

const GOVERNMENT_ERA_RULES: Record<string, GovernmentEra[]> = {
	FR: [
		{ governmentType: 'republic', polityType: 'nation', fromYear: 1870 },
		{ governmentType: 'monarchy', polityType: 'empire', fromYear: 1804, toYear: 1814 },
		{ governmentType: 'monarchy', polityType: 'kingdom', fromYear: 987, toYear: 1792 },
		{ governmentType: 'republic', polityType: 'nation', fromYear: 1792, toYear: 1803 },
		{ governmentType: 'monarchy', polityType: 'kingdom', fromYear: 1815, toYear: 1848 },
		{ governmentType: 'monarchy', polityType: 'empire', fromYear: 1852, toYear: 1870 }
	],
	GB: [
		{ governmentType: 'constitutional_monarchy', polityType: 'nation', fromYear: 1707 },
		{ governmentType: 'monarchy', polityType: 'kingdom', fromYear: 927, toYear: 1706 }
	],
	CN: [
		{ governmentType: 'republic', polityType: 'nation', fromYear: 1949 },
		{ governmentType: 'republic', polityType: 'nation', fromYear: 1912, toYear: 1948 },
		{ governmentType: 'monarchy', polityType: 'empire', fromYear: -5000, toYear: 1911 }
	],
	JP: [
		{ governmentType: 'constitutional_monarchy', polityType: 'nation', fromYear: 1947 },
		{ governmentType: 'monarchy', polityType: 'empire', fromYear: 1868, toYear: 1946 },
		{ governmentType: 'monarchy', polityType: 'kingdom', fromYear: 660, toYear: 1867 }
	],
	KR: [
		{ governmentType: 'republic', polityType: 'nation', fromYear: 1948 },
		{ governmentType: 'monarchy', polityType: 'empire', fromYear: 1897, toYear: 1910 },
		{ governmentType: 'monarchy', polityType: 'kingdom', fromYear: 1392, toYear: 1896 }
	],
	TH: [
		{ governmentType: 'constitutional_monarchy', polityType: 'nation', fromYear: 1932 },
		{ governmentType: 'monarchy', polityType: 'kingdom', fromYear: 1238, toYear: 1931 }
	],
	MM: [
		{ governmentType: 'republic', polityType: 'nation', fromYear: 1948 },
		{ governmentType: 'monarchy', polityType: 'kingdom', fromYear: 1044, toYear: 1885 }
	],
	LA: [
		{ governmentType: 'republic', polityType: 'nation', fromYear: 1975 },
		{ governmentType: 'monarchy', polityType: 'kingdom', fromYear: 1353, toYear: 1974 }
	],
	KH: [
		{ governmentType: 'constitutional_monarchy', polityType: 'nation', fromYear: 1993 },
		{ governmentType: 'monarchy', polityType: 'kingdom', fromYear: 802, toYear: 1970 }
	],
	MY: [
		{ governmentType: 'constitutional_monarchy', polityType: 'nation', fromYear: 1957 },
		{ governmentType: 'monarchy', polityType: 'kingdom', fromYear: 1400, toYear: 1956 }
	],
	MG: [
		{ governmentType: 'republic', polityType: 'nation', fromYear: 1958 },
		{ governmentType: 'monarchy', polityType: 'kingdom', fromYear: 1540, toYear: 1897 }
	],
	LK: [
		{ governmentType: 'republic', polityType: 'nation', fromYear: 1972 },
		{ governmentType: 'monarchy', polityType: 'colony', fromYear: 1505, toYear: 1947 }
	],
	IN: [
		{ governmentType: 'republic', polityType: 'nation', fromYear: 1950 },
		{ governmentType: 'constitutional_monarchy', polityType: 'empire', fromYear: 1858, toYear: 1947 },
		{ governmentType: 'monarchy', polityType: 'empire', fromYear: 1526, toYear: 1857 }
	],
	RU: [
		{ governmentType: 'republic', polityType: 'nation', fromYear: 1992 },
		{ governmentType: 'republic', polityType: 'nation', fromYear: 1922, toYear: 1991 },
		{ governmentType: 'monarchy', polityType: 'empire', fromYear: 1547, toYear: 1921 }
	],
	DE: [
		{ governmentType: 'federal_republic', polityType: 'nation', fromYear: 1990 },
		{ governmentType: 'federal_republic', polityType: 'nation', fromYear: 1949, toYear: 1989 },
		{ governmentType: 'republic', polityType: 'nation', fromYear: 1933, toYear: 1945 },
		{ governmentType: 'republic', polityType: 'nation', fromYear: 1919, toYear: 1932 },
		{ governmentType: 'monarchy', polityType: 'empire', fromYear: 1871, toYear: 1918 },
		{ governmentType: 'monarchy', polityType: 'confederacy', fromYear: 1867, toYear: 1870 },
		{ governmentType: 'monarchy', polityType: 'confederacy', fromYear: 1815, toYear: 1866 },
		{ governmentType: 'monarchy', polityType: 'empire', fromYear: 962, toYear: 1806 }
	],
	DD: [{ governmentType: 'republic', polityType: 'nation', fromYear: 1949, toYear: 1990 }],
	YU: [{ governmentType: 'republic', polityType: 'nation', fromYear: 1918, toYear: 2002 }],
	CS: [{ governmentType: 'republic', polityType: 'nation', fromYear: 1918, toYear: 1992 }],
	IT: [
		{ governmentType: 'republic', polityType: 'nation', fromYear: 1946 },
		{ governmentType: 'monarchy', polityType: 'kingdom', fromYear: 1861, toYear: 1945 },
		{ governmentType: 'monarchy', polityType: 'kingdom', fromYear: 1000, toYear: 1860 }
	],
	ES: [
		{ governmentType: 'constitutional_monarchy', polityType: 'nation', fromYear: 1978 },
		{ governmentType: 'republic', polityType: 'nation', fromYear: 1931, toYear: 1939 },
		{ governmentType: 'monarchy', polityType: 'kingdom', fromYear: 1479, toYear: 1930 }
	],
	PT: [
		{ governmentType: 'republic', polityType: 'nation', fromYear: 1910 },
		{ governmentType: 'monarchy', polityType: 'kingdom', fromYear: 1139, toYear: 1910 }
	],
	TR: [
		{ governmentType: 'republic', polityType: 'nation', fromYear: 1923 },
		{ governmentType: 'monarchy', polityType: 'empire', fromYear: 1299, toYear: 1922 }
	],
	AT: [
		{ governmentType: 'republic', polityType: 'nation', fromYear: 1918 },
		{ governmentType: 'monarchy', polityType: 'empire', fromYear: 1804, toYear: 1918 },
		{ governmentType: 'monarchy', polityType: 'empire', fromYear: 1282, toYear: 1803 }
	],
	PL: [
		{ governmentType: 'republic', polityType: 'nation', fromYear: 1989 },
		{ governmentType: 'republic', polityType: 'nation', fromYear: 1945, toYear: 1988 },
		{ governmentType: 'republic', polityType: 'nation', fromYear: 1918, toYear: 1939 },
		{ governmentType: 'monarchy', polityType: 'kingdom', fromYear: 966, toYear: 1795 }
	],
	HU: [
		{ governmentType: 'republic', polityType: 'nation', fromYear: 1989 },
		{ governmentType: 'republic', polityType: 'nation', fromYear: 1949, toYear: 1988 },
		{ governmentType: 'monarchy', polityType: 'kingdom', fromYear: 1000, toYear: 1918 }
	],
	GR: [
		{ governmentType: 'republic', polityType: 'nation', fromYear: 1974 },
		{ governmentType: 'republic', polityType: 'nation', fromYear: 1924, toYear: 1935 },
		{ governmentType: 'monarchy', polityType: 'kingdom', fromYear: 1832, toYear: 1923 }
	],
	RO: [
		{ governmentType: 'republic', polityType: 'nation', fromYear: 1947 },
		{ governmentType: 'monarchy', polityType: 'kingdom', fromYear: 1881, toYear: 1946 }
	],
	BG: [
		{ governmentType: 'republic', polityType: 'nation', fromYear: 1946 },
		{ governmentType: 'monarchy', polityType: 'kingdom', fromYear: 1908, toYear: 1945 }
	],
	NL: [
		{ governmentType: 'constitutional_monarchy', polityType: 'kingdom', fromYear: 1815 },
		{ governmentType: 'republic', polityType: 'nation', fromYear: 1581, toYear: 1795 }
	],
	BE: [{ governmentType: 'constitutional_monarchy', polityType: 'kingdom', fromYear: 1831 }],
	CH: [
		{ governmentType: 'federation', polityType: 'nation', fromYear: 1848 },
		{ governmentType: 'federation', polityType: 'nation', fromYear: 1291, toYear: 1847 }
	],
	SE: [
		{ governmentType: 'constitutional_monarchy', polityType: 'kingdom', fromYear: 1809 },
		{ governmentType: 'monarchy', polityType: 'kingdom', fromYear: 1523, toYear: 1808 }
	],
	NO: [
		{ governmentType: 'constitutional_monarchy', polityType: 'kingdom', fromYear: 1814 },
		{ governmentType: 'monarchy', polityType: 'kingdom', fromYear: 872, toYear: 1813 }
	],
	DK: [
		{ governmentType: 'constitutional_monarchy', polityType: 'kingdom', fromYear: 1849 },
		{ governmentType: 'monarchy', polityType: 'kingdom', fromYear: 936, toYear: 1848 }
	],
	FI: [
		{ governmentType: 'republic', polityType: 'nation', fromYear: 1917 },
		{ governmentType: 'monarchy', polityType: 'kingdom', fromYear: 1809, toYear: 1916 }
	],
	LT: [
		{ governmentType: 'republic', polityType: 'nation', fromYear: 1918 },
		{ governmentType: 'monarchy', polityType: 'kingdom', fromYear: 1253, toYear: 1795 }
	],
	EG: [
		{ governmentType: 'republic', polityType: 'nation', fromYear: 1953 },
		{ governmentType: 'monarchy', polityType: 'kingdom', fromYear: 1922, toYear: 1952 },
		{ governmentType: 'monarchy', polityType: 'kingdom', fromYear: 1867, toYear: 1921 },
		{ governmentType: 'monarchy', polityType: 'empire', fromYear: 1517, toYear: 1866 }
	],
	IR: [
		{ governmentType: 'republic', polityType: 'nation', fromYear: 1979 },
		{ governmentType: 'monarchy', polityType: 'kingdom', fromYear: 1925, toYear: 1978 },
		{ governmentType: 'monarchy', polityType: 'kingdom', fromYear: 1796, toYear: 1924 },
		{ governmentType: 'monarchy', polityType: 'empire', fromYear: 1501, toYear: 1795 }
	],
	ET: [
		{ governmentType: 'republic', polityType: 'nation', fromYear: 1996 },
		{ governmentType: 'republic', polityType: 'nation', fromYear: 1974, toYear: 1991 },
		{ governmentType: 'monarchy', polityType: 'empire', fromYear: 1270, toYear: 1974 }
	],
	ZA: [
		{ governmentType: 'republic', polityType: 'nation', fromYear: 1994 },
		{ governmentType: 'republic', polityType: 'nation', fromYear: 1961, toYear: 1993 },
		{ governmentType: 'constitutional_monarchy', polityType: 'nation', fromYear: 1910, toYear: 1960 },
		{ governmentType: 'republic', polityType: 'confederacy', fromYear: 1852, toYear: 1909 },
		{ governmentType: 'monarchy', polityType: 'colony', fromYear: 1652, toYear: 1851 }
	],
	CSA: [{ governmentType: 'federation', polityType: 'confederacy', fromYear: 1861, toYear: 1865 }],
	TX: [{ governmentType: 'republic', polityType: 'nation', fromYear: 1836, toYear: 1845 }],
	AU: [
		{ governmentType: 'constitutional_monarchy', polityType: 'nation', fromYear: 1901 },
		{ governmentType: 'monarchy', polityType: 'colony', fromYear: 1788, toYear: 1900 }
	],
	US: [
		{ governmentType: 'federal_republic', polityType: 'nation', fromYear: 1789 },
		{ governmentType: 'monarchy', polityType: 'colony', fromYear: 1607, toYear: 1776 }
	],
	CA: [
		{ governmentType: 'constitutional_monarchy', polityType: 'nation', fromYear: 1867 },
		{ governmentType: 'monarchy', polityType: 'colony', fromYear: 1534, toYear: 1866 }
	],
	MX: [
		{ governmentType: 'federal_republic', polityType: 'nation', fromYear: 1824 },
		{ governmentType: 'monarchy', polityType: 'empire', fromYear: 1821, toYear: 1823 },
		{ governmentType: 'monarchy', polityType: 'colony', fromYear: 1521, toYear: 1820 }
	],
	BR: [
		{ governmentType: 'federal_republic', polityType: 'nation', fromYear: 1889 },
		{ governmentType: 'monarchy', polityType: 'empire', fromYear: 1822, toYear: 1888 },
		{ governmentType: 'monarchy', polityType: 'colony', fromYear: 1500, toYear: 1821 }
	],
	CO: [
		{ governmentType: 'republic', polityType: 'nation', fromYear: 1831 },
		{ governmentType: 'federation', polityType: 'nation', fromYear: 1819, toYear: 1830 },
		{ governmentType: 'monarchy', polityType: 'colony', fromYear: 1538, toYear: 1818 }
	],
	PE: [
		{ governmentType: 'republic', polityType: 'nation', fromYear: 1824 },
		{ governmentType: 'monarchy', polityType: 'colony', fromYear: 1532, toYear: 1823 },
		{ governmentType: 'monarchy', polityType: 'empire', fromYear: 1438, toYear: 1532 }
	],
	AR: [
		{ governmentType: 'federal_republic', polityType: 'nation', fromYear: 1862 },
		{ governmentType: 'republic', polityType: 'nation', fromYear: 1816, toYear: 1861 },
		{ governmentType: 'monarchy', polityType: 'colony', fromYear: 1776, toYear: 1815 }
	],
	CL: [
		{ governmentType: 'republic', polityType: 'nation', fromYear: 1818 },
		{ governmentType: 'monarchy', polityType: 'colony', fromYear: 1541, toYear: 1817 }
	],
	CU: [
		{ governmentType: 'republic', polityType: 'nation', fromYear: 1902 },
		{ governmentType: 'monarchy', polityType: 'colony', fromYear: 1492, toYear: 1901 }
	],
	HT: [
		{ governmentType: 'republic', polityType: 'nation', fromYear: 1804 },
		{ governmentType: 'monarchy', polityType: 'colony', fromYear: 1492, toYear: 1803 }
	],
	DO: [
		{ governmentType: 'republic', polityType: 'nation', fromYear: 1844 },
		{ governmentType: 'monarchy', polityType: 'colony', fromYear: 1492, toYear: 1843 }
	],
	GY: [
		{ governmentType: 'republic', polityType: 'nation', fromYear: 1970 },
		{ governmentType: 'monarchy', polityType: 'colony', fromYear: 1814, toYear: 1966 }
	],
	BZ: [
		{ governmentType: 'constitutional_monarchy', polityType: 'nation', fromYear: 1981 },
		{ governmentType: 'monarchy', polityType: 'colony', fromYear: 1600, toYear: 1980 }
	]
};

export function resolveGovernmentEra(countryCode: string, year: number): GovernmentEra | undefined {
	const code = countryCode.trim().toUpperCase();
	const eras = GOVERNMENT_ERA_RULES[code];
	if (!eras) return undefined;

	for (const era of eras) {
		if (year >= era.fromYear && (era.toYear === undefined || year <= era.toYear)) {
			return era;
		}
	}

	return undefined;
}

export function getEraPolityMetadata(
	countryCode: string,
	year: number,
	fallback: PolityMetadata
): PolityMetadata {
	const era = resolveGovernmentEra(countryCode, year);
	if (!era) return fallback;
	return {
		governmentType: era.governmentType as GovernmentType,
		polityType: era.polityType as PolityType
	};
}
