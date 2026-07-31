#!/usr/bin/env node
/**
 * Capture README screenshots from a running dev server.
 * Usage: npm run dev   (separate terminal)
 *        node scripts/capture-screenshots.mjs
 */
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const OUT_DIR = join(__dirname, '..', 'docs', 'images');
const BASE_URL = process.env.HE_URL ?? 'http://127.0.0.1:5173';

mkdirSync(OUT_DIR, { recursive: true });

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });

console.log(`Loading ${BASE_URL}…`);
await page.goto(BASE_URL, { waitUntil: 'domcontentloaded', timeout: 120_000 });
await page.waitForTimeout(12_000);

const globePath = join(OUT_DIR, 'screenshot-globe-live.png');
await page.screenshot({ path: globePath });
console.log(`Wrote ${globePath}`);

await browser.close();
