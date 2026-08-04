#!/usr/bin/env node
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildGeorefRef, fitAffineTransform } from './affine.js';
import { parseCliArgs, requireArg } from './cli.js';
import { decodeImageFile } from './image.js';
import { controlPointsFileSchema, georefRefSchema } from './types.js';

function main(): void {
	const args = parseCliArgs(process.argv.slice(2));
	const imagePath = resolve(requireArg(args, 'image'));
	const pointsPath = resolve(requireArg(args, 'points'));
	const outPath = resolve(requireArg(args, 'out'));

	const pointsRaw = JSON.parse(readFileSync(pointsPath, 'utf8'));
	const { points } = controlPointsFileSchema.parse(pointsRaw);
	const image = decodeImageFile(imagePath);
	const transform = fitAffineTransform(points);
	const ref = buildGeorefRef(imagePath, image.width, image.height, points, transform);
	georefRefSchema.parse(ref);

	writeFileSync(outPath, `${JSON.stringify(ref, null, 2)}\n`, 'utf8');

	console.log(`Georeferenced ${imagePath} (${image.width}×${image.height})`);
	console.log(
		`Residuals — max: ${ref.residuals.maxKm.toFixed(3)} km, mean: ${ref.residuals.meanKm.toFixed(3)} km, RMS: ${ref.residuals.rmsKm.toFixed(3)} km`
	);
	console.log(`Wrote ${outPath}`);
}

const __dirname = dirname(fileURLToPath(import.meta.url));
if (process.argv[1] && resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url))) {
	main();
}
