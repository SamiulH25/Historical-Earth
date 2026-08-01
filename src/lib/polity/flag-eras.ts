/**
 * Era-specific flag identifiers for regimes whose flags differ from modern ISO codes.
 * Custom flag IDs resolve to /flags/{id}.png; otherwise flagcdn is used.
 */

export interface FlagEra {
	flagId: string;
	fromYear: number;
	toYear?: number;
}

/** Country code → ordered flag eras (newest first for lookup). */
const FLAG_ERA_RULES: Record<string, FlagEra[]> = {
	RU: [
		{ flagId: 'ru', fromYear: 1992 },
		{ flagId: 'su', fromYear: 1922, toYear: 1991 },
		{ flagId: 'ru-empire', fromYear: 1700, toYear: 1921 }
	],
	DE: [
		{ flagId: 'de', fromYear: 1990 },
		{ flagId: 'de-west', fromYear: 1949, toYear: 1989 },
		{ flagId: 'de-ww2', fromYear: 1933, toYear: 1945 },
		{ flagId: 'de', fromYear: 1919, toYear: 1932 },
		{ flagId: 'de-empire', fromYear: 1871, toYear: 1918 }
	],
	DD: [{ flagId: 'de-ddr', fromYear: 1949, toYear: 1990 }],
	CN: [
		{ flagId: 'cn', fromYear: 1949 },
		{ flagId: 'cn-roc', fromYear: 1912, toYear: 1948 }
	],
	YU: [{ flagId: 'yu', fromYear: 1918, toYear: 2002 }],
	CS: [{ flagId: 'cs', fromYear: 1918, toYear: 1992 }],
	AT: [{ flagId: 'at-empire', fromYear: 1804, toYear: 1918 }],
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
		{ flagId: 'es-franco', fromYear: 1936, toYear: 1975 },
		{ flagId: 'es-republic', fromYear: 1931, toYear: 1939 }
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
	HU: [
		{ flagId: 'hu', fromYear: 1989 },
		{ flagId: 'hu-1956', fromYear: 1949, toYear: 1989 },
		{ flagId: 'hu-kingdom', fromYear: 1000, toYear: 1945 }
	],
	PL: [
		{ flagId: 'pl', fromYear: 1989 },
		{ flagId: 'pl-ppr', fromYear: 1947, toYear: 1989 },
		{ flagId: 'pl', fromYear: 1918, toYear: 1939 }
	],
	RO: [
		{ flagId: 'ro', fromYear: 1989 },
		{ flagId: 'ro-communist', fromYear: 1947, toYear: 1989 },
		{ flagId: 'ro-kingdom', fromYear: 1881, toYear: 1947 }
	],
	EG: [
		{ flagId: 'eg', fromYear: 1984 },
		{ flagId: 'eg-arab', fromYear: 1958, toYear: 1971 },
		{ flagId: 'eg-kingdom', fromYear: 1922, toYear: 1952 }
	],
	IR: [
		{ flagId: 'ir', fromYear: 1979 },
		{ flagId: 'ir-pahlavi', fromYear: 1925, toYear: 1978 }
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
	TX: [{ flagId: 'tx', fromYear: 1836, toYear: 1845 }]
};

/** Flag IDs served from /flags/{id}.png instead of flagcdn. */
export const CUSTOM_FLAG_IDS = new Set([
	'csa',
	'su',
	'ru-empire',
	'de-empire',
	'de-ww2',
	'de-west',
	'de-ddr',
	'cn-roc',
	'yu',
	'cs',
	'at-empire',
	'tr-ottoman',
	'it-fascist',
	'it-kingdom',
	'es-franco',
	'es-republic',
	'pt-kingdom',
	'gr-junta',
	'gr-kingdom',
	'hu-1956',
	'hu-kingdom',
	'pl-ppr',
	'ro-communist',
	'ro-kingdom',
	'eg-arab',
	'eg-kingdom',
	'ir-pahlavi',
	'af-taliban-1996',
	'et-derg',
	'et-empire',
	'za-apartheid'
]);

export function resolveFlagEra(countryCode: string, year: number): FlagEra | undefined {
	const code = countryCode.trim().toUpperCase();
	const eras = FLAG_ERA_RULES[code];
	if (!eras) return undefined;

	for (const era of eras) {
		if (year >= era.fromYear && (era.toYear === undefined || year <= era.toYear)) {
			return era;
		}
	}

	return undefined;
}

export function flagIdForCountryCodeAndYear(
	countryCode: string | undefined,
	year?: number
): string | undefined {
	if (!countryCode) return undefined;
	const code = countryCode.trim().toUpperCase();
	if (code === 'CSA') return 'csa';
	if (code === 'TX') return 'tx';
	if (code.length !== 2 || code === '-99') return undefined;

	if (year !== undefined) {
		const era = resolveFlagEra(code, year);
		if (era) return era.flagId;
	}

	return code.toLowerCase();
}
