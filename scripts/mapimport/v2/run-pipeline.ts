#!/usr/bin/env node
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseCliArgs, requireArg } from '../cli.js';
import { maxGeometryEdgeKm } from '../geometry-repair.js';
import { integrateSnapshot } from '../integrate-snapshot.js';
import { extractBordersFromFixture, georefFixture, loadPipelineConfig } from './extract.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = resolve(__dirname, '../../..');
const FIXTURES_ROOT = join(REPO_ROOT, 'scripts/mapimport/fixtures');

function main(): void {
	const args = parseCliArgs(process.argv.slice(2));
	const fixture = requireArg(args, 'fixture');
	const fixtureDir = join(FIXTURES_ROOT, fixture);
	const pipeline = loadPipelineConfig(fixtureDir);
	const forceGeoref = Boolean(args['force-georef']);
	const integrate = Boolean(args.integrate);
	const date = typeof args.date === 'string' ? args.date : '1942-06-01';

	const refPath = join(fixtureDir, 'ref.json');
	if (forceGeoref || !existsSync(refPath)) {
		const { maxKm } = georefFixture(fixtureDir, pipeline);
		console.log(`Georef max residual: ${maxKm.toFixed(1)} km`);
		if (maxKm > pipeline.maxGeorefResidualKm) {
			console.error(
				`Georef failed: ${maxKm.toFixed(1)} km > limit ${pipeline.maxGeorefResidualKm} km. Fix ${pipeline.points} and re-run.`
			);
			process.exit(1);
		}
	} else {
		const ref = JSON.parse(readFileSync(refPath, 'utf8')) as { residuals?: { maxKm: number } };
		const maxKm = ref.residuals?.maxKm ?? 0;
		console.log(`Using existing ref.json (max residual ${maxKm.toFixed(1)} km)`);
		if (maxKm > pipeline.maxGeorefResidualKm) {
			console.error(
				`Georef too poor (${maxKm.toFixed(1)} km). Run with --force-georef after fixing control points.`
			);
			process.exit(1);
		}
	}

	const { geo, pixel } = extractBordersFromFixture(fixtureDir, pipeline);
	const v2Path = join(fixtureDir, 'borders-v2.geojson');
	const pixelPath = join(fixtureDir, 'borders-pixel.geojson');
	const outPath = join(fixtureDir, 'borders.geojson');
	const geoJson = `${JSON.stringify(geo, null, 2)}\n`;
	const pixelJson = `${JSON.stringify(pixel, null, 2)}\n`;
	writeFileSync(v2Path, geoJson, 'utf8');
	writeFileSync(outPath, geoJson, 'utf8');
	writeFileSync(pixelPath, pixelJson, 'utf8');

	console.log(`Wrote ${geo.features.length} regions → ${outPath}`);
	console.log(`Wrote ${pixel.features.length} pixel regions → ${pixelPath}`);
	for (const f of geo.features) {
		const id = String(f.properties?.regionId ?? f.properties?.id ?? '?');
		if (f.geometry?.type === 'Polygon' || f.geometry?.type === 'MultiPolygon') {
			const km = maxGeometryEdgeKm(f.geometry);
			console.log(`  ${id}: max edge ${km.toFixed(0)} km`);
		}
	}

	if (integrate) {
		const result = integrateSnapshot({ fixture, date, force: true });
		console.log(`Integrated snapshot: ${result.featureCount} features → ${result.snapshotPath}`);
	}
}

if (process.argv[1] && resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url))) {
	main();
}
