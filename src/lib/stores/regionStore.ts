import { writable } from 'svelte/store';
import { WORLD_REGION_ID, type RegionDefinition, REGIONS } from '$lib/regions/registry';

export const activeRegionId = writable<string>(WORLD_REGION_ID);

export function setActiveRegion(regionId: string): void {
	activeRegionId.set(regionId in REGIONS ? regionId : WORLD_REGION_ID);
}

export function getRegionDefinition(regionId: string): RegionDefinition | undefined {
	return REGIONS[regionId];
}
