import { describe, expect, it } from 'vitest';
import { flagIdForCountryCodeAndYear, resolveFlagEra } from './flag-eras.js';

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
		expect(flagIdForCountryCodeAndYear('MX', 1600)).toBe('es');
		expect(flagIdForCountryCodeAndYear('CU', 1600)).toBe('es');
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
});
