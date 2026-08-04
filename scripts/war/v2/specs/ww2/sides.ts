import type { WarSide, TheaterBBox } from '../../../../src/lib/war/model.js';

/** WWII European theater belligerents — stable ids for control + runtime. */
export const WW2_THEATER_SIDES: WarSide[] = [
	{
		id: 'neutral',
		name: 'Neutral',
		color: '#8a8f98',
		opposes: []
	},
	{
		id: 'allies',
		name: 'Allies',
		color: '#5b8def',
		opposes: ['axis']
	},
	{
		id: 'axis',
		name: 'Axis',
		color: '#d45b5b',
		opposes: ['allies']
	}
];

export const WW2_THEATER_BBOX: TheaterBBox = [-30, 25, 60, 72];
