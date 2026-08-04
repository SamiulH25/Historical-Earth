import type { Feature, FeatureCollection, Polygon } from 'geojson';
import type { MapEntity } from '$lib/layers/types';
import { PICK_ID_PROPERTY } from '$lib/layers/types';
import type { ControlSurfaceStateV2 } from './v2Interpolation';
import { resolveFrontColor, resolveSideColor } from './sideColors';
import { isMajorBattle } from './warUtils';

export function buildBattleFeatures(entities: MapEntity[]): FeatureCollection {
	return {
		type: 'FeatureCollection',
		features: entities
			.filter((entity) => entity.type === 'battle')
			.map((entity) => ({
				type: 'Feature',
				id: entity.id,
				geometry: {
					type: 'Point',
					coordinates: [entity.position.lon, entity.position.lat]
				},
				properties: {
					name: entity.name,
					tier: isMajorBattle(entity) ? 'major' : 'minor',
					[PICK_ID_PROPERTY]: entity.id
				}
			}))
	};
}

/** Legacy hand-authored front LineStrings — only for wars without a v2 artifact. */
export function buildLegacyFrontFeatures(
	entities: MapEntity[],
	sideColors: Map<string, string>,
	opacity: number
): FeatureCollection {
	return {
		type: 'FeatureCollection',
		features: entities
			.filter((entity) => entity.type === 'front' && entity.geometry)
			.map((entity) => {
				const warId = entity.card.warId ?? 'unknown';
				const side = entity.card.side ?? 'unknown';
				return {
					type: 'Feature',
					id: entity.id,
					geometry: entity.geometry!,
					properties: {
						name: entity.name,
						color:
							entity.card.color ??
							resolveSideColor(sideColors, warId, side),
						side,
						opacity,
						[PICK_ID_PROPERTY]: entity.id
					}
				};
			})
	};
}

export function buildControlFeatures(
	states: ControlSurfaceStateV2[],
	sideColors: Map<string, string>,
	opacityScale: number
): FeatureCollection {
	const features: Feature[] = [];

	for (const state of states) {
		for (const area of state.control) {
			const opacity = area.opacity * opacityScale;
			if (opacity <= 0) continue;
			const geometry: Polygon = {
				type: 'Polygon',
				coordinates: area.holes?.length
					? [area.rings[0]!, ...area.holes]
					: area.rings
			};
			features.push({
				type: 'Feature',
				id: `${state.warId}:${area.id}`,
				geometry,
				properties: {
					warId: state.warId,
					side: area.side,
					color: resolveSideColor(sideColors, state.warId, area.side),
					opacity
				}
			});
		}
	}

	return { type: 'FeatureCollection', features };
}

export function buildArtifactFrontFeatures(
	states: ControlSurfaceStateV2[],
	sideColors: Map<string, string>,
	opacityScale: number
): FeatureCollection {
	const features: Feature[] = [];

	for (const state of states) {
		for (const front of state.fronts) {
			const opacity = front.opacity * opacityScale;
			if (opacity <= 0) continue;
			features.push({
				type: 'Feature',
				id: `${state.warId}:${front.id}`,
				geometry: {
					type: 'LineString',
					coordinates: front.samples
				},
				properties: {
					warId: state.warId,
					name: front.id,
					color: resolveFrontColor(sideColors, state.warId, front.sides),
					side: front.sides[0],
					opacity,
					[PICK_ID_PROPERTY]: `${state.warId}:${front.id}`
				}
			});
		}
	}

	return { type: 'FeatureCollection', features };
}
