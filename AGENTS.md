# Parallel work boundaries

When multiple agents work on Historical Earth, **stay inside your module** and do not modify files owned by other phases without coordination.

## Phase 0 — Globe scaffold (owner: foundation)

| Owns | Do not modify |
|------|----------------|
| `vite.config.ts` | `src/lib/time/*`, `scripts/*` |
| `src/lib/maplibre/map.ts`, `imagery.ts`, `layerIds.ts` | `src/lib/layers/*` |
| `src/lib/components/GlobeViewer.svelte` (lifecycle only) | `TimelineUI.svelte`, `RichCard.svelte` |
| `src/routes/+layout.ts`, `+layout.svelte`, `layout.css` | |
| `src/routes/+page.svelte` (shell only — import slots) | |

**Integration:** GlobeViewer may import layer attach functions from `src/lib/layers/index.ts` — call them from `onMount` after map creation.

## Phase 1 — Time system

| Owns | Do not modify |
|------|----------------|
| `src/lib/time/timeEngine.ts` | `map.ts`, `scripts/*` |
| `src/lib/time/granularity.ts` | `GlobeViewer.svelte` internals |
| `src/lib/stores/timeStore.ts` | `pickController.ts` |
| `src/lib/components/TimelineUI.svelte` | `RichCard.svelte` |
| `src/lib/components/DateDisplay.svelte` | |

**Integration:** Subscribe to `timeStore`; export `TimeEngine` API used by layers and UI.

## Phase 2 — Data pipeline

| Owns | Do not modify |
|------|----------------|
| `scripts/**` | `src/lib/maplibre/*` |
| `static/data/**` | Svelte routes except data imports |
| `src/lib/types/data.ts` | UI components |
| `src/lib/schemas/**` | `timeStore.ts` |

**Integration:** Output validated JSON consumed by layers; document paths in `static/data/manifest.json`.

## Phase 3 — Interaction & layers

| Owns | Do not modify |
|------|----------------|
| `src/lib/layers/**` | `timeEngine.ts`, `granularity.ts` |
| `src/lib/maplibre/pickController.ts` | `map.ts` (extend via exports) |
| `src/lib/components/RichCard.svelte` | `TimelineUI.svelte` |
| `src/lib/stores/selectionStore.ts` | `scripts/*` |

**Integration:** Layers read `activeDate` from store; picking sets `selectionStore`; `+page.svelte` may import Timeline + RichCard.

## Shared integration point

`src/routes/+page.svelte` is the assembly layer — each phase adds imports/components here minimally.
