import type { ISODate } from './types';

/** Compare ISO-like date strings; supports negative years for BCE. */
export function compareDates(a: ISODate, b: ISODate): number {
	return parseHistoricalDate(a) - parseHistoricalDate(b);
}

export function isDateInRange(
	date: ISODate,
	validFrom?: ISODate,
	validTo?: ISODate | null
): boolean {
	if (validFrom && compareDates(date, validFrom) < 0) return false;
	if (validTo && compareDates(date, validTo) > 0) return false;
	return true;
}

function parseHistoricalDate(iso: string): number {
	const match = /^(-?\d+)-(\d{2})-(\d{2})$/.exec(iso);
	if (!match) return Date.parse(iso) || 0;

	const year = Number(match[1]);
	const month = Number(match[2]);
	const day = Number(match[3]);

	// Approximate ordinal for ordering; sufficient for snapshot selection
	return year * 372 + month * 31 + day;
}

export function findLatestSnapshot<T extends { date: ISODate }>(
	snapshots: T[],
	activeDate: ISODate
): T | undefined {
	let best: T | undefined;
	for (const snapshot of snapshots) {
		if (compareDates(snapshot.date, activeDate) <= 0) {
			if (!best || compareDates(snapshot.date, best.date) > 0) {
				best = snapshot;
			}
		}
	}
	return best;
}
