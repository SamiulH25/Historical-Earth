import { describe, expect, it } from 'vitest';
import {
	BORDER_SNAPSHOT_MIN_YEAR,
	CLIOPATRIA_MAX,
	CSHAPES_FROM,
	CSHAPES_TO,
	getBorderEra,
	MEDIEVAL_ANCHOR_YEARS,
	MODERN_FROM
} from './border-era.js';

describe('border-era', () => {
	it('returns cliopatria for pre-1886 years', () => {
		expect(getBorderEra(1600)).toBe('cliopatria');
		expect(getBorderEra(CLIOPATRIA_MAX)).toBe('cliopatria');
	});

	it('returns cshapes for 1886–2019', () => {
		expect(getBorderEra(CSHAPES_FROM)).toBe('cshapes');
		expect(getBorderEra(1945)).toBe('cshapes');
		expect(getBorderEra(CSHAPES_TO)).toBe('cshapes');
	});

	it('returns modern from 2020 onward', () => {
		expect(getBorderEra(MODERN_FROM)).toBe('modern');
		expect(getBorderEra(2024)).toBe('modern');
	});

	it('includes medieval anchor years placeholder', () => {
		expect(MEDIEVAL_ANCHOR_YEARS).toEqual([1000, 1200, 1300, 1400, 1500]);
	});

	it('defaults snapshot min year to app timeline start', () => {
		expect(BORDER_SNAPSHOT_MIN_YEAR).toBe(1600);
	});
});
