import type { Feature, FeatureCollection, Point } from 'geojson';
import type { Map as MapLibreMap, MapLayerMouseEvent, GeoJSONSource, ExpressionSpecification } from 'maplibre-gl';
import { get } from 'svelte/store';
import { activeDate } from '$lib/stores/timeStore';
import {
	formatGovernmentType,
	formatPolitySubtext,
	formatPolityType
} from '$lib/polity/governmentTypes';
import { getEraPolityMetadata } from '$lib/polity/government-eras';
import type { GovernmentType, PolityType } from '$lib/polity/governmentTypes';
import { getLeaderForYear, getLeaderYearFromDate, resolveLeader } from '$lib/polity/leaders';
import { queryBorderSnapshotDateForDate, queryBorderSnapshotForDate } from '$lib/data/store';
import { requestMapRender } from '$lib/maplibre/map';
import {
	LAYER_BORDERS_FILL,
	LAYER_BORDERS_LINE,
	SOURCE_BORDER_LABELS,
	SOURCE_BORDERS
} from '$lib/maplibre/layerIds';
import { ensureFlagsForGeoJson } from '$lib/maplibre/loadFlags';
import { polityFillColor, politySortKey } from '$lib/maplibre/polityColors';
import {
	BORDER_LABEL_LAYER_CONFIG,
	formatLabelText,
	isMajorEmpireName,
	labelTierForPolity,
	tierFeatureFilter
} from '$lib/maplibre/labelTiers';
import { formatPolityDisplayName } from '$lib/polity/displayNames';
import { flagHeroUrlForCountryCode, flagIdForCountryCode } from '$lib/polity/flags';
import { prepareBorderFeatures, sanitizeFeatureGeometry } from '$lib/geo/borderGeometry';
import { registerPickable, unregisterPickable } from './entityRegistry';
import { createLayerDateScheduler } from './layerDateScheduler';
import type { LayerHandle, RichCardContent } from './types';
import { PICK_ID_PROPERTY } from './types';

const PICK_ID_PREFIX = 'polity:';

const EMPTY_FC: FeatureCollection = { type: 'FeatureCollection', features: [] };

const geometryCache = new Map<string, FeatureCollection>();
const labelSourceCache = new Map<string, FeatureCollection>();

/** Bump when label layout logic changes so HMR does not reuse stale caches. */
const LABEL_CACHE_VERSION = 16;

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
	geometryCache.clear();
	labelSourceCache.clear();
}

function formatSnapshotDateLabel(date: string): string {
	const [year] = date.split('-');
	return `Borders · ${year}`;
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
		imageUrl: flagHeroUrlForCountryCode(countryCode, leaderYear)
	};
}

function enrichBorderGeometry(feature: Feature, leaderYear: number): Feature | null {
	const cleaned = sanitizeFeatureGeometry(feature);
	if (!cleaned) return null;

	const props = cleaned.properties ?? {};
	const rawName = String(props.name ?? props.polity ?? props.NAME ?? 'Unknown');
	const name = formatPolityDisplayName(rawName);
	const countryCode = typeof props.countryCode === 'string' ? props.countryCode : undefined;
	const curated = props.curated === true;
	const flagId =
		curated && countryCode
			? flagIdForCountryCode(countryCode, leaderYear)
			: typeof props.flagId === 'string'
				? props.flagId
				: flagIdForCountryCode(countryCode, leaderYear);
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
): string[] {
	const leaderYear = getLeaderYearFromDate(activeDate);
	const pickIds: string[] = [];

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
		registerPickable(
			pickId,
			buildPolityCard(
				name,
				countryCode,
				metadata.governmentType,
				metadata.polityType,
				leader?.leaderTitle,
				leader?.leaderName,
				snapshotDate,
				leaderYear
			)
		);
		pickIds.push(pickId);
	}

	return pickIds;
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

		if (!curated && !isMajorEmpireName(name) && !isMajorEmpireName(rawName)) continue;

		const governmentType =
			typeof props.governmentType === 'string' ? props.governmentType : undefined;
		const polityType =
			typeof props.polityType === 'string' ? props.polityType : undefined;
		const leader = resolveLeader(rawName, countryCode, leaderYear);
		const bakedLeaderName =
			typeof props.leaderName === 'string' ? props.leaderName : undefined;
		const bakedLeaderTitle =
			typeof props.leaderTitle === 'string' ? props.leaderTitle : undefined;
		const metadata = curated
			? resolvePolityMetadata(countryCode, leaderYear, governmentType, polityType)
			: null;
		const flagId = curated
			? flagIdForCountryCode(countryCode, leaderYear)
			: undefined;
		const subtext = curated
			? formatPolitySubtext(
					countryCode === 'GL' && leaderYear < 1953 ? undefined : metadata?.governmentType,
					leader?.leaderTitle ?? bakedLeaderTitle,
					leader?.leaderName ?? bakedLeaderName
				)
			: bakedLeaderName
				? `${bakedLeaderTitle?.trim() || 'Leader'} ${bakedLeaderName}`
				: '';
		const pickId =
			typeof props[PICK_ID_PROPERTY] === 'string' ? props[PICK_ID_PROPERTY] : undefined;
		const labelTier = labelTierForPolity(name, countryCode);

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
	}

	return { type: 'FeatureCollection', features };
}

const labelTextField: ExpressionSpecification = ['get', 'labelText'];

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

	if (!map.getLayer(LAYER_BORDERS_FILL)) {
		map.addLayer({
			id: LAYER_BORDERS_FILL,
			type: 'fill',
			source: SOURCE_BORDERS,
			paint: {
				'fill-color': ['get', 'fillColor'],
			'fill-opacity': [
				'case',
				['boolean', ['feature-state', 'hover'], false],
				0.58,
				0.45
			],
				'fill-antialias': true
			},
			layout: {
				'fill-sort-key': ['get', 'sortKey']
			}
		});
	}

	if (!map.getLayer(LAYER_BORDERS_LINE)) {
		map.addLayer({
			id: LAYER_BORDERS_LINE,
			type: 'line',
			source: SOURCE_BORDERS,
			paint: {
				'line-color': [
					'case',
					['boolean', ['feature-state', 'hover'], false],
					'#ffffff',
					'rgba(255, 255, 255, 0.88)'
				],
				'line-width': [
					'interpolate',
					['linear'],
					['zoom'],
					1,
					['case', ['boolean', ['feature-state', 'hover'], false], 2.2, 1.4],
					4,
					['case', ['boolean', ['feature-state', 'hover'], false], 2.8, 2],
					8,
					['case', ['boolean', ['feature-state', 'hover'], false], 3.2, 2.4]
				]
			},
			layout: {
				'line-join': 'round',
				'line-cap': 'round'
			}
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
				'icon-allow-overlap': true,
				'icon-ignore-placement': true,
				'icon-optional': true,
				'text-field': labelTextField,
				'text-font': ['Open Sans Bold'],
				'text-size': tierTextSize,
				'text-anchor': 'top',
				'text-offset': [0, 0.15],
				'text-allow-overlap': true,
				'text-ignore-placement': true,
				'text-optional': false,
				'text-max-width': 12,
				'text-line-height': 1.15,
				'text-padding': 2,
				'symbol-sort-key': ['to-number', ['get', 'labelTier']]
			},
			paint: {
				'icon-opacity': flagOpacity,
				'text-color': '#f8fafc',
				'text-halo-color': 'rgba(6, 10, 20, 0.92)',
				'text-halo-width': 2.2,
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
		map.setLayoutProperty(id, 'icon-optional', true);
		map.setLayoutProperty(id, 'text-field', labelTextField);
		map.setLayoutProperty(id, 'text-font', ['Open Sans Bold']);
		map.setLayoutProperty(id, 'text-size', tierTextSize);
		map.setLayoutProperty(id, 'text-anchor', 'top');
		map.setLayoutProperty(id, 'text-offset', [0, 0.15]);
		map.setLayoutProperty(id, 'text-allow-overlap', true);
		map.setLayoutProperty(id, 'text-ignore-placement', true);
		map.setLayoutProperty(id, 'text-optional', false);
		map.setPaintProperty(id, 'icon-opacity', flagOpacity);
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
	clearBorderDataCaches();

	let activeSnapshotDate: string | null = null;
	let activeLeaderYear: number | null = null;
	let registeredPickIds: string[] = [];
	let hoveredFeatureId: string | number | null = null;
	let hoverRaf: number | null = null;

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

	async function applySnapshot(date: string): Promise<void> {
		const snapshot = await queryBorderSnapshotForDate(date);
		if (!snapshot) {
			console.warn(`No border snapshot for date ${date}`);
			return;
		}

		const leaderYear = getLeaderYearFromDate(date);
		const snapshotChanged = snapshot.date !== activeSnapshotDate;
		const leaderChanged = leaderYear !== activeLeaderYear;

		if (!snapshotChanged && !leaderChanged) return;

		clearRegisteredPickables();
		clearHover();

		let borderData = geometryCache.get(snapshot.date);
		if (!borderData || snapshotChanged) {
			const features = snapshot.geojson.features
				.map((feature) => enrichBorderGeometry(feature as Feature, leaderYear))
				.filter((feature): feature is Feature => feature !== null);

			borderData = {
				type: 'FeatureCollection',
				features: prepareBorderFeatures(features)
			};
			geometryCache.set(snapshot.date, borderData);
		}

		activeSnapshotDate = snapshot.date;
		activeLeaderYear = leaderYear;

		registeredPickIds = registerBorderPickables(borderData, date, snapshot.date);

		const labelKey = `v${LABEL_CACHE_VERSION}:${snapshot.date}:${leaderYear}`;
		let labelData = labelSourceCache.get(labelKey);
		if (!labelData || leaderChanged || snapshotChanged) {
			labelData = buildLabelFeatures(borderData, date);
			labelSourceCache.set(labelKey, labelData);
		}

		ensureBorderLayers(map);
		setGeoJsonSource(map, SOURCE_BORDERS, borderData);
		setGeoJsonSource(map, SOURCE_BORDER_LABELS, labelData);
		requestMapRender(map);

		void ensureFlagsForGeoJson(map, labelData).then(() => {
			requestMapRender(map);
		});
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

	if (map.isStyleLoaded()) {
		setupInteractions();
	} else {
		map.once('load', setupInteractions);
	}

	const init = Promise.resolve(applySnapshot(get(activeDate)));

	const dateScheduler = createLayerDateScheduler((date) => applySnapshot(date));

	const unsubscribe = activeDate.subscribe((date) => {
		void init.then(() => {
			const snapshotDate = queryBorderSnapshotDateForDate(date);
			if (!snapshotDate) return;
			const leaderYear = getLeaderYearFromDate(date);
			if (
				snapshotDate === activeSnapshotDate &&
				leaderYear === activeLeaderYear
			) {
				return;
			}
			dateScheduler.schedule(date);
		});
	});

	return {
		destroy() {
			unsubscribe();
			dateScheduler.destroy();
			if (hoverRaf !== null) cancelAnimationFrame(hoverRaf);
			map.off('mousemove', LAYER_BORDERS_FILL, onMouseMove);
			map.off('mouseleave', LAYER_BORDERS_FILL, onMouseLeave);
			clearHover();
			clearRegisteredPickables();
			clearBorderDataCaches();
			removeLegacyBorderSymbolLayers(map);
			if (map.getLayer(LAYER_BORDERS_LINE)) map.removeLayer(LAYER_BORDERS_LINE);
			if (map.getLayer(LAYER_BORDERS_FILL)) map.removeLayer(LAYER_BORDERS_FILL);
			if (map.getSource(SOURCE_BORDER_LABELS)) map.removeSource(SOURCE_BORDER_LABELS);
			if (map.getSource('border-label-subtext')) map.removeSource('border-label-subtext');
			if (map.getSource(SOURCE_BORDERS)) map.removeSource(SOURCE_BORDERS);
		}
	};
}
