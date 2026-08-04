import { describe, expect, it } from 'vitest';
import { LruCache } from '$lib/data/lruCache';
import {
	preparedFullKey,
	preparedPreviewKey,
	type PreparedPreviewPayload
} from '$lib/layers/preparedBorderPayload';

describe('preparedBorderKey separation', () => {
	it('preview and full keys are distinct for the same snapshot', () => {
		expect(preparedPreviewKey('1860-01-01')).toBe('preview:1860-01-01');
		expect(preparedFullKey('1860-01-01', 1860)).toBe('full:1860-01-01:1860');
		expect(preparedPreviewKey('1860-01-01')).not.toBe(preparedFullKey('1860-01-01', 1860));
	});
});

describe('preview/full cache isolation', () => {
	it('preview cache does not collide with full cache keys', () => {
		const previewCache = new LruCache<string, PreparedPreviewPayload>(4);
		const fullCache = new LruCache<string, { quality: 'full' }>(4);

		const snap = '1862-01-01';
		previewCache.set(preparedPreviewKey(snap), {
			quality: 'preview',
			snapshotDate: snap,
			borderData: { type: 'FeatureCollection', features: [] }
		});
		fullCache.set(preparedFullKey(snap, 1862), { quality: 'full' });

		expect(previewCache.get(preparedPreviewKey(snap))?.quality).toBe('preview');
		expect(fullCache.get(preparedFullKey(snap, 1862))?.quality).toBe('full');
	});
});
