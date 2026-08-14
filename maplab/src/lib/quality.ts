import { fixtureUrl } from '../lib/paths';

export interface FixtureQuality {
	colorRegions: number;
	countries: number;
	georefMaxKm: number | null;
	maxEdgeKm: number;
	mapimportCountries: string[];
	scenarioCountries: string[];
	warnings: string[];
}

export async function loadFixtureQuality(fixture: string): Promise<FixtureQuality | null> {
	try {
		const res = await fetch(fixtureUrl(fixture, 'quality.json'));
		if (!res.ok) return null;
		const data = (await res.json()) as FixtureQuality;
		return data;
	} catch {
		return null;
	}
}

export async function loadGeorefResidual(fixture: string): Promise<number | null> {
	try {
		const res = await fetch(fixtureUrl(fixture, 'ref.json'));
		if (!res.ok) return null;
		const ref = (await res.json()) as { residuals?: { maxKm: number } };
		return ref.residuals?.maxKm ?? null;
	} catch {
		return null;
	}
}
