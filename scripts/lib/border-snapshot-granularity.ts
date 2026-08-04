import type { GranularityRule } from '../../src/lib/types/data.js';
import { WAR_TRANSITION_SNAPSHOT_DATES } from '../geo/war-transition-anchors.js';

/** WW2 occupation sub-snapshots (also in world-borders WW2_SNAPSHOT_DATES). */
const WW2_SUB_YEAR_SNAPSHOT_DATES = [
	'1939-09-01',
	'1940-06-22',
	'1941-06-22',
	'1941-07-01',
	'1942-06-01',
	'1943-09-08',
	'1944-08-01',
	'1945-05-08'
] as const;

/** Civil-war sub-year snapshots — stepping must not skip these when scrubbing. */
const CIVIL_WAR_SUB_YEAR_SNAPSHOT_DATES = [
	'1861-04-12',
	'1862-03-01',
	'1862-09-01',
	'1863-05-01',
	'1863-07-05',
	'1863-12-01',
	'1864-02-01',
	'1864-09-01',
	'1865-04-03',
	'1865-04-15',
	'1865-04-26',
	'1865-05-26'
] as const;

export const REQUIRED_SUB_YEAR_BORDER_SNAPSHOTS = [
	...WAR_TRANSITION_SNAPSHOT_DATES,
	...WW2_SUB_YEAR_SNAPSHOT_DATES,
	...CIVIL_WAR_SUB_YEAR_SNAPSHOT_DATES
] as const;

function dayBefore(isoDate: string): string {
	const d = new Date(`${isoDate}T12:00:00Z`);
	d.setUTCDate(d.getUTCDate() - 1);
	return d.toISOString().slice(0, 10);
}

function isSubYearSnapshot(date: string): boolean {
	return !date.endsWith('-01-01');
}

/**
 * Fine-grained world stepping between sub-year border snapshots so the timeline
 * can land on treaty dates (e.g. 1920-06-04) instead of skipping them with
 * yearly steps from mid-year positions.
 */
export function buildBorderSnapshotGranularityRules(
	borderSnapshotDates: readonly string[]
): GranularityRule[] {
	const sorted = [...borderSnapshotDates].sort();
	const subYearDates = sorted.filter(isSubYearSnapshot);
	const rules: GranularityRule[] = [];

	for (const snapshotDate of subYearDates) {
		const idx = sorted.indexOf(snapshotDate);
		const nextSnapshot = sorted[idx + 1];
		const end = nextSnapshot ? dayBefore(nextSnapshot) : snapshotDate;

		rules.push({
			regionId: 'world',
			from: snapshotDate,
			to: end,
			stepDays: 1,
			reason: `Border snapshot ${snapshotDate}`
		});
	}

	return rules;
}

export function assertRequiredSubYearSnapshotsPresent(borderSnapshotDates: readonly string[]): void {
	const missing = REQUIRED_SUB_YEAR_BORDER_SNAPSHOTS.filter(
		(date) => !borderSnapshotDates.includes(date)
	);
	if (missing.length > 0) {
		throw new Error(
			`Missing required sub-year border snapshots: ${missing.join(', ')}`
		);
	}
}
