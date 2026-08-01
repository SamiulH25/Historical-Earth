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

	it('resolveFlagEra picks matching window', () => {
		const era = resolveFlagEra('CN', 1936);
		expect(era?.flagId).toBe('cn-roc');
	});
});
