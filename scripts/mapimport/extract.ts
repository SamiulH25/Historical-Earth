#!/usr/bin/env node
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { FeatureCollection } from 'geojson';
import { parseCliArgs, requireArg } from './cli.js';
import { decodeImageFile } from './image.js';
import { buildColorMatcher, extractFrontLines } from './trace.js';
import { extractConfigSchema, georefRefSchema } from './types.js';

function main(): void {
	const args = parseCliArgs(process.argv.slice(2));
	const refPath = resolve(requireArg(args, 'ref'));
	const configPath = resolve(requireArg(args, 'config'));
	const outPath = resolve(requireArg(args, 'out'));

	const refRaw = JSON.parse(readFileSync(refPath, 'utf8'));
	const ref = georefRefSchema.parse(refRaw);
	const configRaw = JSON.parse(readFileSync(configPath, 'utf8'));
	const config = extractConfigSchema.parse(configRaw);

	const image = decodeImageFile(ref.image);
	if (image.width !== ref.width || image.height !== ref.height) {
		throw new Error(
			`Image dimensions ${image.width}×${image.height} do not match ref ${ref.width}×${ref.height}`
		);
	}

	const matcher = buildColorMatcher(config);
	const lines = extractFrontLines(image, ref.transform, {
		matcher,
		minComponentPixels: config.minComponentPixels,
		simplifyToleranceDeg: config.simplifyToleranceDeg,
		crop: config.crop
	});

	const geojson: FeatureCollection = {
		type: 'FeatureCollection',
		features: lines.map((line, index) => ({
			type: 'Feature',
			properties: { id: `front-${index}`, source: 'mapimport' },
			geometry: { type: 'LineString', coordinates: line.map(([lon, lat]) => [lon, lat]) }
		}))
	};

	writeFileSync(outPath, `${JSON.stringify(geojson, null, 2)}\n`, 'utf8');
	console.log(`Extracted ${lines.length} front line(s) → ${outPath}`);
}

const __dirname = dirname(fileURLToPath(import.meta.url));
if (process.argv[1] && resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url))) {
	main();
}
