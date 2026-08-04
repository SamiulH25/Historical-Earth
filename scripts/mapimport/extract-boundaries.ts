#!/usr/bin/env node
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { extractBoundaryPolygons } from './boundaries.js';
import { parseCliArgs, requireArg } from './cli.js';
import { decodeImageFile } from './image.js';
import { boundaryExtractConfigSchema, georefRefSchema } from './types.js';

function main(): void {
	const args = parseCliArgs(process.argv.slice(2));
	const refPath = resolve(requireArg(args, 'ref'));
	const configPath = resolve(requireArg(args, 'config'));
	const outPath = resolve(requireArg(args, 'out'));

	const refRaw = JSON.parse(readFileSync(refPath, 'utf8'));
	const ref = georefRefSchema.parse(refRaw);
	const configRaw = JSON.parse(readFileSync(configPath, 'utf8'));
	const config = boundaryExtractConfigSchema.parse(configRaw);

	const image = decodeImageFile(ref.image);
	if (image.width !== ref.width || image.height !== ref.height) {
		throw new Error(
			`Image dimensions ${image.width}×${image.height} do not match ref ${ref.width}×${ref.height}`
		);
	}

	const geojson = extractBoundaryPolygons(image, ref.transform, config);
	writeFileSync(outPath, `${JSON.stringify(geojson, null, 2)}\n`, 'utf8');

	const byRegion = new Map<string, number>();
	for (const feature of geojson.features) {
		const id = String(feature.properties?.regionId ?? feature.properties?.id ?? 'unknown');
		byRegion.set(id, (byRegion.get(id) ?? 0) + 1);
	}
	const summary = [...byRegion.entries()].map(([id, n]) => `${id}: ${n}`).join(', ');
	console.log(`Extracted ${geojson.features.length} boundary feature(s) (${summary}) → ${outPath}`);
}

const __dirname = dirname(fileURLToPath(import.meta.url));
if (process.argv[1] && resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url))) {
	main();
}
