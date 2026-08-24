import type { Feature, FeatureCollection, Point } from 'geojson';
import type { Map as MapLibreMap, MapLayerMouseEvent, GeoJSONSource, ExpressionSpecification } from 'maplibre-gl';
import { get } from 'svelte/store';
import {
	formatGovernmentType,
	formatPolitySubtext,
	formatPolityType
} from '$lib/polity/governmentTypes';
import { getEraPolityMetadata } from '$lib/polity/government-eras';
import type { GovernmentType, PolityType } from '$lib/polity/governmentTypes';
import { getLeaderYearFromDate, resolveLeader } from '$lib/polity/leaders';
import { queryBorderSnapshotDateForDate, queryBorderSnapshotBySnapshotDate, queryBorderPreviewBySnapshotDate, isBorderSnapshotCached, isBorderPreviewCached, queryBorderSnapshotDates } from '$lib/data/store';
import {
	applyScrubSnapshotIndex,
	enterScrubDisplayMode,
	exitScrubDisplayMode,
	getSnapshotIndexForDate,
	isBorderScrubSourceReady,
	onBorderScrubSourceReady,
	startBorderScrubSourceLoad,
	destroyBorderScrubSource
} from '$lib/data/borderScrubSource';
import { requestMapRender } from '$lib/maplibre/map';
import {
	LAYER_BORDERS_FILL,
	LAYER_BORDERS_LINE,
	SOURCE_BORDER_LABELS,
	SOURCE_BORDERS
} from '$lib/maplibre/layerIds';
import { ensureFlagsForGeoJson, attachFlagImageMissingHandler } from '$lib/maplibre/loadFlags';
import { activeDate, isScrubbing } from '$lib/stores/timeStore';
import { formatPolityDisplayName } from '$lib/polity/displayNames';
import { flagHeroUrlForCountryCode, flagIdForCountryCode } from '$lib/polity/flags';
import { prepareBorderFeatures, sanitizeFeatureGeometry } from './borderGeometry';
import { polityFillColor, politySortKey } from './polityColors';
import {
	BORDER_LABEL_LAYER_CONFIG,
	computeFeatureAreaSqM,
	formatLabelText,
	isMajorEmpireName,
	labelSymbolSortKey,
	labelTextFieldExpression,
	labelTierForPolity,
	tierFeatureFilter
} from './labelTiers';
import { dedupeLabelFeatures } from './labelDedupe';
import {
	LABEL_HALO_COLOR,
	LABEL_HALO_WIDTH,
	LABEL_TEXT_COLOR
} from './borderStyle';
import {
	borderFillPaint,
	borderLineCasingPaint,
	borderLinePaint,
	createBorderTransitionController,
	LAYER_BORDERS_FILL_PREV,
	LAYER_BORDERS_LINE_CASING,
	LAYER_BORDERS_LINE_CASING_PREV,
	LAYER_BORDERS_LINE_PREV,
	SOURCE_BORDERS_PREV
} from './borderTransitions';
import { applyWarBorderPatchOpacity } from './borderWarPatch';
import { registerPickable, unregisterPickable, notifyPickablesChanged } from './entityRegistry';
import { createLayerDateScheduler } from './layerDateScheduler';
import { perfMark, perfSetSnapshot } from './perfHooks';
import {
	type PreparedBorderPayload,
	type PreparedPreviewPayload,
	type BorderQuality,
	preparedFullKey,
	preparedPreviewKey,
	preparedScrubKey
} from './preparedBorderPayload';
import { LruCache } from '$lib/data/lruCache';
import type { LayerHandle, RichCardContent } from './types';
import { PICK_ID_PROPERTY } from './types';

const PICK_ID_PREFIX = 'polity:';

const EMPTY_FC: FeatureCollection = { type: 'FeatureCollection', features: [] };

const PREPARED_CACHE_MAX = 12;
const PREVIEW_CACHE_MAX = 24;
const SCRUB_SETDATA_INTERVAL_MS = 66;
const SCRUB_FETCH_INTERVAL_MS = 80;

const LEGACY_LABEL_LAYERS = [
	'border-labels',
	'border-label-subtext',
	'border-flags',
	'border-flags-t0',
	'border-flags-t1',
	'border-flags-t2',
	'border-flags-t3'
] as const;

function clearBorderDataCaches(): void {
	// no-op — prepared cache cleared in destroy
}

function formatSnapshotDateLabel(date: string): string {
	const [year] = date.split('-');
	return `Borders · ${year}`;
}

function countFrancePolities(features: FeatureCollection['features']): number {
	let count = 0;
	for (const feature of features) {
		const props = feature.properties ?? {};
		const name = String(props.name ?? props.polity ?? '').trim();
		if (/^france$/i.test(name)) count++;
	}
	return count;
}

function borderStatsFromCollection(data: FeatureCollection): {
	borderFeatureCount: number;
	borderFranceCount: number;
	borderLabelCount: number;
} {
	return {
		borderFeatureCount: data.features.length,
		borderFranceCount: countFrancePolities(data.features),
		borderLabelCount: 0
	};
}

function resolvePolityMetadata(
	countryCode: string | undefined,
	leaderYear: number,
	bakedGovernmentType: string | undefined,
	bakedPolityType: string | undefined
): { governmentType: string; polityType: string } {
	const fallback = {
		governmentType: (bakedGovernmentType ?? 'republic') as GovernmentType,
		polityType: (bakedPolityType ?? 'nation') as PolityType
	};
	if (!countryCode) return fallback;
	return getEraPolityMetadata(countryCode, leaderYear, fallback);
}

function resolvePolityFlagId(
	rawName: string,
	countryCode: string | undefined,
	leaderYear: number,
	bakedFlagId: unknown
): string | undefined {
	if (typeof bakedFlagId === 'string' && bakedFlagId) return bakedFlagId;
	return flagIdForCountryCode(countryCode, leaderYear, rawName);
}

function buildPolityCard(
	name: string,
	countryCode: string | undefined,
	governmentType: string | undefined,
	polityType: string | undefined,
	leaderTitle: string | undefined,
	leaderName: string | undefined,
	snapshotDate: string,
	leaderYear: number
): RichCardContent {
	const govLabel = formatGovernmentType(governmentType);
	const polityLabel = formatPolityType(polityType);
	const summary =
		polityType && polityType !== 'nation'
			? `${name} is a ${polityLabel} governed as a ${govLabel}.`
			: `${name} is governed as a ${govLabel}.`;

	return {
		title: name,
		summary,
		dateLabel: formatSnapshotDateLabel(snapshotDate),
		governmentType,
		polityType,
		leaderName,
		leaderTitle,
		imageUrl: flagHeroUrlForCountryCode(countryCode, leaderYear, name)
	};
}

function enrichPreviewGeometry(feature: Feature, snapshotYear: number): Feature | null {
	const cleaned = sanitizeFeatureGeometry(feature);
	if (!cleaned) return null;

	const props = cleaned.properties ?? {};
	const rawName = String(props.name ?? props.polity ?? props.NAME ?? 'Unknown');
	const name = formatPolityDisplayName(rawName);
	const countryCode = typeof props.countryCode === 'string' ? props.countryCode : undefined;
	const pickId =
		typeof props.historicalEarthId === 'string'
			? props.historicalEarthId
			: countryCode
				? `${PICK_ID_PREFIX}${countryCode}`
				: `${PICK_ID_PREFIX}${name}`;

	return {
		...cleaned,
		id: pickId,
		properties: {
			...props,
			name,
			[PICK_ID_PROPERTY]: pickId,
			fillColor: polityFillColor(name, countryCode),
			sortKey: politySortKey(countryCode)
		}
	};
}

function enrichBorderGeometry(feature: Feature, leaderYear: number): Feature | null {
	const cleaned = sanitizeFeatureGeometry(feature);
	if (!cleaned) return null;

	const props = cleaned.properties ?? {};
	const rawName = String(props.name ?? props.polity ?? props.NAME ?? 'Unknown');
	const name = formatPolityDisplayName(rawName);
	const countryCode = typeof props.countryCode === 'string' ? props.countryCode : undefined;
	const flagId = resolvePolityFlagId(rawName, countryCode, leaderYear, props.flagId);
	const pickId =
		typeof props.historicalEarthId === 'string'
			? props.historicalEarthId
			: countryCode
				? `${PICK_ID_PREFIX}${countryCode}`
				: `${PICK_ID_PREFIX}${name}`;

	return {
		...cleaned,
		id: pickId,
		properties: {
			...props,
			name,
			[PICK_ID_PROPERTY]: pickId,
			fillColor: polityFillColor(name, countryCode),
			sortKey: politySortKey(countryCode),
			flagId
		}
	};
}

function registerBorderPickables(
	geojson: FeatureCollection,
	activeDate: string,
	snapshotDate: string
): Array<{ pickId: string; card: RichCardContent }> {
	const leaderYear = getLeaderYearFromDate(activeDate);
	const pickables: Array<{ pickId: string; card: RichCardContent }> = [];

	for (const feature of geojson.features) {
		const props = feature.properties ?? {};
		const rawName = String(props.polity ?? props.name ?? 'Unknown');
		const name = formatPolityDisplayName(rawName);
		const countryCode =
			typeof props.countryCode === 'string' ? props.countryCode : undefined;
		const governmentType =
			typeof props.governmentType === 'string' ? props.governmentType : undefined;
		const polityType =
			typeof props.polityType === 'string' ? props.polityType : undefined;
		const pickId =
			typeof props[PICK_ID_PROPERTY] === 'string' ? props[PICK_ID_PROPERTY] : undefined;
		if (!pickId) continue;

		const leader = resolveLeader(rawName, countryCode, leaderYear);
		const metadata = resolvePolityMetadata(
			countryCode,
			leaderYear,
			governmentType,
			polityType
		);
		const card = buildPolityCard(
			name,
			countryCode,
			metadata.governmentType,
			metadata.polityType,
			leader?.leaderTitle,
			leader?.leaderName,
			snapshotDate,
			leaderYear
		);
		pickables.push({ pickId, card });
	}

	return pickables;
}

function buildLabelFeatures(geojson: FeatureCollection, activeDate: string): FeatureCollection {
	const leaderYear = getLeaderYearFromDate(activeDate);
	const features: Feature[] = [];

	for (const feature of geojson.features) {
		const props = feature.properties ?? {};
		const lon = Number(props.labelCentroidLon);
		const lat = Number(props.labelCentroidLat);
		if (!Number.isFinite(lon) || !Number.isFinite(lat)) continue;

		const rawName = String(props.polity ?? props.name ?? 'Unknown');
		const name = formatPolityDisplayName(rawName);
		const curated = props.curated === true;
		const countryCode =
			typeof props.countryCode === 'string' ? props.countryCode : undefined;
		const flagId = resolvePolityFlagId(rawName, countryCode, leaderYear, props.flagId);
		const major =
			isMajorEmpireName(name) || isMajorEmpireName(rawName);
		// Scenario / pre-1886 polities often lack curated=true; keep any feature that
		// already has a centroid and a resolvable flag rather than dropping silently.
		if (!curated && !major && !flagId) continue;

		const governmentType =
			typeof props.governmentType === 'string' ? props.governmentType : undefined;
		const polityType =
			typeof props.polityType === 'string' ? props.polityType : undefined;
		const leader = resolveLeader(rawName, countryCode, leaderYear);
		const bakedLeaderName =
			typeof props.leaderName === 'string' ? props.leaderName : undefined;
		const bakedLeaderTitle =
			typeof props.leaderTitle === 'string' ? props.leaderTitle : undefined;
		const treatAsCurated = curated || Boolean(flagId && (bakedLeaderName || bakedLeaderTitle));
		const leaderName = treatAsCurated
			? bakedLeaderName ?? leader?.leaderName
			: leader?.leaderName ?? bakedLeaderName;
		const leaderTitle = treatAsCurated
			? bakedLeaderTitle ?? leader?.leaderTitle
			: leader?.leaderTitle ?? bakedLeaderTitle;
		const metadata = treatAsCurated
			? resolvePolityMetadata(countryCode, leaderYear, governmentType, polityType)
			: null;
		const subtext = treatAsCurated
			? formatPolitySubtext(
					countryCode === 'GL' && leaderYear < 1953 ? undefined : metadata?.governmentType,
					leaderTitle,
					leaderName
				)
			: leaderName
				? `${leaderTitle?.trim() || 'Leader'} ${leaderName}`
				: bakedLeaderName
					? `${bakedLeaderTitle?.trim() || 'Leader'} ${bakedLeaderName}`
					: '';
		const pickId =
			typeof props[PICK_ID_PROPERTY] === 'string' ? props[PICK_ID_PROPERTY] : undefined;
		const areaSqM = computeFeatureAreaSqM(feature);
		const labelTier = labelTierForPolity(name, countryCode, areaSqM);

		features.push({
			type: 'Feature',
			id: pickId ?? `${name}-label`,
			geometry: { type: 'Point', coordinates: [lon, lat] } satisfies Point,
			properties: {
				name,
				subtext,
				labelText: formatLabelText(name, subtext),
				countryCode,
				...(flagId ? { flagId } : {}),
				labelTier,
				[PICK_ID_PROPERTY]: pickId
			}
		});

		// Optional occupation annotations (e.g. General Government inside merged DE).
		const annotations = props.occupationAnnotations;
		if (Array.isArray(annotations)) {
			for (const raw of annotations) {
				if (!raw || typeof raw !== 'object') continue;
				const ann = raw as Record<string, unknown>;
				const annName = typeof ann.name === 'string' ? ann.name : null;
				const annLon = Number(ann.lon);
				const annLat = Number(ann.lat);
				if (!annName || !Number.isFinite(annLon) || !Number.isFinite(annLat)) continue;
				const annFlag =
					typeof ann.flagId === 'string' && ann.flagId
						? ann.flagId
						: undefined;
				const annSub =
					typeof ann.subtext === 'string' ? ann.subtext : 'Occupied territory';
				features.push({
					type: 'Feature',
					id: `${pickId ?? name}-occ-${annName}`,
					geometry: { type: 'Point', coordinates: [annLon, annLat] } satisfies Point,
					properties: {
						name: annName,
						subtext: annSub,
						labelText: formatLabelText(annName, annSub),
						countryCode: typeof ann.countryCode === 'string' ? ann.countryCode : undefined,
						...(annFlag ? { flagId: annFlag } : {}),
						labelTier: 1,
						[PICK_ID_PROPERTY]: `${pickId ?? name}:occ:${annName}`
					}
				});
			}
		}
	}

	const deduped = dedupeLabelFeatures(features);
	return { type: 'FeatureCollection', features: deduped };
}

const flagOpacity: ExpressionSpecification = [
	'case',
	['!', ['has', 'flagId']],
	0,
	['==', ['get', 'flagId'], ''],
	0,
	1
];

function removeLegacyBorderSymbolLayers(map: MapLibreMap): void {
	for (const layerId of LEGACY_LABEL_LAYERS) {
		if (map.getLayer(layerId)) map.removeLayer(layerId);
	}
}

const tierTextSize: ExpressionSpecification = [
	'interpolate',
	['linear'],
	['zoom'],
	1,
	[
		'case',
		['!', ['has', 'labelTier']],
		11,
		['==', ['get', 'labelTier'], 0],
		11,
		['==', ['get', 'labelTier'], 1],
		9,
		['==', ['get', 'labelTier'], 2],
		8,
		7
	],
	2.5,
	[
		'case',
		['!', ['has', 'labelTier']],
		12,
		['==', ['get', 'labelTier'], 0],
		12,
		['==', ['get', 'labelTier'], 1],
		10,
		['==', ['get', 'labelTier'], 2],
		9,
		8
	],
	4,
	[
		'case',
		['!', ['has', 'labelTier']],
		13,
		['==', ['get', 'labelTier'], 0],
		14,
		['==', ['get', 'labelTier'], 1],
		12,
		['==', ['get', 'labelTier'], 2],
		10,
		9
	],
	6,
	[
		'case',
		['!', ['has', 'labelTier']],
		14,
		['==', ['get', 'labelTier'], 0],
		15,
		['==', ['get', 'labelTier'], 1],
		13,
		['==', ['get', 'labelTier'], 2],
		11,
		10
	]
];

const tierFlagSize: ExpressionSpecification = [
	'interpolate',
	['linear'],
	['zoom'],
	1,
	[
		'case',
		['!', ['has', 'labelTier']],
		0.48,
		['==', ['get', 'labelTier'], 0],
		0.52,
		['==', ['get', 'labelTier'], 1],
		0.42,
		['==', ['get', 'labelTier'], 2],
		0.36,
		0.32
	],
	2.5,
	[
		'case',
		['!', ['has', 'labelTier']],
		0.56,
		['==', ['get', 'labelTier'], 0],
		0.6,
		['==', ['get', 'labelTier'], 1],
		0.5,
		['==', ['get', 'labelTier'], 2],
		0.42,
		0.36
	],
	4,
	[
		'case',
		['!', ['has', 'labelTier']],
		0.64,
		['==', ['get', 'labelTier'], 0],
		0.7,
		['==', ['get', 'labelTier'], 1],
		0.58,
		['==', ['get', 'labelTier'], 2],
		0.48,
		0.4
	],
	6,
	[
		'case',
		['!', ['has', 'labelTier']],
		0.72,
		['==', ['get', 'labelTier'], 0],
		0.78,
		['==', ['get', 'labelTier'], 1],
		0.66,
		['==', ['get', 'labelTier'], 2],
		0.54,
		0.44
	]
];

function addBorderSymbolLayer(map: MapLibreMap, layer: Parameters<MapLibreMap['addLayer']>[0]): boolean {
	try {
		map.addLayer(layer);
	} catch (error) {
		console.warn(`Failed to add border symbol layer ${layer.id}`, error);
		return false;
	}
	if (!map.getLayer(layer.id)) {
		console.warn(
			`MapLibre rejected border symbol layer ${layer.id} — check layout/paint expressions.`
		);
		return false;
	}
	return true;
}

function ensureBorderLayers(map: MapLibreMap): void {
	removeLegacyBorderSymbolLayers(map);

	if (!map.getSource(SOURCE_BORDERS_PREV)) {
		map.addSource(SOURCE_BORDERS_PREV, {
			type: 'geojson',
			data: EMPTY_FC,
			generateId: false,
			promoteId: PICK_ID_PROPERTY
		});
	}

	if (!map.getSource(SOURCE_BORDERS)) {
		map.addSource(SOURCE_BORDERS, {
			type: 'geojson',
			data: EMPTY_FC,
			generateId: false,
			promoteId: PICK_ID_PROPERTY
		});
	}

	if (!map.getSource(SOURCE_BORDER_LABELS)) {
		map.addSource(SOURCE_BORDER_LABELS, {
			type: 'geojson',
			data: EMPTY_FC,
			generateId: false
		});
	}

	if (!map.getLayer(LAYER_BORDERS_LINE_CASING_PREV)) {
		map.addLayer({
			id: LAYER_BORDERS_LINE_CASING_PREV,
			type: 'line',
			source: SOURCE_BORDERS_PREV,
			paint: borderLineCasingPaint,
			layout: { 'line-join': 'round', 'line-cap': 'round' }
		});
	}
	if (!map.getLayer(LAYER_BORDERS_FILL_PREV)) {
		map.addLayer({
			id: LAYER_BORDERS_FILL_PREV,
			type: 'fill',
			source: SOURCE_BORDERS_PREV,
			paint: borderFillPaint,
			layout: { 'fill-sort-key': ['get', 'sortKey'] }
		});
	}
	if (!map.getLayer(LAYER_BORDERS_LINE_PREV)) {
		map.addLayer({
			id: LAYER_BORDERS_LINE_PREV,
			type: 'line',
			source: SOURCE_BORDERS_PREV,
			paint: borderLinePaint,
			layout: { 'line-join': 'round', 'line-cap': 'round' }
		});
	}
	if (!map.getLayer(LAYER_BORDERS_FILL)) {
		map.addLayer({
			id: LAYER_BORDERS_FILL,
			type: 'fill',
			source: SOURCE_BORDERS,
			paint: borderFillPaint,
			layout: { 'fill-sort-key': ['get', 'sortKey'] }
		});
	}
	if (!map.getLayer(LAYER_BORDERS_LINE_CASING)) {
		map.addLayer(
			{
				id: LAYER_BORDERS_LINE_CASING,
				type: 'line',
				source: SOURCE_BORDERS,
				paint: borderLineCasingPaint,
				layout: { 'line-join': 'round', 'line-cap': 'round' }
			},
			LAYER_BORDERS_FILL
		);
	}
	if (!map.getLayer(LAYER_BORDERS_LINE)) {
		map.addLayer({
			id: LAYER_BORDERS_LINE,
			type: 'line',
			source: SOURCE_BORDERS,
			paint: borderLinePaint,
			layout: { 'line-join': 'round', 'line-cap': 'round' }
		});
	}

	for (const { id } of BORDER_LABEL_LAYER_CONFIG) {
		if (map.getLayer(id)) map.removeLayer(id);
	}

	for (const { tier, id, minzoom } of BORDER_LABEL_LAYER_CONFIG) {
		addBorderSymbolLayer(map, {
			id,
			type: 'symbol',
			source: SOURCE_BORDER_LABELS,
			minzoom,
			filter: tierFeatureFilter(tier),
			layout: {
				'icon-image': ['get', 'flagId'],
				'icon-size': tierFlagSize,
				'icon-anchor': 'bottom',
				'icon-offset': [0, 0],
				'icon-allow-overlap': false,
				'icon-ignore-placement': false,
				'icon-optional': true,
				'text-field': labelTextFieldExpression,
				'text-font': ['Noto Sans Bold'],
				'text-size': tierTextSize,
				'text-anchor': 'top',
				'text-offset': [0, 0.15],
				'text-allow-overlap': false,
				'text-ignore-placement': false,
				'text-optional': false,
				'text-max-width': 12,
				'text-line-height': 1.15,
				'text-padding': 4,
				'symbol-sort-key': labelSymbolSortKey
			},
			paint: {
				'icon-opacity': flagOpacity,
				'text-color': LABEL_TEXT_COLOR,
				'text-halo-color': LABEL_HALO_COLOR,
				'text-halo-width': LABEL_HALO_WIDTH,
				'text-opacity': 1
			}
		});
	}

	syncBorderLabelStyle(map);
}

function syncBorderLabelStyle(map: MapLibreMap): void {
	for (const { id } of BORDER_LABEL_LAYER_CONFIG) {
		if (!map.getLayer(id)) continue;
		map.setLayoutProperty(id, 'icon-size', tierFlagSize);
		map.setLayoutProperty(id, 'icon-anchor', 'bottom');
		map.setLayoutProperty(id, 'icon-offset', [0, 0]);
		map.setLayoutProperty(id, 'icon-allow-overlap', false);
		map.setLayoutProperty(id, 'icon-ignore-placement', false);
		map.setLayoutProperty(id, 'icon-optional', true);
		map.setLayoutProperty(id, 'text-field', labelTextFieldExpression);
		map.setLayoutProperty(id, 'text-font', ['Noto Sans Bold']);
		map.setLayoutProperty(id, 'text-size', tierTextSize);
		map.setLayoutProperty(id, 'text-anchor', 'top');
		map.setLayoutProperty(id, 'text-offset', [0, 0.15]);
		map.setLayoutProperty(id, 'text-allow-overlap', false);
		map.setLayoutProperty(id, 'text-ignore-placement', false);
		map.setLayoutProperty(id, 'text-optional', false);
		map.setLayoutProperty(id, 'symbol-sort-key', labelSymbolSortKey);
		map.setPaintProperty(id, 'icon-opacity', flagOpacity);
		map.setPaintProperty(id, 'text-color', LABEL_TEXT_COLOR);
		map.setPaintProperty(id, 'text-halo-color', LABEL_HALO_COLOR);
		map.setPaintProperty(id, 'text-halo-width', LABEL_HALO_WIDTH);
		map.setPaintProperty(id, 'text-opacity', 1);
	}
}

function setGeoJsonSource(map: MapLibreMap, sourceId: string, data: FeatureCollection): void {
	const source = map.getSource(sourceId) as GeoJSONSource | undefined;
	if (source) {
		source.setData(data);
	}
}

export function createBorderLayer(map: MapLibreMap): LayerHandle {
	if (import.meta.env.DEV) {
		(globalThis as typeof globalThis & { __HE_MAP__?: MapLibreMap }).__HE_MAP__ = map;
	}
	clearBorderDataCaches();
	ensureBorderLayers(map);
	const detachFlagImageMissing = attachFlagImageMissingHandler(map);

	let activeSnapshotDate: string | null = null;
	let activeLeaderYear: number | null = null;
	let displayQuality: BorderQuality = 'full';
	let registeredPickIds: string[] = [];
	let hoveredFeatureId: string | number | null = null;
	let hoverRaf: number | null = null;
	let lastBorderData: FeatureCollection | null = null;
	let hasDisplayedSnapshot = false;
	let skipNextAnimation = false;
	let fullApplyGeneration = 0;
	let fullLoadAbort: AbortController | null = null;

	const transition = createBorderTransitionController(map, () => get(isScrubbing));

	function clearRegisteredPickables(): void {
		for (const id of registeredPickIds) {
			unregisterPickable(id);
		}
		registeredPickIds = [];
	}

	function clearHover(): void {
		if (hoveredFeatureId !== null) {
			map.setFeatureState(
				{ source: SOURCE_BORDERS, id: hoveredFeatureId },
				{ hover: false }
			);
			hoveredFeatureId = null;
		}
		map.getCanvas().style.cursor = '';
	}

	const previewCache = new LruCache<string, PreparedPreviewPayload>(PREVIEW_CACHE_MAX);
	const fullCache = new LruCache<string, PreparedBorderPayload>(PREPARED_CACHE_MAX);
	let pendingPreview: PreparedPreviewPayload | null = null;
	let pendingScrubDate: string | null = null;
	let throttleRaf: number | null = null;
	let scrubFilterRaf: number | null = null;
	let lastFilterAt = 0;
	let activeScrubIndex: number | null = null;
	let lastPreviewSetDataAt = 0;
	let lastScrubFetchAt = 0;
	let snapshotDateList: string[] | null = null;

	function snapshotYear(snapshotDate: string): number {
		return Number(snapshotDate.slice(0, 4));
	}

	function applyScrubFilterSync(date: string, force = false): boolean {
		if (!isBorderScrubSourceReady()) return false;

		const snapshotDateKey = queryBorderSnapshotDateForDate(date);
		if (!snapshotDateKey) return false;

		const snapshotIndex = getSnapshotIndexForDate(date);
		if (snapshotIndex === null) return false;

		if (
			!force &&
			snapshotIndex === activeScrubIndex &&
			displayQuality === 'scrub-filter'
		) {
			return true;
		}

		if (!force) {
			const now = performance.now();
			if (now - lastFilterAt < SCRUB_SETDATA_INTERVAL_MS) {
				pendingScrubDate = date;
				scheduleScrubFilter();
				return true;
			}
		}

		pendingScrubDate = null;
		enterScrubDisplayMode(map);
		// Scrub path only updates polygon filters — clear stale full-quality labels/flags.
		setGeoJsonSource(map, SOURCE_BORDER_LABELS, EMPTY_FC);
		applyScrubSnapshotIndex(map, snapshotIndex);

		lastFilterAt = performance.now();
		clearHover();
		transition.settleInstant();
		displayQuality = 'scrub-filter';
		activeScrubIndex = snapshotIndex;
		activeSnapshotDate = snapshotDateKey;
		hasDisplayedSnapshot = true;

		perfSetSnapshot({
			displayedSnapshotDate: snapshotDateKey,
			resolvedSnapshotDate: snapshotDateKey,
			displayQuality: 'scrub-filter',
			requestedDate: date
		});

		requestMapRender(map);
		return true;
	}

	function scheduleScrubFilter(): void {
		if (scrubFilterRaf !== null) return;
		scrubFilterRaf = requestAnimationFrame(() => {
			scrubFilterRaf = null;
			if (!get(isScrubbing)) return;

			const target = pendingScrubDate ?? get(activeDate);
			pendingScrubDate = null;

			if (isBorderScrubSourceReady()) {
				if (!applyScrubFilterSync(target, false)) {
					dateScheduler.schedule(target);
				}
			} else {
				dateScheduler.schedule(target);
			}

			if (get(isScrubbing) && pendingScrubDate !== null) {
				scheduleScrubFilter();
			}
		});
	}

	function shouldFetchPreviewDuringScrub(snapshotDateKey: string): boolean {
		if (isBorderPreviewCached(snapshotDateKey) || previewCache.has(preparedPreviewKey(snapshotDateKey))) {
			return true;
		}
		const now = performance.now();
		if (now - lastScrubFetchAt >= SCRUB_FETCH_INTERVAL_MS) {
			lastScrubFetchAt = now;
			return true;
		}
		return false;
	}

	function prefetchNeighborPreviews(snapshotDate: string): void {
		if (!snapshotDateList) snapshotDateList = queryBorderSnapshotDates();
		const idx = snapshotDateList.indexOf(snapshotDate);
		if (idx < 0) return;

		for (const neighbor of [snapshotDateList[idx + 1], snapshotDateList[idx - 1]].filter(
			(d): d is string => Boolean(d)
		)) {
			const key = preparedPreviewKey(neighbor);
			if (previewCache.has(key) || isBorderPreviewCached(neighbor)) continue;
			void queryBorderPreviewBySnapshotDate(neighbor)
				.then((snapshot) => {
					if (!snapshot || previewCache.has(key)) return;
					preparePreviewPayload(snapshot);
				})
				.catch(() => {
					/* prefetch is best-effort */
				});
		}
	}

	function preparePreviewPayload(snapshot: {
		date: string;
		geojson: FeatureCollection;
	}): PreparedPreviewPayload {
		const key = preparedPreviewKey(snapshot.date);
		const cached = previewCache.get(key);
		if (cached) return cached;

		const year = snapshotYear(snapshot.date);
		const enrichStart = performance.now();
		const features = snapshot.geojson.features
			.map((feature) => enrichPreviewGeometry(feature as Feature, year))
			.filter((feature): feature is Feature => feature !== null);

		const borderData: FeatureCollection = {
			type: 'FeatureCollection',
			features: prepareBorderFeatures(features)
		};
		perfMark('preview-enrich', {
			durationMs: performance.now() - enrichStart,
			snapshotDate: snapshot.date
		});

		const payload: PreparedPreviewPayload = {
			quality: 'preview',
			snapshotDate: snapshot.date,
			borderData
		};
		previewCache.set(key, payload);
		return payload;
	}

	function prepareFullPayload(
		snapshot: { date: string; geojson: FeatureCollection },
		date: string,
		leaderYear: number
	): PreparedBorderPayload {
		const key = preparedFullKey(snapshot.date, leaderYear);
		const cached = fullCache.get(key);
		if (cached) return cached;

		const enrichStart = performance.now();
		const features = snapshot.geojson.features
			.map((feature) => enrichBorderGeometry(feature as Feature, leaderYear))
			.filter((feature): feature is Feature => feature !== null);

		const borderData: FeatureCollection = {
			type: 'FeatureCollection',
			features: prepareBorderFeatures(features)
		};
		perfMark('enrich', {
			durationMs: performance.now() - enrichStart,
			snapshotDate: snapshot.date
		});

		const labelStart = performance.now();
		const labelData = buildLabelFeatures(borderData, date);
		perfMark('labels', {
			durationMs: performance.now() - labelStart,
			snapshotDate: snapshot.date
		});

		const pickableStart = performance.now();
		const pickables = registerBorderPickables(borderData, date, snapshot.date);
		perfMark('pickables', {
			durationMs: performance.now() - pickableStart,
			snapshotDate: snapshot.date
		});

		const payload: PreparedBorderPayload = {
			quality: 'full',
			snapshotDate: snapshot.date,
			leaderYear,
			borderData,
			labelData,
			pickables
		};
		fullCache.set(key, payload);
		return payload;
	}

	function applyPreviewToMap(payload: PreparedPreviewPayload, force: boolean): void {
		if (!force) {
			const now = performance.now();
			if (now - lastPreviewSetDataAt < SCRUB_SETDATA_INTERVAL_MS) {
				pendingPreview = payload;
				scheduleThrottledPreviewApply();
				return;
			}
		}

		pendingPreview = null;
		lastPreviewSetDataAt = performance.now();

		if (
			payload.snapshotDate === activeSnapshotDate &&
			displayQuality === 'preview'
		) {
			return;
		}

		clearHover();
		ensureBorderLayers(map);

		const setDataStart = performance.now();
		setGeoJsonSource(map, SOURCE_BORDERS, payload.borderData);
		// Preview path skips label rebuild — clear so prior full labels/flags cannot linger.
		setGeoJsonSource(map, SOURCE_BORDER_LABELS, EMPTY_FC);
		perfMark('preview-setData', {
			durationMs: performance.now() - setDataStart,
			snapshotDate: payload.snapshotDate
		});

		transition.settleInstant();
		displayQuality = 'preview';
		activeSnapshotDate = payload.snapshotDate;
		lastBorderData = payload.borderData;
		hasDisplayedSnapshot = true;

		perfSetSnapshot({
			displayedSnapshotDate: payload.snapshotDate,
			resolvedSnapshotDate: payload.snapshotDate,
			displayQuality: 'preview',
			...borderStatsFromCollection(payload.borderData)
		});

		applyWarBorderPatchOpacity(map, payload.snapshotDate);
		requestMapRender(map);
		prefetchNeighborPreviews(payload.snapshotDate);
	}

	function applyFullPayloadToMap(
		payload: PreparedBorderPayload,
		snapshotChanged: boolean,
		previousSnapshotDate: string | null,
		animate: boolean
	): void {
		clearRegisteredPickables();
		clearHover();

		for (const { pickId, card } of payload.pickables) {
			registerPickable(pickId, card);
		}
		registeredPickIds = payload.pickables.map((p) => p.pickId);
		notifyPickablesChanged();

		displayQuality = 'full';
		activeSnapshotDate = payload.snapshotDate;
		activeLeaderYear = payload.leaderYear;

		exitScrubDisplayMode(map);
		ensureBorderLayers(map);

		if (lastBorderData && snapshotChanged && previousSnapshotDate !== null && animate) {
			setGeoJsonSource(map, SOURCE_BORDERS_PREV, lastBorderData);
		}

		const setDataStart = performance.now();
		setGeoJsonSource(map, SOURCE_BORDERS, payload.borderData);
		setGeoJsonSource(map, SOURCE_BORDER_LABELS, payload.labelData);
		perfMark('setData', {
			durationMs: performance.now() - setDataStart,
			snapshotDate: payload.snapshotDate
		});

		transition.beginSnapshotChange(
			hasDisplayedSnapshot && snapshotChanged && animate && !skipNextAnimation
		);
		skipNextAnimation = false;

		lastBorderData = payload.borderData;
		hasDisplayedSnapshot = true;

		perfSetSnapshot({
			displayedSnapshotDate: payload.snapshotDate,
			resolvedSnapshotDate: payload.snapshotDate,
			displayQuality: 'full',
			...borderStatsFromCollection(payload.borderData),
			borderLabelCount: payload.labelData.features.length
		});

		applyWarBorderPatchOpacity(map, payload.snapshotDate);
		requestMapRender(map);
		void ensureFlagsForGeoJson(map, payload.labelData, payload.leaderYear).then(() => {
			requestMapRender(map);
		});
	}

	function scheduleThrottledPreviewApply(): void {
		if (throttleRaf !== null) return;
		throttleRaf = requestAnimationFrame(() => {
			throttleRaf = null;
			if (!pendingPreview || !get(isScrubbing)) return;

			const now = performance.now();
			if (now - lastPreviewSetDataAt < SCRUB_SETDATA_INTERVAL_MS) {
				scheduleThrottledPreviewApply();
				return;
			}

			const payload = pendingPreview;
			pendingPreview = null;
			applyPreviewToMap(payload, false);
			perfMark('preview-setData-throttled', { snapshotDate: payload.snapshotDate });
		});
	}

	async function applyPreviewSnapshot(
		snapshotDateKey: string,
		signal: AbortSignal
	): Promise<boolean> {
		if (isBorderScrubSourceReady()) {
			return applyScrubFilterSync(get(activeDate), false);
		}

		if (
			snapshotDateKey === activeSnapshotDate &&
			displayQuality === 'preview'
		) {
			return true;
		}

		const key = preparedPreviewKey(snapshotDateKey);
		let payload = previewCache.get(key);

		if (!payload && !shouldFetchPreviewDuringScrub(snapshotDateKey)) {
			return false;
		}

		if (!payload) {
			perfMark('preview-fetch-start', { snapshotDate: snapshotDateKey });
			const fetchStart = performance.now();
			const snapshot = await queryBorderPreviewBySnapshotDate(snapshotDateKey, signal);
			perfMark('preview-fetch-end', {
				durationMs: performance.now() - fetchStart,
				snapshotDate: snapshotDateKey
			});
			if (signal.aborted) return false;
			if (!snapshot) return true;
			payload = preparePreviewPayload(snapshot);
			if (signal.aborted) return false;
		}

		applyPreviewToMap(payload, false);
		return true;
	}

	async function applyFullSnapshot(
		snapshotDateKey: string,
		date: string,
		leaderYear: number,
		signal: AbortSignal,
		animate: boolean
	): Promise<boolean> {
		const generation = ++fullApplyGeneration;

		if (
			snapshotDateKey === activeSnapshotDate &&
			leaderYear === activeLeaderYear &&
			displayQuality === 'full'
		) {
			if (transition.isAnimating()) transition.settleInstant();
			return true;
		}

		const key = preparedFullKey(snapshotDateKey, leaderYear);
		let payload = fullCache.get(key);

		if (!payload) {
			perfMark('fetch-start', { date, snapshotDate: snapshotDateKey });
			const fetchStart = performance.now();
			const snapshot = await queryBorderSnapshotBySnapshotDate(snapshotDateKey, signal);
			perfMark('fetch-end', {
				durationMs: performance.now() - fetchStart,
				date,
				snapshotDate: snapshotDateKey
			});
			if (signal.aborted || generation !== fullApplyGeneration) return false;
			if (!snapshot) {
				console.warn(`No border snapshot for date ${date}`);
				return true;
			}
			payload = prepareFullPayload(snapshot, date, leaderYear);
			if (signal.aborted || generation !== fullApplyGeneration) return false;
		}

		if (generation !== fullApplyGeneration) return false;

		const previousSnapshotDate = activeSnapshotDate;
		const snapshotChanged = payload.snapshotDate !== previousSnapshotDate;
		applyFullPayloadToMap(payload, snapshotChanged, previousSnapshotDate, animate);
		return true;
	}

	async function applySnapshot(date: string, signal: AbortSignal): Promise<boolean> {
		const resolveStart = performance.now();
		const snapshotDateKey = queryBorderSnapshotDateForDate(date);
		perfMark('resolve-snapshot-date', {
			durationMs: performance.now() - resolveStart,
			date,
			snapshotDate: snapshotDateKey ?? undefined
		});
		if (!snapshotDateKey) return true;

		const leaderYear = getLeaderYearFromDate(date);
		perfSetSnapshot({ resolvedSnapshotDate: snapshotDateKey, requestedDate: date });

		if (get(isScrubbing)) {
			return applyPreviewSnapshot(snapshotDateKey, signal);
		}

		return applyFullSnapshot(snapshotDateKey, date, leaderYear, signal, true);
	}

	const onMouseMove = (event: MapLayerMouseEvent) => {
		if (hoverRaf !== null) return;
		hoverRaf = requestAnimationFrame(() => {
			hoverRaf = null;
			const feature = event.features?.[0];
			const nextId = feature?.id ?? null;

			if (nextId === hoveredFeatureId) {
				if (nextId !== null) map.getCanvas().style.cursor = 'pointer';
				return;
			}

			clearHover();
			if (nextId !== null) {
				hoveredFeatureId = nextId;
				map.setFeatureState({ source: SOURCE_BORDERS, id: nextId }, { hover: true });
				map.getCanvas().style.cursor = 'pointer';
			}
			requestMapRender(map);
		});
	};

	const onMouseLeave = () => {
		clearHover();
		requestMapRender(map);
	};

	const setupInteractions = () => {
		map.on('mousemove', LAYER_BORDERS_FILL, onMouseMove);
		map.on('mouseleave', LAYER_BORDERS_FILL, onMouseLeave);
	};

	// createBorderLayer runs from the map's own 'load' handler, so a deferred
	// once('load') here would wait forever — hover would never bind.
	// Delegated layer events query lazily, so binding unconditionally is safe.
	setupInteractions();

	// Abortable so destroy() can cancel the initial fetch; otherwise a late
	// resolve re-adds layers/sources to a torn-down map.
	const initAbort = new AbortController();
	const init = applySnapshot(get(activeDate), initAbort.signal);

	void startBorderScrubSourceLoad(map);

	onBorderScrubSourceReady(() => {
		if (get(isScrubbing)) {
			pendingScrubDate = get(activeDate);
			scheduleScrubFilter();
		}
	});

	const dateScheduler = createLayerDateScheduler(
		(date, ctx) => applySnapshot(date, ctx.signal),
		{
			resolveKey: (date) => {
				const snap = queryBorderSnapshotDateForDate(date);
				if (!snap) return date;
				const leaderYear = getLeaderYearFromDate(date);
				if (get(isScrubbing)) {
					if (isBorderScrubSourceReady()) return preparedScrubKey(snap);
					return preparedPreviewKey(snap);
				}
				return preparedFullKey(snap, leaderYear);
			}
		}
	);

	const unsubscribeScrub = isScrubbing.subscribe((scrubbing) => {
		if (scrubbing) {
			fullApplyGeneration += 1;
			fullLoadAbort?.abort();
			fullLoadAbort = null;
			pendingPreview = null;
			void startBorderScrubSourceLoad(map);
			return;
		}

		skipNextAnimation = true;
		transition.settleInstant();

		if (pendingPreview && displayQuality !== 'scrub-filter') {
			const payload = pendingPreview;
			pendingPreview = null;
			applyPreviewToMap(payload, true);
		}

		const date = get(activeDate);
		const snapshotDateKey = queryBorderSnapshotDateForDate(date);
		if (!snapshotDateKey) return;

		const leaderYear = getLeaderYearFromDate(date);
		perfMark('release-flush', { date, snapshotDate: snapshotDateKey });
		fullLoadAbort?.abort();
		fullLoadAbort = new AbortController();
		void applyFullSnapshot(
			snapshotDateKey,
			date,
			leaderYear,
			fullLoadAbort.signal,
			false
		);
	});

	const unsubscribe = activeDate.subscribe((date) => {
		void init
			.then(() => {
				if (!queryBorderSnapshotDateForDate(date)) return;
				if (
					!get(isScrubbing) &&
					queryBorderSnapshotDateForDate(date) === activeSnapshotDate &&
					getLeaderYearFromDate(date) === activeLeaderYear &&
					displayQuality === 'full'
				) {
					return;
				}

				if (get(isScrubbing) && isBorderScrubSourceReady()) {
					pendingScrubDate = date;
					scheduleScrubFilter();
					return;
				}

				dateScheduler.schedule(date);
			})
			.catch((error) => {
				if (error instanceof DOMException && error.name === 'AbortError') return;
				console.error('Border layer failed to load initial snapshot:', error);
			});
	});

	return {
		destroy() {
			detachFlagImageMissing();
			unsubscribe();
			unsubscribeScrub();
			dateScheduler.destroy();
			transition.destroy();
			initAbort.abort();
			fullLoadAbort?.abort();
			if (hoverRaf !== null) cancelAnimationFrame(hoverRaf);
			if (throttleRaf !== null) cancelAnimationFrame(throttleRaf);
			if (scrubFilterRaf !== null) cancelAnimationFrame(scrubFilterRaf);
			destroyBorderScrubSource(map);
			map.off('mousemove', LAYER_BORDERS_FILL, onMouseMove);
			map.off('mouseleave', LAYER_BORDERS_FILL, onMouseLeave);
			clearHover();
			clearRegisteredPickables();
			previewCache.clear();
			fullCache.clear();
			clearBorderDataCaches();
			removeLegacyBorderSymbolLayers(map);
			for (const { id } of BORDER_LABEL_LAYER_CONFIG) {
				if (map.getLayer(id)) map.removeLayer(id);
			}
			if (map.getLayer(LAYER_BORDERS_LINE)) map.removeLayer(LAYER_BORDERS_LINE);
			if (map.getLayer(LAYER_BORDERS_FILL)) map.removeLayer(LAYER_BORDERS_FILL);
			if (map.getLayer(LAYER_BORDERS_LINE_CASING)) map.removeLayer(LAYER_BORDERS_LINE_CASING);
			if (map.getLayer(LAYER_BORDERS_LINE_PREV)) map.removeLayer(LAYER_BORDERS_LINE_PREV);
			if (map.getLayer(LAYER_BORDERS_FILL_PREV)) map.removeLayer(LAYER_BORDERS_FILL_PREV);
			if (map.getLayer(LAYER_BORDERS_LINE_CASING_PREV)) {
				map.removeLayer(LAYER_BORDERS_LINE_CASING_PREV);
			}
			if (map.getSource(SOURCE_BORDER_LABELS)) map.removeSource(SOURCE_BORDER_LABELS);
			if (map.getSource('border-label-subtext')) map.removeSource('border-label-subtext');
			if (map.getSource(SOURCE_BORDERS)) map.removeSource(SOURCE_BORDERS);
			if (map.getSource(SOURCE_BORDERS_PREV)) map.removeSource(SOURCE_BORDERS_PREV);
		}
	};
}
