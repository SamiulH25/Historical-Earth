import { describe, it, expect } from 'vitest';
import { readNaturalEarthIso2 } from '../../../scripts/geo/iso-codes.js';
import { inferColonialCountryCode } from '../../../scripts/geo/colonial-codes.js';

describe('readNaturalEarthIso2', () => {
	it('falls back to ISO_A2_EH when ISO_A2 is -99', () => {
		expect(readNaturalEarthIso2({ ISO_A2: '-99', ISO_A2_EH: 'FR' })).toBe('FR');
		expect(readNaturalEarthIso2({ ISO_A2: '-99', ISO_A2_EH: 'NO' })).toBe('NO');
	});

	it('prefers a valid ISO_A2 over ISO_A2_EH', () => {
		expect(readNaturalEarthIso2({ ISO_A2: 'DE', ISO_A2_EH: 'DE' })).toBe('DE');
	});
});

describe('inferColonialCountryCode', () => {
	it('maps overseas territories without using metropolitan codes', () => {
		expect(inferColonialCountryCode('Martinique (France)')).toBe('MQ');
		expect(inferColonialCountryCode('Congo (France)')).toBe('CG');
		expect(inferColonialCountryCode('Guadeloupe')).toBe('GP');
	});
});
