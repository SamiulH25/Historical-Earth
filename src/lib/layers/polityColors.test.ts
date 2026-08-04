import { describe, expect, it } from 'vitest';
import { polityFillColor, COUNTRY_COLORS } from './polityColors';

describe('polityColors', () => {
	it('returns stable colors for country codes', () => {
		expect(polityFillColor('United States', 'US')).toBe(COUNTRY_COLORS.US);
		expect(polityFillColor('Confederate States', 'CSA')).toBe(COUNTRY_COLORS.CSA);
	});

	it('has muted atlas tones for major belligerents', () => {
		expect(COUNTRY_COLORS.US).toMatch(/^#[0-9a-f]{6}$/i);
		expect(COUNTRY_COLORS.CSA).toMatch(/^#[0-9a-f]{6}$/i);
		expect(COUNTRY_COLORS.US).not.toBe('#3d6b8e');
	});
});
