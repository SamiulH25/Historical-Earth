import { fetchWithRetry } from '../lib/fetch-with-timeout.js';

const WIKIPEDIA_API = 'https://en.wikipedia.org/w/api.php';
const API_TIMEOUT_MS = 30_000;
const USER_AGENT =
	'HistoricalEarth/0.0.1 (data build pipeline; https://github.com/historical-earth)';

function chunk<T>(items: T[], size: number): T[][] {
	const batches: T[][] = [];
	for (let i = 0; i < items.length; i += size) {
		batches.push(items.slice(i, i + size));
	}
	return batches;
}

export interface TitleResolution {
	title: string;
	qId?: string;
}

/**
 * Resolve English Wikipedia article titles to Wikidata Q-ids via MediaWiki API.
 */
export async function resolveWikipediaTitlesToQIds(titles: string[]): Promise<TitleResolution[]> {
	const unique = [...new Set(titles.map((t) => t.trim()).filter(Boolean))];
	const results: TitleResolution[] = [];

	for (const batch of chunk(unique, 50)) {
		const params = new URLSearchParams({
			action: 'query',
			format: 'json',
			prop: 'pageprops',
			ppprop: 'wikibase_item',
			titles: batch.join('|')
		});

		const response = await fetchWithRetry(
			`${WIKIPEDIA_API}?${params}`,
			{ headers: { 'User-Agent': USER_AGENT } },
			{ timeoutMs: API_TIMEOUT_MS, label: 'Wikipedia API', maxAttempts: 3 }
		);

		if (!response.ok) {
			throw new Error(`Wikipedia API failed: ${response.status} ${response.statusText}`);
		}

		const payload = (await response.json()) as {
			query?: { pages?: Record<string, { title?: string; pageprops?: { wikibase_item?: string } }> };
		};

		const pages = payload.query?.pages ?? {};
		for (const page of Object.values(pages)) {
			const title = page.title ?? '';
			results.push({
				title,
				qId: page.pageprops?.wikibase_item
			});
		}
	}

	const byTitle = new Map(results.map((row) => [row.title, row]));
	return unique.map((title) => byTitle.get(title) ?? { title });
}
