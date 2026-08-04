#!/usr/bin/env node
/**
 * Refresh the vendored WarAtlas conflicts snapshot.
 * Data: CC BY-SA 4.0 — https://github.com/jtroll/waratlas (public/conflicts.json)
 * Run: npm run data:waratlas:refresh
 */
import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const SNAPSHOT_PATH = join(__dirname, 'data', 'conflicts.json');
const SOURCE_URL = 'https://raw.githubusercontent.com/jtroll/waratlas/main/public/conflicts.json';

async function main(): Promise<void> {
	console.log(`Fetching WarAtlas conflicts from ${SOURCE_URL}…`);
	const response = await fetch(SOURCE_URL);
	if (!response.ok) {
		throw new Error(`Failed to fetch WarAtlas conflicts: ${response.status}`);
	}
	const data = (await response.json()) as unknown[];
	const header = [
		'// WarAtlas conflicts snapshot (vendored, read-only).',
		'// Source: https://github.com/jtroll/waratlas (public/conflicts.json)',
		'// License: CC BY-SA 4.0 (data); MIT (code).',
		'// Refresh with: npm run data:waratlas:refresh'
	].join('\n');
	writeFileSync(SNAPSHOT_PATH, `${header}\n${JSON.stringify(data)}\n`, 'utf8');
	console.log(`Wrote ${SNAPSHOT_PATH} (${data.length} conflicts).`);
}

main().catch((error) => {
	console.error(error);
	process.exit(1);
});
