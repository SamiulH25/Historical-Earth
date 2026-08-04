import type { ISODate } from '$lib/types/data';

/** Geographic bounding box: [west, south, east, north]. */
export type TheaterBBox = [west: number, south: number, east: number, north: number];

export interface WarTheater {
	bbox: TheaterBBox;
	label?: string;
}

export interface WarBelligerent {
	/** Stable side key, e.g. "union" | "confederacy". */
	side: string;
	name: string;
	/** CSS color used for front lines and legend. */
	color: string;
}

export interface WarPhase {
	id: string;
	name: string;
	start: ISODate;
	end: ISODate;
	summary?: string;
}

/** War container metadata carried on the war entity's RichCardContent. */
export interface WarMetadata {
	theater: WarTheater;
	belligerents: WarBelligerent[];
	phases: WarPhase[];
	/** Fine timeline step in days while the war is active (e.g. 7 = weekly). */
	stepDays: number;
	battleEntityIds?: string[];
	frontEntityIds?: string[];
}
