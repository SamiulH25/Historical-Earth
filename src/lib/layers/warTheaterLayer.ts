import type { FeatureCollection } from 'geojson';
import type { Map as MapLibreMap, GeoJSONSource } from 'maplibre-gl';
import { get } from 'svelte/store';
import { activeDate } from '$lib/stores/timeStore';
import { activeWar, activeWarId } from '$lib/stores/warStore';
import { queryAllWars, queryBorderSnapshotDateForDate, queryEntitiesForDate } from '$lib/data/store';
import {
	captureMapCamera,
	flyToTheaterBBox,
	requestMapRender,
	restoreMapCamera,
	type MapCameraState
} from '$lib/maplibre/map';
import {
	LAYER_BORDERS_LINE,
	LAYER_BORDER_LABELS_T0,
	LAYER_WAR_BATTLES_MAJOR,
	LAYER_WAR_BATTLES_MINOR,
	LAYER_WAR_CONTROL_FILL,
	LAYER_WAR_FRONTS,
	LAYER_WAR_FRONTS_HALO,
	SOURCE_WAR_BATTLES,
	SOURCE_WAR_CONTROL,
	SOURCE_WAR_FRONTS,
	WAR_BATTLE_MAJOR_MARKER_ID,
	WAR_BATTLE_MINOR_MARKER_ID
} from '$lib/maplibre/layerIds';
import { setActiveWarBorderPatch } from '$lib/war/borderPatch';
import {
	DEFAULT_WAR_DISPLAY_OPTIONS,
	resolveWarRenderTargets,
	styleForMode,
	type WarDisplayOptions
} from '$lib/war/displayMode';
import { buildSideColorLookup } from '$lib/war/sideColors';
import { hasWarTheaterArtifact, loadWarTheaterArtifact } from '$lib/war/theaterLoader';
import {
	activeBorderPatchV2,
	resolveControlSurfaceFromArtifactV2,
	type ControlSurfaceStateV2
} from '$lib/war/v2Interpolation';
import {
	buildArtifactFrontFeatures,
	buildBattleFeatures,
	buildControlFeatures,
	buildLegacyFrontFeatures
} from '$lib/war/warTheaterFeatures';
import { warBBox } from '$lib/war/warUtils';
import { applyWarBorderPatchOpacity } from './borderWarPatch';
import { registerPickable, unregisterPickable } from './entityRegistry';
import { createLayerDateScheduler } from './layerDateScheduler';
import { perfSetSnapshot } from './perfHooks';
import type { LayerHandle, MapEntity } from './types';

const EMPTY_FC: FeatureCollection = { type: 'FeatureCollection', features: [] };

export { DEFAULT_WAR_DISPLAY_OPTIONS, type WarDisplayOptions };

function createMajorBattleMarkerCanvas(): HTMLCanvasElement {
	const size = 32;
	const canvas = document.createElement('canvas');
	canvas.width = size;
	canvas.height = size;
	const ctx = canvas.getContext('2d');
	if (!ctx) return canvas;

	const cx = size / 2;
	const cy = size / 2;

	ctx.beginPath();
	ctx.arc(cx, cy, 10, 0, Math.PI * 2);
	ctx.strokeStyle = 'rgba(197, 160, 89, 0.9)';
	ctx.lineWidth = 1.5;
	ctx.stroke();

	ctx.beginPath();
	ctx.moveTo(cx, cy - 4);
	ctx.lineTo(cx + 3.5, cy);
	ctx.lineTo(cx, cy + 4);
	ctx.lineTo(cx - 3.5, cy);
	ctx.closePath();
	ctx.fillStyle = 'rgba(232, 210, 150, 0.95)';
	ctx.fill();
	ctx.strokeStyle = 'rgba(140, 110, 60, 0.6)';
	ctx.lineWidth = 0.75;
	ctx.stroke();

	return canvas;
}

function createMinorBattleMarkerCanvas(): HTMLCanvasElement {
	const size = 20;
	const canvas = document.createElement('canvas');
	canvas.width = size;
	canvas.height = size;
	const ctx = canvas.getContext('2d');
	if (!ctx) return canvas;

	const cx = size / 2;
	const cy = size / 2;

	ctx.beginPath();
	ctx.arc(cx, cy, 3, 0, Math.PI * 2);
	ctx.fillStyle = 'rgba(180, 150, 100, 0.55)';
	ctx.fill();

	return canvas;
}

function ensureWarImages(map: MapLibreMap): void {
	if (!map.hasImage(WAR_BATTLE_MAJOR_MARKER_ID)) {
		const canvas = createMajorBattleMarkerCanvas();
		const ctx = canvas.getContext('2d');
		if (ctx) {
			map.addImage(WAR_BATTLE_MAJOR_MARKER_ID, ctx.getImageData(0, 0, canvas.width, canvas.height), {
				pixelRatio: 2
			});
		}
	}
	if (!map.hasImage(WAR_BATTLE_MINOR_MARKER_ID)) {
		const canvas = createMinorBattleMarkerCanvas();
		const ctx = canvas.getContext('2d');
		if (ctx) {
			map.addImage(WAR_BATTLE_MINOR_MARKER_ID, ctx.getImageData(0, 0, canvas.width, canvas.height), {
				pixelRatio: 2
			});
		}
	}
}

function ensureWarLayers(map: MapLibreMap): void {
	ensureWarImages(map);
	const belowBorderLines = map.getLayer(LAYER_BORDERS_LINE) ? LAYER_BORDERS_LINE : undefined;
	const belowLabels = map.getLayer(LAYER_BORDER_LABELS_T0) ? LAYER_BORDER_LABELS_T0 : undefined;

	if (!map.getSource(SOURCE_WAR_CONTROL)) {
		map.addSource(SOURCE_WAR_CONTROL, { type: 'geojson', data: EMPTY_FC, generateId: false });
	}

	if (!map.getSource(SOURCE_WAR_FRONTS)) {
		map.addSource(SOURCE_WAR_FRONTS, { type: 'geojson', data: EMPTY_FC, generateId: false });
	}

	if (!map.getSource(SOURCE_WAR_BATTLES)) {
		map.addSource(SOURCE_WAR_BATTLES, { type: 'geojson', data: EMPTY_FC, generateId: false });
	}

	if (!map.getLayer(LAYER_WAR_CONTROL_FILL)) {
		map.addLayer(
			{
				id: LAYER_WAR_CONTROL_FILL,
				type: 'fill',
				source: SOURCE_WAR_CONTROL,
				paint: {
					'fill-color': ['get', 'color'],
					'fill-opacity': ['*', ['get', 'opacity'], 0.28],
					'fill-antialias': true
				}
			},
			belowBorderLines
		);
	}

	if (!map.getLayer(LAYER_WAR_FRONTS_HALO)) {
		map.addLayer(
			{
				id: LAYER_WAR_FRONTS_HALO,
				type: 'line',
				source: SOURCE_WAR_FRONTS,
				paint: {
					'line-color': ['get', 'color'],
					'line-width': 8,
					'line-opacity': ['*', ['get', 'opacity'], 0.22],
					'line-blur': 2
				},
				layout: {
					'line-join': 'round',
					'line-cap': 'round'
				}
			},
			belowLabels
		);
	}

	if (!map.getLayer(LAYER_WAR_FRONTS)) {
		map.addLayer(
			{
				id: LAYER_WAR_FRONTS,
				type: 'line',
				source: SOURCE_WAR_FRONTS,
				paint: {
					'line-color': ['get', 'color'],
					'line-width': 2.5,
					'line-opacity': ['get', 'opacity']
				},
				layout: {
					'line-join': 'round',
					'line-cap': 'round'
				}
			},
			belowLabels
		);
	}

	if (!map.getLayer(LAYER_WAR_BATTLES_MAJOR)) {
		map.addLayer(
			{
				id: LAYER_WAR_BATTLES_MAJOR,
				type: 'symbol',
				source: SOURCE_WAR_BATTLES,
				filter: ['==', ['get', 'tier'], 'major'],
				layout: {
					'icon-image': WAR_BATTLE_MAJOR_MARKER_ID,
					'icon-size': ['interpolate', ['linear'], ['zoom'], 2, 0.65, 6, 0.85, 10, 1],
					'icon-allow-overlap': true,
					'icon-ignore-placement': false
				},
				paint: {
					'icon-opacity': ['interpolate', ['linear'], ['zoom'], 1, 0.88, 8, 1]
				}
			},
			belowLabels
		);
	}

	if (!map.getLayer(LAYER_WAR_BATTLES_MINOR)) {
		map.addLayer(
			{
				id: LAYER_WAR_BATTLES_MINOR,
				type: 'symbol',
				source: SOURCE_WAR_BATTLES,
				filter: ['==', ['get', 'tier'], 'minor'],
				layout: {
					'icon-image': WAR_BATTLE_MINOR_MARKER_ID,
					'icon-size': ['interpolate', ['linear'], ['zoom'], 4, 0.7, 8, 0.9],
					'icon-allow-overlap': false,
					'icon-ignore-placement': false
				},
				paint: {
					'icon-opacity': ['interpolate', ['linear'], ['zoom'], 2, 0, 4, 0.35, 6, 0.55, 10, 0.7]
				}
			},
			belowLabels
		);
	}
}

function theaterBBoxForWar(war: MapEntity, artifact?: Awaited<ReturnType<typeof loadWarTheaterArtifact>>) {
	return artifact?.theater.bbox ?? warBBox(war);
}

export interface WarTheaterLayerHandle extends LayerHandle {
	setWar(war: MapEntity | null): void;
}

export function createWarTheaterLayer(
	map: MapLibreMap,
	displayOptions: WarDisplayOptions = DEFAULT_WAR_DISPLAY_OPTIONS
): WarTheaterLayerHandle {
	const trackedIds = new Set<string>();
	let lastFramedWarId: string | null = null;
	let preWarCamera: MapCameraState | null = null;

	function clearRenderedData(): void {
		for (const id of trackedIds) unregisterPickable(id);
		trackedIds.clear();

		const controlSource = map.getSource(SOURCE_WAR_CONTROL) as GeoJSONSource | undefined;
		const frontSource = map.getSource(SOURCE_WAR_FRONTS) as GeoJSONSource | undefined;
		const battleSource = map.getSource(SOURCE_WAR_BATTLES) as GeoJSONSource | undefined;
		if (controlSource) controlSource.setData(EMPTY_FC);
		if (frontSource) frontSource.setData(EMPTY_FC);
		if (battleSource) battleSource.setData(EMPTY_FC);

		setActiveWarBorderPatch(null);
		const snapshotDate = queryBorderSnapshotDateForDate(get(activeDate));
		if (snapshotDate) applyWarBorderPatchOpacity(map, snapshotDate);

		perfSetSnapshot({
			activeWarIds: [],
			warInterpolationT: null,
			warKeyframeA: null,
			warKeyframeB: null,
			warControlCount: 0,
			warFrontCount: 0
		});
		requestMapRender(map);
	}

	async function refresh(date: string, signal: AbortSignal): Promise<void> {
		const allWars = queryAllWars();
		const renderTargets = resolveWarRenderTargets(date, allWars, get(activeWarId));

		if (!renderTargets.length) {
			clearRenderedData();
			return;
		}

		const visible = queryEntitiesForDate(date);
		const visibleIds = new Set<string>();
		const battles: MapEntity[] = [];
		const legacyFrontsByOpacity = new Map<number, MapEntity[]>();
		const artifactStates: ControlSurfaceStateV2[] = [];
		const sideColors = new Map<string, string>();
		let primaryState: ControlSurfaceStateV2 | null = null;
		let focusedBorderPatch: ReturnType<typeof activeBorderPatchV2> | undefined;
		let focusedWarId: string | null = null;

		for (const { war, mode } of renderTargets) {
			const style = styleForMode(mode, displayOptions);
			const artifactAvailable = await hasWarTheaterArtifact(war.id);
			if (signal.aborted) return;

			if (mode === 'focused') {
				focusedWarId = war.id;
				for (const entity of visible) {
					if (entity.card.warId !== war.id) continue;
					if (entity.type === 'battle' && style.showBattles) {
						registerPickable(entity.id, entity.card);
						trackedIds.add(entity.id);
						visibleIds.add(entity.id);
						battles.push(entity);
					}
				}
			}

			// Legacy branch: hand-authored fronts only when no v2 artifact exists.
			if (!artifactAvailable) {
				for (const entity of visible) {
					if (entity.card.warId !== war.id || entity.type !== 'front' || !entity.geometry) {
						continue;
					}
					registerPickable(entity.id, entity.card);
					trackedIds.add(entity.id);
					visibleIds.add(entity.id);
					const bucket = legacyFrontsByOpacity.get(style.frontOpacity) ?? [];
					bucket.push(entity);
					legacyFrontsByOpacity.set(style.frontOpacity, bucket);
				}
			}

			if (artifactAvailable) {
				const artifact = await loadWarTheaterArtifact(war.id);
				if (signal.aborted) return;

				const warSideColors = buildSideColorLookup(war.id, artifact, war);
				for (const [key, color] of warSideColors) {
					sideColors.set(key, color);
				}

				const state = resolveControlSurfaceFromArtifactV2(artifact, date);
				artifactStates.push({
					...state,
					control: state.control.map((area) => ({
						...area,
						opacity: area.opacity * style.controlOpacity
					})),
					fronts: state.fronts.map((front) => ({
						...front,
						opacity: front.opacity * style.frontOpacity
					}))
				});

				if (!primaryState) primaryState = state;

				if (mode === 'focused') {
					focusedBorderPatch = activeBorderPatchV2(artifact, date);
				}
			} else {
				const warSideColors = buildSideColorLookup(war.id, null, war);
				for (const [key, color] of warSideColors) {
					sideColors.set(key, color);
				}
			}
		}

		for (const id of trackedIds) {
			if (!visibleIds.has(id)) {
				unregisterPickable(id);
				trackedIds.delete(id);
			}
		}

		ensureWarLayers(map);

		const controlSource = map.getSource(SOURCE_WAR_CONTROL) as GeoJSONSource | undefined;
		const frontSource = map.getSource(SOURCE_WAR_FRONTS) as GeoJSONSource | undefined;
		const battleSource = map.getSource(SOURCE_WAR_BATTLES) as GeoJSONSource | undefined;

		if (controlSource) {
			controlSource.setData(buildControlFeatures(artifactStates, sideColors, 1));
		}

		if (frontSource) {
			const artifactFronts = buildArtifactFrontFeatures(artifactStates, sideColors, 1);
			const legacyFeatures = [...legacyFrontsByOpacity.entries()].flatMap(([opacity, entities]) =>
				buildLegacyFrontFeatures(entities, sideColors, opacity).features
			);
			frontSource.setData({
				type: 'FeatureCollection',
				features: [...artifactFronts.features, ...legacyFeatures]
			});
		}

		if (battleSource) {
			battleSource.setData(
				renderTargets.some((target) => target.mode === 'focused' && styleForMode('focused', displayOptions).showBattles)
					? buildBattleFeatures(battles)
					: EMPTY_FC
			);
		}

		if (focusedWarId && focusedBorderPatch) {
			setActiveWarBorderPatch({ warId: focusedWarId, ...focusedBorderPatch });
		} else {
			setActiveWarBorderPatch(null);
		}
		const snapshotDate = queryBorderSnapshotDateForDate(date);
		if (snapshotDate) applyWarBorderPatchOpacity(map, snapshotDate);

		const controlCount = artifactStates.reduce((sum, state) => sum + state.control.length, 0);
		const legacyFrontCount = [...legacyFrontsByOpacity.values()].reduce(
			(sum, entities) => sum + entities.length,
			0
		);
		const frontCount =
			artifactStates.reduce((sum, state) => sum + state.fronts.length, 0) + legacyFrontCount;

		perfSetSnapshot({
			activeWarIds: renderTargets.map((target) => target.war.id),
			warInterpolationT: primaryState?.t ?? null,
			warKeyframeA: primaryState?.keyframeA ?? null,
			warKeyframeB: primaryState?.keyframeB ?? null,
			warControlCount: controlCount,
			warFrontCount: frontCount
		});

		requestMapRender(map);
	}

	function setWar(war: MapEntity | null): void {
		if (war && war.id !== lastFramedWarId) {
			if (!preWarCamera) {
				preWarCamera = captureMapCamera(map);
			}
			lastFramedWarId = war.id;
			void loadWarTheaterArtifact(war.id)
				.then((artifact) => {
					const bbox = theaterBBoxForWar(war, artifact);
					if (bbox) flyToTheaterBBox(map, bbox);
				})
				.catch(() => {
					const bbox = warBBox(war);
					if (bbox) flyToTheaterBBox(map, bbox);
				});
		}

		if (!war) {
			if (preWarCamera) {
				restoreMapCamera(map, preWarCamera);
				preWarCamera = null;
			}
			lastFramedWarId = null;
		}
	}

	const init = Promise.resolve(refresh(get(activeDate), new AbortController().signal));
	const dateScheduler = createLayerDateScheduler((date, ctx) => refresh(date, ctx.signal));

	const unsubscribeDate = activeDate.subscribe((date) => {
		void init.then(() => dateScheduler.schedule(date));
	});

	const unsubscribeWar = activeWar.subscribe((war) => {
		void init.then(() => {
			setWar(war);
			dateScheduler.schedule(get(activeDate));
		});
	});

	return {
		setWar,
		destroy() {
			unsubscribeDate();
			unsubscribeWar();
			dateScheduler.destroy();
			setActiveWarBorderPatch(null);
			for (const id of trackedIds) unregisterPickable(id);
			trackedIds.clear();
			for (const layerId of [
				LAYER_WAR_BATTLES_MINOR,
				LAYER_WAR_BATTLES_MAJOR,
				LAYER_WAR_FRONTS,
				LAYER_WAR_FRONTS_HALO,
				LAYER_WAR_CONTROL_FILL
			]) {
				if (map.getLayer(layerId)) map.removeLayer(layerId);
			}
			for (const sourceId of [SOURCE_WAR_BATTLES, SOURCE_WAR_FRONTS, SOURCE_WAR_CONTROL]) {
				if (map.getSource(sourceId)) map.removeSource(sourceId);
			}
			for (const imageId of [WAR_BATTLE_MAJOR_MARKER_ID, WAR_BATTLE_MINOR_MARKER_ID]) {
				if (map.hasImage(imageId)) map.removeImage(imageId);
			}
		}
	};
}
