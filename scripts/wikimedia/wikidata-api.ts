import { fetchWithRetry } from '../lib/fetch-with-timeout.js';

/** Minimum calendar year for Wikipedia/Wikidata event import. */
export const MIN_EVENT_YEAR = 1600;

const WIKIDATA_API = 'https://www.wikidata.org/w/api.php';
const API_TIMEOUT_MS = 45_000;
const USER_AGENT =
	'HistoricalEarth/0.0.1 (data build pipeline; https://github.com/historical-earth)';

function chunk<T>(items: T[], size: number): T[][] {
	const batches: T[][] = [];
	for (let i = 0; i < items.length; i += size) {
		batches.push(items.slice(i, i + size));
	}
	return batches;
}

interface WikidataSnak {
	snaktype?: string;
	property?: string;
	datavalue?: {
		type?: string;
		value?: {
			time?: string;
			latitude?: number;
			longitude?: number;
			id?: string;
			amount?: string;
		};
	};
}

interface WikidataEntity {
	id?: string;
	labels?: Record<string, { value?: string }>;
	descriptions?: Record<string, { value?: string }>;
	claims?: Record<string, WikidataClaim[]>;
}

interface WikidataClaim {
	mainsnak?: WikidataSnak;
}

export interface WikidataEntityRecord {
	qId: string;
	label: string;
	description?: string;
	pointDate?: string;
	startDate?: string;
	endDate?: string;
	lon?: number;
	lat?: number;
}

export async function fetchWikidataEntities(qIds: string[]): Promise<Map<string, WikidataEntity>> {
	const unique = [...new Set(qIds.filter((id) => /^Q\d+$/.test(id)))];
	const map = new Map<string, WikidataEntity>();

	for (const batch of chunk(unique, 50)) {
		const params = new URLSearchParams({
			action: 'wbgetentities',
			format: 'json',
			props: 'labels|descriptions|claims',
			languages: 'en',
			ids: batch.join('|')
		});

		const response = await fetchWithRetry(
			`${WIKIDATA_API}?${params}`,
			{ headers: { 'User-Agent': USER_AGENT } },
			{ timeoutMs: API_TIMEOUT_MS, label: 'Wikidata API', maxAttempts: 3 }
		);

		if (!response.ok) {
			throw new Error(`Wikidata API failed: ${response.status} ${response.statusText}`);
		}

		const payload = (await response.json()) as { entities?: Record<string, WikidataEntity> };
		for (const [id, entity] of Object.entries(payload.entities ?? {})) {
			if (id !== '-1') map.set(id, entity);
		}
	}

	return map;
}

function firstClaimValue(entity: WikidataEntity, property: string): WikidataSnak['datavalue'] | undefined {
	const claim = entity.claims?.[property]?.[0]?.mainsnak;
	if (!claim || claim.snaktype !== 'value' || !claim.datavalue) return undefined;
	return claim.datavalue;
}

function parseWikidataTime(time?: string): string | undefined {
	if (!time) return undefined;
	const match = time.match(/^([+-]?\d{4})-(\d{2})-(\d{2})/);
	if (!match) return undefined;
	const year = Number.parseInt(match[1].replace('+', ''), 10);
	if (Number.isNaN(year)) return undefined;
	return `${String(year).padStart(4, '0')}-${match[2]}-${match[3]}`;
}

function getCoordinateFromEntity(entity: WikidataEntity): { lon: number; lat: number } | undefined {
	const coord = firstClaimValue(entity, 'P625');
	if (coord?.type === 'globecoordinate' && coord.value) {
		const lat = coord.value.latitude;
		const lon = coord.value.longitude;
		if (lat !== undefined && lon !== undefined) return { lat, lon };
	}
	return undefined;
}

function getLocationQId(entity: WikidataEntity): string | undefined {
	const location = firstClaimValue(entity, 'P276');
	if (location?.type === 'wikibase-entityid' && location.value?.id) return location.value.id;
	const place = firstClaimValue(entity, 'P131');
	if (place?.type === 'wikibase-entityid' && place.value?.id) return place.value.id;
	return undefined;
}

function isNorthAmericaPosition(lon: number, lat: number): boolean {
	return lon >= -175 && lon <= -50 && lat >= 8 && lat <= 85;
}

export function entityToRecord(
	qId: string,
	entity: WikidataEntity,
	entityLookup: Map<string, WikidataEntity>
): WikidataEntityRecord | null {
	const label = entity.labels?.en?.value ?? qId;
	const description = entity.descriptions?.en?.value;

	const pointDate = parseWikidataTime(firstClaimValue(entity, 'P585')?.value?.time);
	const startDate = parseWikidataTime(firstClaimValue(entity, 'P580')?.value?.time);
	const endDate = parseWikidataTime(firstClaimValue(entity, 'P582')?.value?.time);

	let coords = getCoordinateFromEntity(entity);
	if (!coords) {
		const locationQId = getLocationQId(entity);
		if (locationQId) {
			const locationEntity = entityLookup.get(locationQId);
			if (locationEntity) {
				coords = getCoordinateFromEntity(locationEntity);
				if (!coords) {
					const parentQId = getLocationQId(locationEntity);
					if (parentQId) {
						const parent = entityLookup.get(parentQId);
						if (parent) coords = getCoordinateFromEntity(parent);
					}
				}
			}
		}
	}

	if (!coords || !isNorthAmericaPosition(coords.lon, coords.lat)) {
		return null;
	}

	const anchorYear = pointDate
		? Number.parseInt(pointDate.slice(0, 4), 10)
		: startDate
			? Number.parseInt(startDate.slice(0, 4), 10)
			: undefined;
	if (anchorYear !== undefined && anchorYear < MIN_EVENT_YEAR) {
		return null;
	}

	return {
		qId,
		label,
		description,
		pointDate,
		startDate,
		endDate,
		lon: coords.lon,
		lat: coords.lat
	};
}

export async function fetchEntityRecords(qIds: string[]): Promise<WikidataEntityRecord[]> {
	const lookup = await fetchWikidataEntities(qIds);
	const locationQIds = new Set<string>();

	for (const entity of lookup.values()) {
		const locationQId = getLocationQId(entity);
		if (locationQId && !lookup.has(locationQId)) locationQIds.add(locationQId);
	}

	if (locationQIds.size > 0) {
		const extra = await fetchWikidataEntities([...locationQIds]);
		for (const [id, entity] of extra) lookup.set(id, entity);
	}

	const records: WikidataEntityRecord[] = [];
	const requested = new Set(qIds);

	for (const qId of requested) {
		const entity = lookup.get(qId);
		if (!entity) continue;
		const record = entityToRecord(qId, entity, lookup);
		if (record) records.push(record);
	}

	return records;
}
