import { parseWarTheaterArtifact } from '$lib/schemas/warTheater';
import type { WarTheaterArtifact } from './model';

const ARTIFACT_CACHE_MAX = 8;

const artifactByWarId = new Map<string, WarTheaterArtifact>();
const inflightArtifactFetches = new Map<
	string,
	{ controller: AbortController; promise: Promise<WarTheaterArtifact> }
>();

let manifestWarPaths: Map<string, string> | null = null;
let manifestPromise: Promise<Map<string, string>> | null = null;
let registeredArtifactWarIds: ReadonlySet<string> = new Set();

/** Sync peek at war ids with v2 theater artifacts (empty until manifest loads). */
export function peekRegisteredArtifactWarIds(): ReadonlySet<string> {
	return registeredArtifactWarIds;
}

/** Load manifest artifact registry and return registered war ids. */
export async function ensureArtifactRegistryLoaded(): Promise<ReadonlySet<string>> {
	await loadWarTheaterPaths();
	return registeredArtifactWarIds;
}

function trimArtifactCache(): void {
	if (artifactByWarId.size <= ARTIFACT_CACHE_MAX) return;
	const oldest = artifactByWarId.keys().next().value;
	if (oldest) artifactByWarId.delete(oldest);
}

async function loadWarTheaterPaths(): Promise<Map<string, string>> {
	if (manifestWarPaths) return manifestWarPaths;
	if (!manifestPromise) {
		manifestPromise = fetch('/data/manifest.json')
			.then((response) => {
				if (!response.ok) {
					throw new Error(`Failed to load manifest: ${response.status}`);
				}
				return response.json() as Promise<{
					files?: { warTheatersV2?: { warId: string; path: string }[] };
				}>;
			})
			.then((manifest) => {
				manifestWarPaths = new Map(
					(manifest.files?.warTheatersV2 ?? []).map((ref) => [ref.warId, ref.path])
				);
				registeredArtifactWarIds = new Set(manifestWarPaths.keys());
				return manifestWarPaths;
			})
			.catch((error) => {
				// Do not poison the session: allow a later retry after a transient failure.
				manifestPromise = null;
				throw error;
			});
	}
	return manifestPromise;
}

export async function hasWarTheaterArtifact(warId: string): Promise<boolean> {
	const paths = await loadWarTheaterPaths();
	return paths.has(warId);
}

export async function loadWarTheaterArtifact(warId: string): Promise<WarTheaterArtifact> {
	const cached = artifactByWarId.get(warId);
	if (cached) return cached;

	const inflight = inflightArtifactFetches.get(warId);
	if (inflight) return inflight.promise;

	const paths = await loadWarTheaterPaths();
	const path = paths.get(warId);
	if (!path) {
		throw new Error(`No war theater artifact registered for ${warId}`);
	}

	const controller = new AbortController();
	const promise = fetch(`/data/${path}`, { signal: controller.signal })
		.then((response) => {
			if (!response.ok) {
				throw new Error(`Failed to load war theater ${warId}: ${response.status}`);
			}
			return response.json();
		})
		.then((data) => {
			const artifact = parseWarTheaterArtifact(data);
			artifactByWarId.set(warId, artifact);
			trimArtifactCache();
			return artifact;
		})
		.finally(() => {
			inflightArtifactFetches.delete(warId);
		});

	inflightArtifactFetches.set(warId, { controller, promise });
	return promise;
}

export function clearWarTheaterArtifactCache(): void {
	artifactByWarId.clear();
	for (const { controller } of inflightArtifactFetches.values()) {
		controller.abort();
	}
	inflightArtifactFetches.clear();
	manifestWarPaths = null;
	manifestPromise = null;
	registeredArtifactWarIds = new Set();
}
