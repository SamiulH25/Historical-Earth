import { describe, expect, it } from 'vitest';
import {
	resolveCuratedPickId,
	shouldUseCountryLabelAnchor,
	slugPolityId
} from './polity-label-identity.js';

describe('polity-label-identity', () => {
	it('keeps umbrella IN polities on legacy pick ids', () => {
		expect(shouldUseCountryLabelAnchor('British Raj', 'IN')).toBe(true);
		expect(resolveCuratedPickId('IN', 'British Raj')).toBe('polity:IN');
	});

	it('uses distinct pick ids for sub-national curated IN polities', () => {
		expect(shouldUseCountryLabelAnchor('Mysore', 'IN')).toBe(false);
		expect(resolveCuratedPickId('IN', 'Mysore')).toBe(`polity:IN:${slugPolityId('Mysore')}`);
		expect(resolveCuratedPickId('IN', 'Oudh')).toBe('polity:IN:oudh');
	});

	it('falls back to hb slug for uncoded basemap polities', () => {
		expect(resolveCuratedPickId(undefined, 'Some Tribal Polity')).toBe(
			'polity:hb:some-tribal-polity'
		);
	});
});
