import type { ISODate } from '$lib/types/data';

/** War theater artifact format version. */
export const WAR_THEATER_ARTIFACT_VERSION = 2 as const;

/** Geographic bounding box: [west, south, east, north]. */
export type TheaterBBox = [west: number, south: number, east: number, north: number];

export type LonLat = [lon: number, lat: number];

/** Belligerent side within a war theater artifact. */
export interface WarSide {
	id: string;
	name: string;
	color: string;
	/** Side ids this belligerent fights; fronts are derived only between opposing pairs. */
	opposes: string[];
}

export interface WarPhase {
	id: string;
	name: string;
	start: ISODate;
	end: ISODate;
	summary?: string;
}

export interface WarResampleCounts {
	front: number;
	ring: number;
}

export interface WarControlArea {
	id: string;
	side: string;
	rings: LonLat[][];
	holes?: LonLat[][];
}

export interface WarFront {
	id: string;
	sides: [string, string];
	samples: LonLat[];
}

export interface WarMorphMaps {
	control: Record<string, string>;
	fronts: Record<string, string>;
}

/**
 * Links a keyframe's control surface to border snapshot data.
 * Runtime may use this to hide or blend global border layers while the war overlay is active.
 */
export interface WarBorderPatchRef {
	/** Border snapshot date(s) this keyframe supersedes or aligns with. */
	snapshotDates: ISODate[];
	/** `align` keeps borders visible underneath; `supersede` treats war control as authoritative. */
	mode: 'align' | 'supersede';
}

export interface WarKeyframe {
	date: ISODate;
	label?: string;
	control: WarControlArea[];
	fronts: WarFront[];
	/** Optional authored front lines that replace polygon-derived fronts for this keyframe. */
	frontOverrides?: WarFront[];
	borderPatch?: WarBorderPatchRef;
	/** Maps ids in this keyframe to ids in the next keyframe; absent entries fade out. */
	morph?: WarMorphMaps;
}

/** Canonical war theater artifact. Unifies metadata, control keyframes, fronts, morph maps, and border alignment. */
export interface WarTheaterArtifact {
	version: typeof WAR_THEATER_ARTIFACT_VERSION;
	warId: string;
	name: string;
	dateRange: { from: ISODate; to: ISODate };
	theater: { bbox: TheaterBBox; label?: string };
	sides: WarSide[];
	phases: WarPhase[];
	/** Fine timeline step in days while the war is active. */
	stepDays?: number;
	/** Battle entity ids linked to this war (entities remain in entities.json). */
	battleEntityIds?: string[];
	resampleCounts: WarResampleCounts;
	keyframes: WarKeyframe[];
}
