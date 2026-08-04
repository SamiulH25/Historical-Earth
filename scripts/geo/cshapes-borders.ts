import { simplify, type Feature, type FeatureCollection } from '@turf/turf';
import { flagIdForPolity } from '../../src/lib/polity/flags.js';
import { formatPolityDisplayName } from '../../src/lib/polity/displayNames.js';
import { CSHAPES_FROM, CSHAPES_TO } from './border-era.js';
import { resolveCShapesCountryCode } from './cshapes-codes.js';
import { CSHAPES_SOURCE_ID, loadCShapes } from './fetch-cshapes.js';
import { getPolityMetadata } from './government-types.js';
import { getLeaderForYear } from './polity-leaders.js';
import { resolveLabelCentroid } from './label-anchors.js';
import { loadMergedRegionalData } from './regions/merge.js';

const PICK_ID_PREFIX = 'polity:';
const SIMPLIFY_TOLERANCE = 0.015;

export interface CShapesProperties {
	cntry_name: string;
	gwcode?: number;
	gwsyear?: number;
	gwsmonth?: number;
	gwsday?: number;
	gweyear?: number;
	gwemonth?: number;
	gweday?: number;
	status?: string;
	capname?: string;
	caplong?: number;
	caplat?: number;
}

let cachedCollection: FeatureCollection | null = null;

async function ensureCShapesCache(): Promise<FeatureCollection> {
	if (!cachedCollection) {
		cachedCollection = await loadCShapes();
	}
	return cachedCollection;
}

export function clearCShapesBuildCache(): void {
	cachedCollection = null;
}

function dateOrdinal(y: number, m: number, d: number): number {
	return y * 10_000 + (m || 1) * 100 + (d || 1);
}

/** True when the CShapes polygon is valid on January 1 of `year`. */
export function isCShapesActiveOnJan1(props: CShapesProperties, year: number): boolean {
	return isCShapesActiveOnDate(props, `${year}-01-01`);
}

/** True when the CShapes polygon is valid on the given ISO date (YYYY-MM-DD). */
export function isCShapesActiveOnDate(props: CShapesProperties, date: string): boolean {
	const [yearStr, monthStr, dayStr] = date.split('-');
	const year = Number.parseInt(yearStr, 10);
	const month = Number.parseInt(monthStr, 10);
	const day = Number.parseInt(dayStr, 10);
	const start = dateOrdinal(props.gwsyear ?? 1886, props.gwsmonth ?? 1, props.gwsday ?? 1);
	const end = dateOrdinal(props.gweyear ?? 9999, props.gwemonth ?? 12, props.gweday ?? 31);
	const target = dateOrdinal(year, month, day);
	return start <= target && end >= target;
}

function simplifyFeature(feature: Feature): Feature {
	try {
		return simplify(feature, { tolerance: SIMPLIFY_TOLERANCE, highQuality: false }) as Feature;
	} catch {
		return feature;
	}
}

function slugPolityId(name: string): string {
	return name
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/^-|-$/g, '')
		.slice(0, 48);
}

function annotateCShapesFeature(
	feature: Feature,
	year: number,
	countryCode: string | undefined,
	labelAnchors: Record<string, [number, number]>
): Feature {
	const props = feature.properties as CShapesProperties;
	const rawName = props.cntry_name;
	const displayName = formatPolityDisplayName(rawName);
	const curated = Boolean(countryCode);
	const metadata = curated ? getPolityMetadata(countryCode!, year) : null;
	const leader = curated ? getLeaderForYear(countryCode!, year) : undefined;
	const pickId = countryCode
		? `${PICK_ID_PREFIX}${countryCode}`
		: `${PICK_ID_PREFIX}cs:${slugPolityId(rawName)}`;

	const labelCentroid = resolveLabelCentroid(feature, countryCode, rawName, labelAnchors);
	const capLong = props.caplong;
	const capLat = props.caplat;

	return {
		...feature,
		id: pickId,
		properties: {
			name: displayName,
			polity: rawName,
			countryCode,
			...(metadata
				? { governmentType: metadata.governmentType, polityType: metadata.polityType }
				: {}),
			curated,
			historicalEarthId: pickId,
			snapshotYear: year,
			leaderName: leader?.leaderName,
			leaderTitle: leader?.leaderTitle,
			labelCentroidLon: labelCentroid?.lon ?? capLong,
			labelCentroidLat: labelCentroid?.lat ?? capLat,
			simplified: true,
			simplifyToleranceDeg: SIMPLIFY_TOLERANCE,
			source: CSHAPES_SOURCE_ID,
			flagId: flagIdForPolity({ countryCode, name: rawName, year }),
			cshapesGwcode: props.gwcode,
			cshapesStatus: props.status
		}
	};
}

export async function buildCShapesBorderFeatures(
	year: number,
	labelAnchors: Record<string, [number, number]>,
	date?: string
): Promise<Feature[]> {
	const collection = await ensureCShapesCache();
	const merged = await loadMergedRegionalData();
	const nameCountryCode = merged.nameCountryCode;
	const snapshotDate = date ?? `${year}-01-01`;

	const features: Feature[] = [];
	for (const raw of collection.features) {
		const props = raw.properties as CShapesProperties | null;
		if (!props?.cntry_name || !raw.geometry) continue;
		if (!isCShapesActiveOnDate(props, snapshotDate)) continue;

		const countryCode = resolveCShapesCountryCode(
			props.cntry_name,
			props.gwcode,
			nameCountryCode
		);
		const simplified = simplifyFeature(raw as Feature);
		features.push(annotateCShapesFeature(simplified, year, countryCode, labelAnchors));
	}

	return features;
}

/** Stable signature for deduplicating snapshot years with identical polity sets. */
export function cshapesPolitySetSignature(features: Feature[]): string {
	return features
		.map((f) => String(f.properties?.polity ?? f.properties?.name ?? ''))
		.sort()
		.join('|');
}

/** Years where a CShapes polity starts or ends within the era window. */
export async function deriveCShapesChangeYears(
	minYear = CSHAPES_FROM,
	maxYear = CSHAPES_TO
): Promise<number[]> {
	const collection = await ensureCShapesCache();
	const years = new Set<number>();

	for (const raw of collection.features) {
		const props = raw.properties as CShapesProperties | null;
		if (!props) continue;

		const startYear = props.gwsyear;
		const endYear = props.gweyear;
		if (startYear !== undefined && startYear >= minYear && startYear <= maxYear) {
			years.add(startYear);
		}
		if (endYear !== undefined) {
			const transition = endYear + 1;
			if (transition >= minYear && transition <= maxYear) {
				years.add(transition);
			}
		}
	}

	return [...years].sort((a, b) => a - b);
}
