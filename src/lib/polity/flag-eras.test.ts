import { describe, expect, it } from 'vitest';
import {
	allReferencedFlagIds,
	flagIdForCountryCodeAndYear,
	hasNameFlagRule,
	isFlagSkipped,
	isValidFlagIdReference,
	resolveFlagEra,
	resolveFlagId,
	shouldSuppressCodeFallback
} from './flag-eras.js';
import { polityNameLookupKeys, stripRankPrefix } from './flag-normalize.js';

describe('flag-eras', () => {
	it('returns Soviet flag for Russia during USSR era', () => {
		expect(flagIdForCountryCodeAndYear('RU', 1945)).toBe('su');
		expect(flagIdForCountryCodeAndYear('RU', 1991)).toBe('su');
		expect(flagIdForCountryCodeAndYear('RU', 1992)).toBe('ru');
	});

	it('returns era flags for Germany', () => {
		expect(flagIdForCountryCodeAndYear('DE', 1940)).toBe('de-ww2');
		expect(flagIdForCountryCodeAndYear('DE', 1880)).toBe('de-empire');
		expect(flagIdForCountryCodeAndYear('DE', 1955)).toBe('de-west');
		expect(flagIdForCountryCodeAndYear('DE', 2000)).toBe('de');
	});

	it('returns DDR flag for East Germany code', () => {
		expect(flagIdForCountryCodeAndYear('DD', 1970)).toBe('de-ddr');
		expect(flagIdForCountryCodeAndYear('DD', 1947)).toBe('de-east');
	});

	it('returns Texas custom flag', () => {
		expect(flagIdForCountryCodeAndYear('TX', 1840)).toBe('tx');
	});

	it('maps year-less DD and TX codes to custom assets', () => {
		expect(flagIdForCountryCodeAndYear('DD')).toBe('de-ddr');
		expect(flagIdForCountryCodeAndYear('TX')).toBe('tx');
	});

	it('splits Hungary and Romania communist eras by emblem generation', () => {
		expect(flagIdForCountryCodeAndYear('HU', 1955)).toBe('hu-1956');
		expect(flagIdForCountryCodeAndYear('HU', 1965)).toBe('hu-ppr');
		expect(flagIdForCountryCodeAndYear('RO', 1960)).toBe('ro-ppr');
		expect(flagIdForCountryCodeAndYear('RO', 1970)).toBe('ro-communist');
	});

	it('falls back to modern ISO flagcdn id when no era rule', () => {
		expect(flagIdForCountryCodeAndYear('FR', 1945)).toBe('fr');
	});

	it('returns era flags for premodern Asia at 1600', () => {
		expect(flagIdForCountryCodeAndYear('RU', 1600)).toBe('ru-empire');
		expect(flagIdForCountryCodeAndYear('IN', 1600)).toBe('in-mughal');
		expect(flagIdForCountryCodeAndYear('IR', 1600)).toBe('ir-safavid');
		expect(flagIdForCountryCodeAndYear('KR', 1600)).toBe('kr-joseon');
		expect(flagIdForCountryCodeAndYear('JP', 1600)).toBe('jp-mon');
		expect(flagIdForCountryCodeAndYear('TH', 1600)).toBe('th-kingdom');
	});

	it('returns colonial-era flags for Americas at 1600', () => {
		expect(flagIdForCountryCodeAndYear('MX', 1600)).toBe('es');
		expect(flagIdForCountryCodeAndYear('CU', 1600)).toBe('es');
		expect(flagIdForCountryCodeAndYear('CA', 1600)).toBe('fr-kingdom');
		expect(flagIdForCountryCodeAndYear('BR', 1600)).toBe('pt-kingdom');
		expect(flagIdForCountryCodeAndYear('HT', 1600)).toBe('es');
	});

	it('resolveFlagEra picks matching window', () => {
		const era = resolveFlagEra('CN', 1936);
		expect(era?.flagId).toBe('cn-roc');
	});

	it('returns Spanish colonial flags for Latin America at 1600', () => {
		expect(flagIdForCountryCodeAndYear('PE', 1600)).toBe('es');
		expect(flagIdForCountryCodeAndYear('CO', 1600)).toBe('es');
		expect(flagIdForCountryCodeAndYear('AR', 1600)).toBe('es');
		expect(flagIdForCountryCodeAndYear('CL', 1600)).toBe('es');
	});

	it('returns modern flags after independence', () => {
		expect(flagIdForCountryCodeAndYear('MX', 1824)).toBe('mx');
		expect(flagIdForCountryCodeAndYear('HT', 1804)).toBe('ht');
		expect(flagIdForCountryCodeAndYear('PE', 1824)).toBe('pe');
	});

	it('uses British Isles era flags instead of modern Union Jack at 1600', () => {
		expect(flagIdForCountryCodeAndYear('GB', 1600)).toBeUndefined();
		expect(resolveFlagId({ countryCode: 'GB', name: 'Scotland', year: 1600 })).toBe(
			'gb-scotland'
		);
		expect(resolveFlagId({ countryCode: 'GB', name: 'England and Ireland', year: 1600 })).toBe(
			'gb-england'
		);
		expect(resolveFlagId({ countryCode: 'GB', name: 'United Kingdom', year: 1750 })).toBe(
			'gb-union-1707'
		);
		expect(resolveFlagId({ countryCode: 'GB', name: 'United Kingdom', year: 1850 })).toBe('gb');
	});

	it('uses Bourbon flag for France before the Revolution', () => {
		expect(flagIdForCountryCodeAndYear('FR', 1600)).toBe('fr-bourbon');
		expect(flagIdForCountryCodeAndYear('FR', 1792)).toBe('fr-revolution');
	});

	it('uses Burgundy cross for Spain before 1785', () => {
		expect(flagIdForCountryCodeAndYear('ES', 1600)).toBe('es-burgundy');
		expect(flagIdForCountryCodeAndYear('ES', 1800)).toBe('es');
	});

	it('does not assign a US flag before 1777', () => {
		expect(flagIdForCountryCodeAndYear('US', 1600)).toBeUndefined();
		expect(resolveFlagId({ countryCode: 'US', name: 'United States', year: 1789 })).toBe('us');
	});

	it('resolves Italian and German subdivisions by name', () => {
		expect(resolveFlagId({ countryCode: 'IT', name: 'Venice', year: 1600 })).toBe('venice');
		expect(resolveFlagId({ countryCode: 'DE', name: 'Prussia', year: 1800 })).toBe('prussia');
		expect(resolveFlagId({ countryCode: 'IT', name: 'Naples', year: 1700 })).toBe('naples');
	});

	it('resolves no-code sultanates and khanates by name', () => {
		expect(resolveFlagId({ name: 'Sultanate of Aceh', year: 1700 })).toBe('aceh');
		expect(resolveFlagId({ name: 'Khanate of Kokand', year: 1800 })).toBe('kokand');
		expect(resolveFlagId({ name: 'Ashanti Empire', year: 1800 })).toBe('ashanti');
	});

	it('resolves Vietnam subdivisions by name', () => {
		expect(resolveFlagId({ countryCode: 'VN', name: 'Đại Việt', year: 1600 })).toBe('vn-dai-viet');
	});

	it('returns undefined for intentionally flagless entities', () => {
		expect(resolveFlagId({ name: 'Haudenosaunee', year: 1800 })).toBeUndefined();
		expect(resolveFlagId({ name: 'Itza Mayans', year: 1700 })).toBeUndefined();
		expect(resolveFlagId({ name: 'Unknown', year: 1900 })).toBeUndefined();
		expect(isFlagSkipped('Holy Roman Empire Minor States')).toBe(true);
	});

	it('respects inclusive era boundaries', () => {
		expect(resolveFlagId({ countryCode: 'GB', name: 'United Kingdom', year: 1707 })).toBe(
			'gb-union-1707'
		);
		expect(resolveFlagId({ countryCode: 'GB', name: 'United Kingdom', year: 1800 })).toBe(
			'gb-union-1707'
		);
		expect(resolveFlagId({ countryCode: 'GB', name: 'United Kingdom', year: 1801 })).toBe('gb');
	});

	it('every referenced flag id is custom or a two-letter flagcdn id', () => {
		for (const flagId of allReferencedFlagIds()) {
			expect(isValidFlagIdReference(flagId), `invalid flag id reference: ${flagId}`).toBe(
				true
			);
		}
	});

	it('matches name rules after stripping rank prefixes', () => {
		expect(polityNameLookupKeys('Grand Duchy of Baden')).toContain('baden');
		expect(resolveFlagId({ name: 'Grand Duchy of Baden', year: 1850 })).toBe('baden');
		expect(resolveFlagId({ countryCode: 'US', name: 'Kingdom of Hawaii', year: 1850 })).toBe(
			'hawaii'
		);
		expect(
			resolveFlagId({ countryCode: 'IT', name: 'Kingdom of Naples (Napoleonic)', year: 1810 })
		).toBe('naples');
	});

	it('resolves alias and short-form polity names', () => {
		expect(resolveFlagId({ name: 'Segu', year: 1800 })).toBe('segou');
		expect(resolveFlagId({ name: 'Konbaung Dynasty', year: 1800 })).toBe('konbaung');
		expect(resolveFlagId({ name: 'Darfur', year: 1800 })).toBe('darfur');
		expect(resolveFlagId({ name: 'Zanzibar', year: 1860 })).toBe('zanzibar');
	});

	it('resolves newly registered historical flag rules', () => {
		expect(resolveFlagId({ name: 'Duchy of Nassau', year: 1850 })).toBe('nassau');
		expect(resolveFlagId({ name: 'Kelantan', year: 1850 })).toBe('kelantan');
		expect(resolveFlagId({ name: 'Negeri Sembilan', year: 1850 })).toBe('negeri-sembilan');
		expect(resolveFlagId({ name: 'Natalia Republic', year: 1840 })).toBe('natalia-republic');
	});

	it('suppresses CN code fallback for Tibet only before its documented flag era', () => {
		expect(resolveFlagId({ countryCode: 'CN', name: 'Tibet', year: 1200 })).toBeUndefined();
		expect(shouldSuppressCodeFallback('Tibet', 1200)).toBe(true);
		expect(resolveFlagId({ countryCode: 'CN', name: 'Tibet', year: 1600 })).toBe('tibet');
		expect(resolveFlagId({ countryCode: 'CN', name: 'Tibet', year: 1700 })).toBe('tibet');
		expect(resolveFlagId({ countryCode: 'CN', name: 'Tibet', year: 1900 })).toBe('tibet');
		expect(resolveFlagId({ countryCode: 'CN', name: 'Tibet', year: 2000 })).toBe('cn');
	});

	it('allows code fallback after a name-ruled polity era ends', () => {
		expect(resolveFlagId({ countryCode: 'IT', name: 'Venice', year: 1850 })).toBeUndefined();
		expect(resolveFlagId({ countryCode: 'DE', name: 'Germany', year: 2020 })).toBe('de');
		expect(shouldSuppressCodeFallback('Germany', 2020)).toBe(false);
	});

	it('returns undefined for intentionally skip-listed polities', () => {
		expect(resolveFlagId({ name: 'Zululand', year: 1850 })).toBeUndefined();
		expect(resolveFlagId({ name: 'Chiangmai', year: 1850 })).toBeUndefined();
		expect(isFlagSkipped('Chiangmai')).toBe(true);
		expect(isFlagSkipped('Zululand')).toBe(true);
		expect(resolveFlagId({ name: 'Haudenosaunee', year: 1800 })).toBeUndefined();
	});

	it('documents out-of-window undefined results for name-ruled polities', () => {
		expect(hasNameFlagRule('Prussia')).toBe(true);
		expect(resolveFlagId({ countryCode: 'DE', name: 'Prussia', year: 1650 })).toBeUndefined();
		expect(resolveFlagId({ countryCode: 'US', name: 'United States', year: 1760 })).toBeUndefined();
		expect(resolveFlagId({ name: 'Natalia Republic', year: 1850 })).toBeUndefined();
	});

	it('strips rank prefixes without unsafe partial matches', () => {
		expect(stripRankPrefix('kingdom of naples (napoleonic)')).toBe('naples (napoleonic)');
		expect(stripRankPrefix('grand duchy of baden')).toBe('baden');
	});
});
