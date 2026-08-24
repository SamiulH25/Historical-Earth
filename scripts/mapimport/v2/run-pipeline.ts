#!/usr/bin/env node
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseCliArgs, requireArg } from '../cli.js';
import { maxGeometryEdgeKm } from '../geometry-repair.js';
import { integrateSnapshot } from '../integrate-snapshot.js';
import { extractBordersFromFixture, georefFixture, loadPipelineConfig, assignCountriesForFixture } from './extract.js';
import { buildPipelineQualityReport } from '../quality-report.js';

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
	const allFixtures =
		typeof args.fixtures === 'string'
			? args.fixtures.split(',').map((s) => s.trim()).filter(Boolean)
			: [fixture];

	const refPath = join(fixtureDir, 'ref.json');
	let georefMaxKm: number | null = null;
	if (forceGeoref || !existsSync(refPath)) {
		const { maxKm } = georefFixture(fixtureDir, pipeline);
		georefMaxKm = maxKm;
		console.log(`Georef max residual: ${maxKm.toFixed(1)} km`);
		if (maxKm > pipeline.maxGeorefResidualKm) {
			console.error(
				`Georef failed: ${maxKm.toFixed(1)} km > limit ${pipeline.maxGeorefResidualKm} km. Fix geographicBounds in pipeline.json.`
			);
			process.exit(1);
		}
	} else {
		const ref = JSON.parse(readFileSync(refPath, 'utf8')) as { residuals?: { maxKm: number } };
		georefMaxKm = ref.residuals?.maxKm ?? null;
		console.log(`Using existing ref.json (max residual ${georefMaxKm?.toFixed(1) ?? '?'} km)`);
	}

	const { geo, pixel, stats } = extractBordersFromFixture(fixtureDir, pipeline);
	const byCountry = assignCountriesForFixture(fixture, date, geo, pipeline);
	const v2Path = join(fixtureDir, 'borders-v2.geojson');
	const pixelPath = join(fixtureDir, 'borders-pixel.geojson');
	const countryPath = join(fixtureDir, 'borders-by-country.geojson');
	const outPath = join(fixtureDir, 'borders.geojson');
	const geoJson = `${JSON.stringify(geo, null, 2)}\n`;
	const pixelJson = `${JSON.stringify(pixel, null, 2)}\n`;
	const countryJson = `${JSON.stringify(byCountry, null, 2)}\n`;
	writeFileSync(v2Path, geoJson, 'utf8');
	writeFileSync(outPath, countryJson, 'utf8');
	writeFileSync(countryPath, countryJson, 'utf8');
	writeFileSync(pixelPath, pixelJson, 'utf8');

	const quality = buildPipelineQualityReport(fixture, date, geo, byCountry, georefMaxKm, stats);
	const qualityPath = join(fixtureDir, 'quality.json');
	writeFileSync(qualityPath, `${JSON.stringify(quality, null, 2)}\n`, 'utf8');

	console.log(`Wrote ${geo.features.length} color regions → ${v2Path}`);
	console.log(`Wrote ${byCountry.features.length} countries → ${countryPath}`);
	console.log(`Wrote ${pixel.features.length} pixel regions → ${pixelPath}`);
	for (const f of byCountry.features) {
		const code = String(f.properties?.countryCode ?? '?');
		const src = String(f.properties?.source ?? '');
		if (f.geometry?.type === 'Polygon' || f.geometry?.type === 'MultiPolygon') {
			const km = maxGeometryEdgeKm(f.geometry);
			console.log(`  ${code}: max edge ${km.toFixed(0)} km (${src})`);
		}
	}

	if (quality.warnings.length > 0) {
		console.log('\nQuality warnings:');
		for (const w of quality.warnings) console.log(`  ⚠ ${w}`);
	}
	console.log(`Quality report → ${qualityPath}`);

	if (integrate) {
		const result = integrateSnapshot({
			fixtures: allFixtures.length > 1 ? allFixtures : fixture,
			date,
			force: true
		});
		console.log(`Integrated snapshot: ${result.featureCount} features → ${result.snapshotPath}`);
		console.log(`  Map scan: ${result.coverage.mapimport.length} countries`);
		console.log(`  Scenario: ${result.coverage.scenario.length} countries`);
	}
}

if (process.argv[1] && resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url))) {
	main();
}
