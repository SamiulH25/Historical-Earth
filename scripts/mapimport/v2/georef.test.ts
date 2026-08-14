import { describe, it, expect } from 'vitest';
import { resolveGeoref } from './georef.js';

describe('resolveGeoref export', () => {
	it('is a function', () => {
		expect(typeof resolveGeoref).toBe('function');
	});
});
