/**
 * Era-specific flag identifiers for regimes whose flags differ from modern ISO codes.
 * Custom flag IDs resolve to /flags/{id}.png; otherwise flagcdn is used.
 */
import { FLAG_ERA_RULES, PREMODERN_UNSAFE_CODES, type FlagEra } from './flag-eras-data.js';
import {
	FLAG_SKIP_NAMES,
	FLAG_SKIP_PATTERNS,
	NAME_FLAG_ERA_RULES,
	SUPPRESS_CODE_FALLBACK_NAMES
} from './flag-name-rules.js';
import { normalizePolityName, polityNameLookupKeys } from './flag-normalize.js';

export { FLAG_SKIP_NAMES, FLAG_SKIP_PATTERNS };

export type { FlagEra };

export interface FlagResolveInput {
	countryCode?: string;
	name?: string;
	year: number;
}

/** Flag IDs served from /flags/{id}.png instead of flagcdn. */
export const CUSTOM_FLAG_IDS = new Set([
	'csa',
	'su',
	'ru-empire',
	'de-empire',
	'de-ww2',
	'de-west',
	'de-ddr',
	'vfr',
	'rsi',
	'sk-ww2',
	'cz-protectorate',
	'hr-ndh',
	'cn-roc',
	'cn-qing',
	'cn-ming',
	'yu',
	'cs',
	'at-empire',
	'at-austria-hungary',
	'tr-ottoman',
	'it-fascist',
	'it-kingdom',
	'es-franco',
	'es-republic',
	'es-burgundy',
	'pt-kingdom',
	'gr-junta',
	'gr-kingdom',
	'hu-1956',
	'hu-ppr',
	'hu-kingdom',
	'pl-ppr',
	'pl-kingdom',
	'ro-communist',
	'ro-ppr',
	'ro-kingdom',
	'de-east',
	'tx',
	'eg-arab',
	'eg-kingdom',
	'ir-pahlavi',
	'af-taliban-1996',
	'et-derg',
	'et-empire',
	'za-apartheid',
	'in-mughal',
	'in-british',
	'ir-safavid',
	'kr-joseon',
	'th-kingdom',
	'jp-mon',
	'fr-kingdom',
	'fr-bourbon',
	'fr-revolution',
	'fr-consulate',
	'fr-empire',
	'fr-july',
	'fr-republic-2',
	'br-empire',
	'gb-england',
	'gb-scotland',
	'gb-union-1707',
	'nl-prince',
	'nl-batavian',
	'se-union',
	'vn-dai-viet',
	'vn-nguyen',
	'vn-north',
	'papal-states',
	'venice',
	'naples',
	'sicily',
	'sardinia',
	'two-sicilies',
	'savoy',
	'tuscany',
	'modena',
	'parma',
	'lombardy',
	'prussia',
	'bavaria',
	'saxony',
	'baden',
	'wurttemberg',
	'hanover',
	'tibet',
	'maratha',
	'mysore',
	'vijayanagara',
	'sikh-empire',
	'hawaii',
	'aceh',
	'brunei',
	'sulu',
	'johor',
	'kedah',
	'malacca',
	'oman',
	'jambi',
	'banten',
	'palembang',
	'perak',
	'selangor',
	'terengganu',
	'kutai',
	'sambas',
	'bima',
	'damagaram',
	'darfur',
	'hobyo',
	'riau-lingga',
	'pahang',
	'zanzibar',
	'kokand',
	'khiva',
	'kazakh-khanate',
	'bukhara',
	'ashanti',
	'merina',
	'imereti',
	'luang-prabang',
	'wadai',
	'bornu',
	'konbaung',
	'wallachia',
	'moldavia',
	'romania-1859',
	'mecklenburg',
	'sarawak',
	'sokoto',
	'funj',
	'tripolitania',
	'yemen-imamate',
	'yemen-qasimid',
	'taiping',
	'khmer',
	'champasak',
	'vientiane',
	'caucasus-imamate',
	'mx-empire',
	'confederation-rhine',
	'westphalia',
	'berg',
	'wurzburg',
	'warsaw',
	'california-bear',
	'lunda',
	'lozi',
	'kazembe',
	'kuba',
	'luba',
	'oyo',
	'buganda',
	'kandy',
	'bali',
	'majerteen',
	'massina',
	'wassoulou',
	'kong',
	'segou',
	'futa-jalon',
	'futa-toro',
	'bamana',
	'diriyah',
	'nejd',
	'jabal-shammar',
	'talpur',
	'bahawalpur',
	'carnatic',
	'fiji-kingdom',
	'nassau',
	'kelantan',
	'negeri-sembilan',
	'natalia-republic'
]);

function yearInEra(year: number, era: FlagEra): boolean {
	return year >= era.fromYear && (era.toYear === undefined || year <= era.toYear);
}

function pickEra(eras: FlagEra[], year: number): FlagEra | undefined {
	for (const era of eras) {
		if (yearInEra(year, era)) return era;
	}
	return undefined;
}

export function isFlagSkipped(name: string | undefined): boolean {
	if (!name) return false;
	const normalized = normalizePolityName(name);
	if (FLAG_SKIP_NAMES.has(normalized)) return true;
	return FLAG_SKIP_PATTERNS.some((pattern) => pattern.test(normalized));
}

export function resolveFlagEra(countryCode: string, year: number): FlagEra | undefined {
	const code = countryCode.trim().toUpperCase();
	const eras = FLAG_ERA_RULES[code];
	if (!eras) return undefined;
	return pickEra(eras, year);
}

export function hasNameFlagRule(name: string): boolean {
	for (const key of polityNameLookupKeys(name)) {
		if (NAME_FLAG_ERA_RULES[key]) return true;
	}
	return false;
}

/** Suppress ISO code fallback when a name rule exists but the year precedes its earliest era. */
export function shouldSuppressCodeFallback(name: string, year: number): boolean {
	for (const key of polityNameLookupKeys(name)) {
		if (!SUPPRESS_CODE_FALLBACK_NAMES.has(key)) continue;
		const eras = NAME_FLAG_ERA_RULES[key];
		if (!eras) continue;
		const earliestFrom = Math.min(...eras.map((era) => era.fromYear));
		if (year < earliestFrom) return true;
	}
	return false;
}

export function resolveFlagEraForName(name: string, year: number): FlagEra | undefined {
	for (const key of polityNameLookupKeys(name)) {
		const eras = NAME_FLAG_ERA_RULES[key];
		if (!eras) continue;
		const era = pickEra(eras, year);
		if (era) return era;
	}
	return undefined;
}

function normalizeCountryCode(countryCode: string | undefined): string | undefined {
	if (!countryCode) return undefined;
	const code = countryCode.trim().toUpperCase();
	if (code === '-99' || code.length === 0) return undefined;
	if (code === 'CN-TW') return 'CN-TW';
	return code;
}

function codeFallbackFlagId(code: string, year: number | undefined): string | undefined {
	if (code === 'CSA') return 'csa';
	if (code === 'TX') return 'tx';

	if (year !== undefined) {
		const era = resolveFlagEra(code, year);
		if (era) return era.flagId;
		if (PREMODERN_UNSAFE_CODES.has(code)) return undefined;
	}

	if (code === 'DD') return 'de-ddr';

	if (code.length !== 2) return undefined;

	return code.toLowerCase();
}

export function resolveFlagId(input: FlagResolveInput): string | undefined {
	const year = input.year;
	if (input.name && isFlagSkipped(input.name)) return undefined;

	if (input.name) {
		const nameEra = resolveFlagEraForName(input.name, year);
		if (nameEra) return nameEra.flagId;
		if (shouldSuppressCodeFallback(input.name, year)) return undefined;
	}

	const code = normalizeCountryCode(input.countryCode);
	if (code) return codeFallbackFlagId(code, year);

	return undefined;
}

export function flagIdForCountryCodeAndYear(
	countryCode: string | undefined,
	year?: number,
	name?: string
): string | undefined {
	if (!countryCode && !name) return undefined;
	if (year !== undefined && (name || countryCode)) {
		return resolveFlagId({ countryCode, name, year });
	}
	const code = normalizeCountryCode(countryCode);
	if (!code) return undefined;
	return codeFallbackFlagId(code, year);
}

/** Collect every flagId referenced by era and name rules (for consistency tests). */
export function allReferencedFlagIds(): string[] {
	const ids = new Set<string>();
	for (const eras of Object.values(FLAG_ERA_RULES)) {
		for (const era of eras) ids.add(era.flagId);
	}
	for (const eras of Object.values(NAME_FLAG_ERA_RULES)) {
		for (const era of eras) ids.add(era.flagId);
	}
	return [...ids].sort();
}

export function isValidFlagIdReference(flagId: string): boolean {
	if (CUSTOM_FLAG_IDS.has(flagId)) return true;
	return /^[a-z]{2}$/.test(flagId);
}
