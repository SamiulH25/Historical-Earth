import type { Position } from 'geojson';

/** Max longitude jump before inserting a great-circle-friendly midpoint on globe views. */
const MAX_ROUTE_LON_JUMP = 18;

function midpoint(a: Position, b: Position): Position {
	return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
}

/**
 * Inserts intermediate points so trade routes do not cut straight across the
 * continent when rendered on a globe at low zoom.
 */
export function densifyRouteCoordinates(coordinates: Position[]): Position[] {
	if (coordinates.length < 2) return coordinates;

	const densified: Position[] = [coordinates[0]];

	for (let i = 1; i < coordinates.length; i++) {
		const prev = densified[densified.length - 1];
		const next = coordinates[i];
		const lonJump = Math.abs(next[0] - prev[0]);

		if (lonJump > MAX_ROUTE_LON_JUMP) {
			const mid = midpoint(prev, next);
			// Bias north through Canada for east–west NA corridors.
			mid[1] = Math.max(mid[1], 48);
			densified.push(mid);
		}

		densified.push(next);
	}

	return densified;
}
