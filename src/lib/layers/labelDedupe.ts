import type { Feature } from 'geojson';
import { isMajorEmpireName } from './labelTiers';
import { politySortKey } from './polityColors';

const PRINCELY_STATE_PATTERN = /\(.*princely state\)/i;

export type LabelCandidate = {
	feature: Feature;
	name: string;
	rawName: string;
	lon: number;
	lat: number;
	labelTier: number;
	countryCode?: string;
	polityKey: string;
};

function polityIdentityKey(props: Record<string, unknown>): string {
	const pickId = props.pickId ?? props.historicalEarthId;
	if (typeof pickId === 'string' && pickId) return pickId;
	const countryCode =
		typeof props.countryCode === 'string' ? props.countryCode.toUpperCase() : '';
	const name = String(props.name ?? props.polity ?? '').trim().toLowerCase();
	if (countryCode && name) return `${countryCode}:${name}`;
	if (name) return `name:${name}`;
	return '';
}

export function roundedAnchorKey(lon: number, lat: number, decimals = 1): string {
	const factor = 10 ** decimals;
	return `${Math.round(lon * factor) / factor},${Math.round(lat * factor) / factor}`;
}

/** Negative when `a` outranks `b` and should replace it at the same anchor. */
export function compareLabelCandidates(a: LabelCandidate, b: LabelCandidate): number {
	if (a.labelTier !== b.labelTier) return a.labelTier - b.labelTier;

	const aMajor = isMajorEmpireName(a.name) || isMajorEmpireName(a.rawName);
	const bMajor = isMajorEmpireName(b.name) || isMajorEmpireName(b.rawName);
	if (aMajor !== bMajor) return aMajor ? -1 : 1;

	const aPrincely = PRINCELY_STATE_PATTERN.test(a.rawName) || PRINCELY_STATE_PATTERN.test(a.name);
	const bPrincely = PRINCELY_STATE_PATTERN.test(b.rawName) || PRINCELY_STATE_PATTERN.test(b.name);
	if (aPrincely !== bPrincely) return aPrincely ? 1 : -1;

	const aSort = politySortKey(a.countryCode);
	const bSort = politySortKey(b.countryCode);
	if (aSort !== bSort) return bSort - aSort;

	return a.name.localeCompare(b.name);
}

export function dedupeLabelFeatures(features: Feature[]): Feature[] {
	// One label per polity (MultiPolygon fragments may share an id).
	const byPolity = new Map<string, LabelCandidate>();

	for (const feature of features) {
		const props = feature.properties ?? {};
		const polityKey = polityIdentityKey(props);
		if (!polityKey) continue;

		const candidate = toLabelCandidate(feature);
		if (!candidate) continue;

		const existing = byPolity.get(polityKey);
		if (!existing || compareLabelCandidates(candidate, existing) < 0) {
			byPolity.set(polityKey, candidate);
		}
	}

	const byAnchor = new Map<string, LabelCandidate>();

	for (const candidate of byPolity.values()) {
		const key = roundedAnchorKey(candidate.lon, candidate.lat);
		const existing = byAnchor.get(key);
		if (!existing || compareLabelCandidates(candidate, existing) < 0) {
			byAnchor.set(key, candidate);
		}
	}

	return [...byAnchor.values()].map((candidate) => candidate.feature);
}

function toLabelCandidate(feature: Feature): LabelCandidate | null {
	const props = feature.properties ?? {};
	const coords = feature.geometry?.type === 'Point' ? feature.geometry.coordinates : undefined;
	if (!coords || coords.length < 2) return null;

	const lon = Number(coords[0]);
	const lat = Number(coords[1]);
	if (!Number.isFinite(lon) || !Number.isFinite(lat)) return null;

	const rawName = String(props.polity ?? props.name ?? 'Unknown');
	const name = String(props.name ?? rawName);
	const labelTier = Number(props.labelTier);
	const countryCode =
		typeof props.countryCode === 'string' ? props.countryCode : undefined;

	return {
		feature,
		name,
		rawName,
		lon,
		lat,
		labelTier: Number.isFinite(labelTier) ? labelTier : 2,
		countryCode,
		polityKey: polityIdentityKey(props)
	};
}
