import { describe, expect, it } from 'vitest';
import { shouldDenyModernIsoCode } from './historical-polity-denylist.js';

describe('historical-polity-denylist', () => {
	it('denies West African kingdoms mapped to modern states', () => {
		expect(shouldDenyModernIsoCode('Hausa States')).toBe(true);
		expect(shouldDenyModernIsoCode('Songhai Empire')).toBe(true);
		expect(shouldDenyModernIsoCode('Mwenemutapa')).toBe(true);
	});

	it('allows curated empires with era metadata', () => {
		expect(shouldDenyModernIsoCode('Mughal Empire')).toBe(false);
		expect(shouldDenyModernIsoCode('Safavid Empire')).toBe(false);
		expect(shouldDenyModernIsoCode('Ottoman Empire')).toBe(false);
	});

	it('denies generic premodern name patterns', () => {
		expect(shouldDenyModernIsoCode('Bornu Empire')).toBe(true);
		expect(shouldDenyModernIsoCode('Mossi States')).toBe(true);
	});

	it('denies anachronistic colonial labels with modern ISO hosts', () => {
		expect(shouldDenyModernIsoCode('Hispaniola (Spain)')).toBe(true);
		expect(shouldDenyModernIsoCode('Belize')).toBe(true);
		expect(shouldDenyModernIsoCode('Essequibo')).toBe(true);
	});
});
