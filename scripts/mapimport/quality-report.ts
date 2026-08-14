import type { Feature, FeatureCollection } from 'geojson';
import { maxGeometryEdgeKm } from './geometry-repair.js';
import { summarizeMapimportCoverage } from './build-ww2-snapshot.js';

export interface PipelineQualityReport {
	fixture: string;
	date: string;
	georefMaxKm: number | null;
	colorRegions: number;
	countries: number;
	mapimportCountries: string[];
	scenarioCountries: string[];
	maxEdgeKm: number;
	warnings: string[];
}

function isPoly(geometry: unknown): geometry is import('geojson').Polygon | import('geojson').MultiPolygon {
	if (!geometry || typeof geometry !== 'object') return false;
	const type = (geometry as { type?: string }).type;
	return type === 'Polygon' || type === 'MultiPolygon';
}

export function buildPipelineQualityReport(
	fixture: string,
	date: string,
	extracted: FeatureCollection,
	assigned: FeatureCollection,
	georefMaxKm: number | null
): PipelineQualityReport {
	const coverage = summarizeMapimportCoverage(assigned.features);
	const warnings: string[] = [];

	if (georefMaxKm != null && georefMaxKm > 15) {
		warnings.push(`Georef residual ${georefMaxKm.toFixed(1)} km — borders may misalign`);
	}
	if (extracted.features.length > 30) {
		warnings.push(`${extracted.features.length} fragmented color regions — consider mergeAdjacent`);
	}

	let maxEdge = 0;
	for (const f of assigned.features) {
		if (!isPoly(f.geometry)) continue;
		maxEdge = Math.max(maxEdge, maxGeometryEdgeKm(f.geometry));
	}
	if (maxEdge > 80) {
		warnings.push(`Max country edge ${maxEdge.toFixed(0)} km — check for spike artifacts`);
	}
	if (coverage.scenario.length > 0) {
		warnings.push(
			`${coverage.scenario.length} countries from scenario fallback: ${coverage.scenario.join(', ')}`
		);
	}

	return {
		fixture,
		date,
		georefMaxKm,
		colorRegions: extracted.features.length,
		countries: assigned.features.length,
		mapimportCountries: coverage.mapimport,
		scenarioCountries: coverage.scenario,
		maxEdgeKm: maxEdge,
		warnings
	};
}
