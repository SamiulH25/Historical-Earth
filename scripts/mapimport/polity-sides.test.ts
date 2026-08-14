import { describe, it, expect } from 'vitest';
import { classifyWw2PolitySide, sidesCompatible } from './polity-sides.js';

describe('classifyWw2PolitySide', () => {
	it('classifies axis and allies for 1942', () => {
		expect(classifyWw2PolitySide('DE', '1942-06-01')).toBe('axis');
		expect(classifyWw2PolitySide('RU', '1942-06-01')).toBe('allies');
		expect(classifyWw2PolitySide('ES', '1942-06-01')).toBe('neutral');
	});

	it('matches region sides to polity sides', () => {
		expect(sidesCompatible('axis', 'axis')).toBe(true);
		expect(sidesCompatible('axis', 'allies')).toBe(false);
		expect(sidesCompatible('allies', 'allies')).toBe(true);
		expect(sidesCompatible('neutral', 'neutral')).toBe(true);
	});
});
