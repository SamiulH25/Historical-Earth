import type { MapEntity } from '../../src/lib/types/data.js';
import { NORTH_AMERICA_EVENT_ARTICLE_TITLES } from '../curated/north-america-event-articles.js';
import { resolveWikipediaTitlesToQIds } from './resolve-titles.js';
import { fetchEntityRecords, type WikidataEntityRecord } from './wikidata-api.js';

function visibilityWindow(record: WikidataEntityRecord): { validFrom: string; validTo: string } {
	if (record.startDate && record.endDate) {
		return { validFrom: record.startDate, validTo: record.endDate };
	}
	if (record.startDate) {
		const year = record.startDate.slice(0, 4);
		return { validFrom: record.startDate, validTo: `${year}-12-31` };
	}
	if (record.pointDate) {
		const year = Number.parseInt(record.pointDate.slice(0, 4), 10);
		if (Number.isFinite(year)) {
			if (year < 1900) {
				return { validFrom: `${year}-01-01`, validTo: `${year}-12-31` };
			}
			const midpoint = Date.parse(`${record.pointDate}T12:00:00Z`);
			if (Number.isNaN(midpoint)) {
				return { validFrom: `${year}-01-01`, validTo: `${year}-12-31` };
			}
			const from = new Date(midpoint);
			from.setUTCDate(from.getUTCDate() - 21);
			const to = new Date(midpoint);
			to.setUTCDate(to.getUTCDate() + 21);
			return {
				validFrom: from.toISOString().slice(0, 10),
				validTo: to.toISOString().slice(0, 10)
			};
		}
	}
	const year = new Date().getUTCFullYear();
	return { validFrom: '1600-01-01', validTo: `${year}-12-31` };
}

function recordToMapEntity(record: WikidataEntityRecord): MapEntity {
	const { validFrom, validTo } = visibilityWindow(record);
	const dateLabel = record.pointDate
		? record.pointDate
		: record.startDate && record.endDate
			? `${record.startDate} – ${record.endDate}`
			: record.startDate ?? validFrom;

	const summary =
		record.description ??
		`${record.label} (${dateLabel}). Imported from Wikipedia/Wikidata (${record.qId}).`;

	return {
		id: `event-wd-${record.qId}`,
		type: 'event',
		name: record.label,
		position: { lon: record.lon!, lat: record.lat! },
		validFrom,
		validTo,
		wikidataId: record.qId,
		card: {
			title: record.label,
			dateLabel,
			summary,
			wikidataUrl: `https://www.wikidata.org/wiki/${record.qId}`
		}
	};
}

export interface FetchWikipediaEventsResult {
	events: MapEntity[];
	resolved: number;
	imported: number;
	skippedNoQId: string[];
	skippedNoCoords: string[];
}

/**
 * Resolve Wikipedia article titles to Wikidata records and map to event entities.
 */
export async function fetchEventsFromWikipediaArticles(
	titles: string[] = NORTH_AMERICA_EVENT_ARTICLE_TITLES
): Promise<FetchWikipediaEventsResult> {
	const resolutions = await resolveWikipediaTitlesToQIds(titles);
	const skippedNoQId = resolutions.filter((row) => !row.qId).map((row) => row.title);
	const qIds = resolutions.map((row) => row.qId).filter((id): id is string => Boolean(id));

	const records = await fetchEntityRecords(qIds);
	const recordByQId = new Map(records.map((record) => [record.qId, record]));

	const skippedNoCoords: string[] = [];
	for (const row of resolutions) {
		if (row.qId && !recordByQId.has(row.qId)) {
			skippedNoCoords.push(row.title);
		}
	}

	const events: MapEntity[] = [];
	for (const record of records) {
		try {
			events.push(recordToMapEntity(record));
		} catch (error) {
			const message = error instanceof Error ? error.message : String(error);
			console.warn(`Skipping Wikidata event ${record.qId} (${record.label}): ${message}`);
		}
	}

	return {
		events,
		resolved: qIds.length,
		imported: events.length,
		skippedNoQId,
		skippedNoCoords
	};
}
