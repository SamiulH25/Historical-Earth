import { fetchWithRetry } from '../lib/fetch-with-timeout.js';

export interface WikidataCityRow {
	wikidataId: string;
	name: string;
	lon: number;
	lat: number;
	population?: number;
}

const WIKIDATA_SPARQL_URL = 'https://query.wikidata.org/sparql?format=json';
const WIKIDATA_TIMEOUT_MS = 30_000;
const USER_AGENT =
	'HistoricalEarth/0.0.1 (data build pipeline; https://github.com/historical-earth)';

interface SparqlBinding {
	city?: { value: string };
	cityLabel?: { value: string };
	lat?: { value: string };
	lon?: { value: string };
	population?: { value: string };
}

interface SparqlResponse {
	results?: { bindings?: SparqlBinding[] };
}

function extractQId(uri: string): string {
	const match = uri.match(/(Q\d+)$/);
	return match?.[1] ?? uri;
}

function buildValuesQuery(qIds: string[]): string {
	const values = qIds.map((id) => `wd:${id}`).join(' ');
	return `
SELECT ?city ?cityLabel ?lat ?lon WHERE {
  VALUES ?city { ${values} }
  ?city wdt:P625 ?coords .
  BIND(geof:latitude(?coords) AS ?lat)
  BIND(geof:longitude(?coords) AS ?lon)
  SERVICE wikibase:label { bd:serviceParam wikibase:language "en". }
}`;
}

/**
 * Fetch coordinates for explicit Wikidata Q-ids (fast, reliable).
 *
 * The previous “all cities in US/CA/MX” query used `wdt:P31/wdt:P279*` and often
 * caused Wikidata Query Service 502/504 timeouts. We only need coords for
 * entities we already curate.
 */
export async function fetchEntitiesByQIds(qIds: string[]): Promise<WikidataCityRow[]> {
	const unique = [...new Set(qIds.filter((id) => /^Q\d+$/.test(id)))];
	if (unique.length === 0) return [];

	const response = await fetchWithRetry(
		WIKIDATA_SPARQL_URL,
		{
			method: 'POST',
			headers: {
				Accept: 'application/sparql-results+json',
				'Content-Type': 'application/sparql-query',
				'User-Agent': USER_AGENT
			},
			body: buildValuesQuery(unique)
		},
		{ timeoutMs: WIKIDATA_TIMEOUT_MS, label: 'Wikidata SPARQL', maxAttempts: 3 }
	);

	if (!response.ok) {
		throw new Error(`Wikidata SPARQL failed: ${response.status} ${response.statusText}`);
	}

	const payload = (await response.json()) as SparqlResponse;
	const bindings = payload.results?.bindings ?? [];

	return bindings
		.map((row) => {
			const wikidataId = row.city?.value ? extractQId(row.city.value) : '';
			const lat = row.lat?.value ? Number.parseFloat(row.lat.value) : Number.NaN;
			const lon = row.lon?.value ? Number.parseFloat(row.lon.value) : Number.NaN;
			if (!wikidataId || Number.isNaN(lat) || Number.isNaN(lon)) return null;

			return {
				wikidataId,
				name: row.cityLabel?.value ?? wikidataId,
				lat,
				lon
			} satisfies WikidataCityRow;
		})
		.filter((row): row is WikidataCityRow => row !== null);
}

/** @deprecated name kept for build-data — pass curated Q-ids. */
export async function fetchNorthAmericanCities(qIds: string[]): Promise<WikidataCityRow[]> {
	return fetchEntitiesByQIds(qIds);
}
