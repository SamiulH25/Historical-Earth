import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { CUSTOM_FLAG_IDS } from './flag-eras.js';
import { flagAssetPath, resolveFlagUrl } from './flags.js';

const FLAGS_DIR = join(process.cwd(), 'static/flags');
const SOURCES_PATH = join(FLAGS_DIR, 'sources.json');

function isPng(filePath: string): boolean {
	const buf = readFileSync(filePath);
	return buf.length >= 8 && buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47;
}

function loadSources(): Record<string, { type?: string; sourcePage?: string; license?: string }> {
	expect(existsSync(SOURCES_PATH), 'static/flags/sources.json must exist').toBe(true);
	return JSON.parse(readFileSync(SOURCES_PATH, 'utf8'));
}

describe('flag assets', () => {
	it('every custom flag id has a PNG in static/flags', () => {
		expect.assertions(CUSTOM_FLAG_IDS.size * 2);
		for (const flagId of CUSTOM_FLAG_IDS) {
			const pngPath = join(FLAGS_DIR, `${flagId}.png`);
			expect(existsSync(pngPath), `missing static/flags/${flagId}.png`).toBe(true);
			expect(isPng(pngPath), `${flagId}.png is not a valid PNG`).toBe(true);
		}
	});

	it('loader paths use .png for all custom flags', () => {
		for (const flagId of CUSTOM_FLAG_IDS) {
			expect(flagAssetPath(flagId)).toBe(`/flags/${flagId}.png`);
			expect(resolveFlagUrl(flagId)).toBe(`/flags/${flagId}.png`);
			expect(resolveFlagUrl(flagId)).not.toMatch(/\.svg$/);
		}
	});

	it('sourced authentic flags are documented in sources.json', () => {
		const sources = loadSources();
		const sourced = Object.entries(sources).filter(([, v]) => v.type === 'sourced');
		expect(sourced.length).toBeGreaterThanOrEqual(90);
		for (const [id, entry] of sourced) {
			expect(entry.sourcePage, `${id} missing sourcePage`).toBeTruthy();
			expect(entry.license, `${id} missing license`).toBeTruthy();
			expect(CUSTOM_FLAG_IDS.has(id), `sourced ${id} not in CUSTOM_FLAG_IDS`).toBe(true);
		}
	});

	it('no custom flag id relies on SVG at runtime', () => {
		for (const flagId of CUSTOM_FLAG_IDS) {
			expect(resolveFlagUrl(flagId)).toMatch(/\.png$/);
		}
	});
});
