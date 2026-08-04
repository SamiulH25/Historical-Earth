#!/usr/bin/env node
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { FeatureCollection } from 'geojson';
import { borderSnapshotSchema } from '../../src/lib/schemas/data.js';
import { geoJsonFeatureCollectionSchema } from '../../src/lib/schemas/data.js';
import { parseCliArgs, requireArg } from './cli.js';
import {
	frontMetaSchema,
	mapKeyframeFragmentSchema,
	type MapKeyframeFragment
} from './types.js';

function readJson(path: string): unknown {
	return JSON.parse(readFileSync(path, 'utf8'));
}

function lineFromFeature(feature: FeatureCollection['features'][number]): [number, number][] {
	if (!feature.geometry || feature.geometry.type !== 'LineString') {
		throw new Error(`Feature ${feature.properties?.id ?? '?'} is not a LineString`);
	}
	return feature.geometry.coordinates.map((c) => [c[0]!, c[1]!] as [number, number]);
}

export function buildKeyframeFragment(input: {
	date: string;
	label?: string;
	frontsGeojson: FeatureCollection;
	frontMeta?: { fronts: Array<{ id: string; sides: [string, string]; featureIndex?: number }> };
	defaultSides?: [string, string];
	borderPatch?: MapKeyframeFragment['borderPatch'];
}): MapKeyframeFragment {
	const fronts = input.frontMeta?.fronts;
	const overrides = input.frontsGeojson.features.map((feature, index) => {
		const meta = fronts?.find((f) => f.featureIndex === index) ?? fronts?.[index];
		const sides = meta?.sides ?? input.defaultSides;
		if (!sides) {
			throw new Error(
				`No side metadata for feature ${index} — provide --meta or --sides sideA,sideB`
			);
		}
		const id = meta?.id ?? (feature.properties?.id as string | undefined) ?? `front-${index}`;
		return { id, sides, line: lineFromFeature(feature) };
	});

	if (overrides.length === 0) {
		throw new Error('No front line features in GeoJSON');
	}

	return mapKeyframeFragmentSchema.parse({
		date: input.date,
		label: input.label,
		frontOverrides: overrides,
		borderPatch: input.borderPatch
	});
}

export function buildBorderSnapshot(input: {
	date: string;
	geojson: FeatureCollection;
	source: string;
}): { date: string; geojson: FeatureCollection; source: string } {
	return borderSnapshotSchema.parse({
		date: input.date,
		geojson: input.geojson,
		source: input.source
	});
}

function main(): void {
	const args = parseCliArgs(process.argv.slice(2));
	const frontsPath = resolve(requireArg(args, 'fronts'));
	const date = requireArg(args, 'date');
	const outPath = resolve(requireArg(args, 'out'));

	const frontsGeojson = geoJsonFeatureCollectionSchema.parse(readJson(frontsPath)) as FeatureCollection;

	let frontMeta: ReturnType<typeof frontMetaSchema.parse> | undefined;
	if (typeof args.meta === 'string') {
		frontMeta = frontMetaSchema.parse(readJson(resolve(args.meta)));
	}

	let defaultSides: [string, string] | undefined;
	if (typeof args.sides === 'string') {
		const parts = args.sides.split(',').map((s) => s.trim());
		if (parts.length !== 2 || !parts[0] || !parts[1]) {
			throw new Error('--sides must be two comma-separated side ids, e.g. axis,allies');
		}
		defaultSides = [parts[0], parts[1]];
	}

	const label = typeof args.label === 'string' ? args.label : undefined;

	let borderPatch: MapKeyframeFragment['borderPatch'] | undefined;
	if (typeof args['border-date'] === 'string') {
		const mode = args['border-mode'] === 'align' ? 'align' : 'supersede';
		borderPatch = { snapshotDates: [args['border-date']], mode };
	}

	const fragment = buildKeyframeFragment({
		date,
		label,
		frontsGeojson,
		frontMeta,
		defaultSides,
		borderPatch
	});

	writeFileSync(outPath, `${JSON.stringify(fragment, null, 2)}\n`, 'utf8');
	console.log(`Wrote keyframe fragment (${fragment.frontOverrides.length} front overrides) → ${outPath}`);

	if (typeof args['border-out'] === 'string') {
		const bordersPath = resolve(requireArg(args, 'borders'));
		const borderGeojson = geoJsonFeatureCollectionSchema.parse(readJson(bordersPath)) as FeatureCollection;
		const source =
			typeof args['border-source'] === 'string' ? args['border-source'] : 'mapimport-trace';
		const snapshot = buildBorderSnapshot({ date, geojson: borderGeojson, source });
		const borderOut = resolve(args['border-out']);
		writeFileSync(borderOut, `${JSON.stringify(snapshot, null, 2)}\n`, 'utf8');
		console.log(`Wrote border snapshot → ${borderOut}`);
	}
}

const __dirname = dirname(fileURLToPath(import.meta.url));
if (process.argv[1] && resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url))) {
	main();
}
