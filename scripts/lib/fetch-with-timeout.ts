export class FetchTimeoutError extends Error {
	constructor(label: string, timeoutMs: number) {
		super(`${label} timed out after ${timeoutMs}ms`);
		this.name = 'FetchTimeoutError';
	}
}

const RETRYABLE_STATUS = new Set([429, 502, 503, 504]);

export async function fetchWithTimeout(
	url: string,
	options: RequestInit = {},
	timeoutMs = 30_000,
	label = url
): Promise<Response> {
	const controller = new AbortController();
	const timer = setTimeout(() => controller.abort(), timeoutMs);

	try {
		return await fetch(url, { ...options, signal: controller.signal });
	} catch (error) {
		if (error instanceof Error && error.name === 'AbortError') {
			throw new FetchTimeoutError(label, timeoutMs);
		}
		throw error;
	} finally {
		clearTimeout(timer);
	}
}

export async function fetchWithRetry(
	url: string,
	options: RequestInit = {},
	{
		timeoutMs = 30_000,
		label = url,
		maxAttempts = 3,
		delayMs = 2000
	}: {
		timeoutMs?: number;
		label?: string;
		maxAttempts?: number;
		delayMs?: number;
	} = {}
): Promise<Response> {
	let lastError: Error | undefined;

	for (let attempt = 1; attempt <= maxAttempts; attempt++) {
		try {
			const response = await fetchWithTimeout(url, options, timeoutMs, label);
			if (response.ok || !RETRYABLE_STATUS.has(response.status) || attempt === maxAttempts) {
				return response;
			}
			lastError = new Error(`${label} failed: ${response.status} ${response.statusText}`);
			console.warn(
				`${label}: HTTP ${response.status} (attempt ${attempt}/${maxAttempts}) — retrying…`
			);
		} catch (error) {
			lastError = error instanceof Error ? error : new Error(String(error));
			if (attempt === maxAttempts) throw lastError;
			console.warn(`${label}: ${lastError.message} (attempt ${attempt}/${maxAttempts}) — retrying…`);
		}

		await new Promise((resolve) => setTimeout(resolve, delayMs * attempt));
	}

	throw lastError ?? new Error(`${label} failed after ${maxAttempts} attempts`);
}
