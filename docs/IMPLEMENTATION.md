# Historical Earth — Implementation Plan

**Status:** Draft v1  
**Last updated:** July 30, 2026 (stack: SvelteKit)  
**Companion:** [VISION.md](./VISION.md), [REQUIREMENTS.md](./REQUIREMENTS.md)

---

## 1. Technical Strategy

Build a **static-first responsive web app**: a Cesium-powered 3D globe with UI overlays, driven by **preprocessed geospatial and Wikidata bundles** shipped with the site (or loaded from a CDN). Avoid a heavy runtime dependency on live Wikidata queries for v1—use a **data build pipeline** that extracts, validates, and packs entities for fast client load.

**Why static-first:**

- Predictable performance for globe + timeline scrubbing
- No auth backend required for v1
- Easier caching and cheaper hosting
- Editorial control over narrative quality before display

Live Wikidata can be added later for freshness; v1 optimizes for reliability and speed.

---

## 2. Recommended Framework & Library Stack

### 2.1 Core Stack (Recommended)

| Layer | Choice | Rationale |
|-------|--------|-----------|
| Language | **TypeScript** | Type safety for geo/time models and Cesium APIs |
| App framework | **SvelteKit** (Svelte 5) | Lean runtime, excellent performance for overlay UI + frequent timeline updates; static export via adapter-static |
| Build tool | **Vite** (via SvelteKit) | Fast dev, simple static deploy |
| Static deploy | **@sveltejs/adapter-static** | SPA/SSG output for Cloudflare Pages / Vercel |
| Globe | **CesiumJS** | Best-in-class 3D globe; Google Earth–like UX |
| Svelte ↔ Cesium | **Direct integration** (`onMount` / `onDestroy` + container element) | No mature Svelte-Cesium wrapper needed; full control over viewer lifecycle |
| Styling | **Tailwind CSS** | Fast overlay UI; minimal CSS overhead on fullscreen globe |
| State | **Svelte 5 runes** (`$state`, `$derived`) + **writable stores** where shared across non-component modules | Global date, selection, playback; layers read from stores without React-style re-render overhead |
| Date/time | **Temporal polyfill** or **date-fns** | ISO date handling for timeline |
| Geo | **@turf/turf** | Bounding boxes, clipping, simple geospatial helpers |
| Data fetch (build time) | **Node scripts** + `wikidata-sdk` / SPARQL HTTP | Extract Wikidata to JSON |
| Validation | **Zod** | Schema validation for packed entity/border bundles |
| Unit tests | **Vitest** + **@testing-library/svelte** | Aligns with Vite/SvelteKit toolchain |
| Deploy | **Cloudflare Pages** or **Vercel** | Static hosting, CDN, env vars for tokens |

### 2.2 Cesium-Specific

| Item | Detail |
|------|--------|
| Imagery | Cesium ion world imagery/terrain (free tier with token) or Bing/OSM alternatives per license review |
| Vector data | `GeoJsonDataSource`, custom `Primitive`/`GroundPrimitive` for borders |
| Entities | `Entity` API for cities, events, routes (billboards, polylines, polygons) |
| Time | `Cesium.Clock` + `Timeline` (optional) synced with app timeline state |
| Picking | `viewer.scene.drillPick` / `pickPosition` for click targets |

**Environment variable:** `PUBLIC_CESIUM_ION_TOKEN` (SvelteKit public env; never commit).

### 2.3 Why Svelte over React for this project

| Factor | Svelte advantage here |
|--------|------------------------|
| Timeline scrubbing | Fine-grained UI updates without virtual DOM reconciliation on every frame |
| Bundle size | Smaller client runtime; budget matters when Cesium is already heavy |
| Overlay UI | Cards, timeline, and date display are mostly local state + light bindings |
| Cesium boundary | Globe lives outside Svelte’s DOM tree; a thin integration layer (`GlobeViewer.svelte`) is enough |
| Static site | SvelteKit + adapter-static is a clean fit for a data-driven SPA with no server in v1 |

### 2.4 Alternatives Considered

| Option | Verdict |
|--------|---------|
| React + resium | Strong ecosystem; passed over for leaner runtime and preferred authoring model |
| Vite + Svelte (no Kit) | Lighter; SvelteKit adds routing, adapters, and conventions worth keeping for growth |
| Three.js custom globe | More control but high effort to match Cesium geospatial tooling |
| Mapbox GL 2D | Good for flat maps; weaker for Google Earth–style 3D globe hero |
| Deck.gl | Strong for layers; less complete as a globe product shell |
| Godot export | Better for game-like sim; worse for web map data iteration and Wikidata pipelines |

---

## 3. Architecture Overview

```
┌─────────────────────────────────────────────────────────────┐
│                     Browser (SPA)                           │
│  ┌──────────────┐  ┌──────────────┐  ┌────────────────────┐ │
│  │ Svelte UI    │  │ Time Engine  │  │ Cesium Viewer      │ │
│  │ (cards,      │◄─┤ date, speed, │◄─┤ borders, cities,   │ │
│  │  timeline)   │  │ granularity) │  │ routes, picking)   │ │
│  └──────────────┘  └──────────────┘  └────────────────────┘ │
│         ▲                  ▲                    ▲           │
│         └──────────────────┴────────────────────┘           │
│              Svelte stores / runes ($state)                 │
│                            ▲                                │
│                   Static JSON bundles                       │
│         (borders, entities, events, routes)                 │
└─────────────────────────────────────────────────────────────┘
                            ▲
                   Build pipeline (CI/local)
┌─────────────────────────────────────────────────────────────┐
│  Wikidata SPARQL  │  GIS sources  │  Manual curation CSV   │
│  → normalize      │  → GeoJSON    │  → merge & validate    │
│  → pack tiles by date / region                              │
└─────────────────────────────────────────────────────────────┘
```

### 3.1 Key Runtime Modules

| Module | Responsibility |
|--------|----------------|
| `GlobeViewer.svelte` | Cesium viewer init/destroy, camera, base imagery |
| `borderLayer.ts` | Load date-keyed border GeoJSON; show/hide or morph by active date |
| `entityLayer.ts` | Cities, events, leaders—visibility filtered by date |
| `relationLayer.ts` | Trade routes, conflict overlays, neighbor links |
| `timeEngine.ts` | Active date, granularity, play/pause, speed, step/scrub handlers |
| `granularity.ts` | Rules table: region/era → step size (day/month/year) |
| `pickController.ts` | Map click → entity ID → card payload |
| `RichCard.svelte` | Overlay panel: title, body, media, Wikidata link |
| `TimelineUI.svelte` | Fullscreen-friendly scrubber + controls |
| `timeStore.ts` | Writable store / rune-backed module API for `activeDate`, playback |

### 3.2 Data Model (Conceptual)

```typescript
// Illustrative — implement with Zod schemas

type ISODate = string; // "2010-06-15"

interface BorderSnapshot {
  date: ISODate;           // valid-from (snapshots keyed by change dates)
  geojson: GeoJSON.FeatureCollection;
  source: string;          // Wikidata Q-id or dataset id
}

interface MapEntity {
  id: string;
  type: "city" | "conflict" | "event" | "leader" | "route" | "geography";
  name: string;
  position: { lon: number; lat: number };
  geometry?: GeoJSON.Geometry;  // polygons, lines
  validFrom?: ISODate;
  validTo?: ISODate;
  wikidataId?: string;
  card: RichCardContent;
}

interface RichCardContent {
  title: string;
  summary: string;         // 2-4 sentences for v1
  dateLabel: string;
  imageUrl?: string;
  wikidataUrl?: string;
  relatedEntityIds?: string[];
}

interface GranularityRule {
  regionId: string;
  from: ISODate;
  to: ISODate;
  stepDays: number;        // adaptive step size
  reason?: string;         // e.g. "Iraq War", "Haiti crisis"
}
```

---

## 4. Data Pipeline

### 4.1 Wikidata Extraction

1. **SPARQL queries** for North American administrative entities, cities above population threshold, events 2000–present with coordinates.
2. Map to internal `MapEntity` schema.
3. Pull labels/descriptions (English v1) and image (`P18`) where available.
4. Store Wikidata Q-id on every record for attribution and future updates.

**Example entity types to query:**

- Countries and subdivisions with `P31` and start/end time (`P580`/`P582`)
- Cities with `P625` coordinates
- Events with `P585` (point in time) or range
- People with `P19`/`P20` or `P937` (work location) when relevant

### 4.2 Border / Geometry Sources

Wikidata geometry coverage varies. Plan for a **merged pipeline**:

| Source | Use |
|--------|-----|
| Wikidata | Polity metadata, some geometries, temporal validity |
| Natural Earth (admin 0/1) | Baseline modern country/subdivision shapes |
| Manual GeoJSON patches | Corrections, conflict zones, time-specific overrides |
| CShapes 2.0 (if needed for earlier expansion) | Not required for 2000+ North America but useful later |

**v1 approach:** Snapshot borders at meaningful change dates rather than continuous topology animation for every boundary micro-change.

### 4.3 Build Commands (Target)

```bash
# Planned scripts/package.json commands
npm run data:fetch      # Wikidata + GIS download
npm run data:build      # Normalize, merge, snapshot by date
npm run data:validate   # Zod validation, report gaps
npm run dev             # Vite + Cesium dev server
npm run build           # Production static build
```

Output: `static/data/borders/<YYYY-MM-DD>.json`, `static/data/entities.json`, `static/data/granularity.json`.

Civil War scenario snapshots use sub-year ISO dates (e.g. `1862-03-01` for Tennessee recapture) so Union/CSA geometry advances within the war.

---

## 5. Time System Design

### 5.1 Adaptive Granularity

Maintain a **rules table** (JSON) evaluated by `TimeEngine`:

| Condition | Example step |
|-----------|--------------|
| Default 2000–today, most of region | 1 year |
| US election / inauguration windows | 1 month |
| Major conflict curation windows | 1 week or 1 day |
| User scrubbing (free drag) | Continuous date (smooth UI) |
| User playback | Snap to nearest allowed step from rules |

Rules are **data-driven** so curators can tighten granularity without code changes.

### 5.2 Border Transitions

| Scenario | Approach |
|----------|----------|
| Same topology, minor changes | Crossfade or alpha swap between snapshots |
| Topology change (split/merge) | Step to discrete snapshot; optional simple morph for v1 |
| Scrubbing | Interpolate camera/UI smoothly; geometry swaps at snapshot boundaries |

**v1 realism:** Prefer **correct stepped snapshots** over flawed morphing. Smooth scrubbing applies to timeline UI and camera; borders snap at data resolution.

### 5.3 Cesium Clock Sync

- App `activeDate` drives which layers are visible.
- Optional: bind `viewer.clock` for Cesium-native time-dynamic entities later.
- v1: filter static layers by date in application logic (simpler, easier to debug).

---

## 6. UI Layout (Fullscreen Globe)

```
┌────────────────────────────────────────────────────────────┐
│  [Logo/name?]                    [Current date: 2015-03-01] │
│                                                            │
│                     CESIUM GLOBE (full viewport)           │
│                                                            │
│   ┌─────────────────────┐                                  │
│   │ Rich Card (floating) │  ← appears on pick, dismissible │
│   │ title, image, text   │                                  │
│   └─────────────────────┘                                  │
│                                                            │
│  ◀  ▶  │════════●══════════│  2000 ———— today   [1x ▼]   │
│         scrubber + play + speed                            │
└────────────────────────────────────────────────────────────┘
```

- Cards: semi-transparent panel, max-width on desktop; bottom sheet style on mobile.
- Timeline: bottom overlay; always visible.
- Donation link: small footer corner (post-MVP within v1 if time allows).

---

## 7. Implementation Phases

### Phase 0 — Project Scaffold (Week 1)

- [ ] Init SvelteKit + TypeScript + Tailwind + adapter-static
- [ ] Integrate CesiumJS (vite-plugin-cesium or manual static copy)
- [ ] Cesium ion token via env
- [ ] Basic `GlobeViewer` with navigation
- [ ] Deploy empty shell to staging CDN

**Exit:** Globe spins in production URL on desktop and mobile.

### Phase 1 — Time Shell (Week 2)

- [ ] `TimeEngine` + `TimelineUI` (scrub, step, play, speed)
- [ ] Prominent date display
- [ ] Static mock border layer (2–3 hardcoded GeoJSON snapshots)
- [ ] Verify scrub vs. play behavior (hybrid model)

**Exit:** User can change date and see deliberate border swaps on mock data.

### Phase 2 — Data Pipeline (Weeks 3–4)

- [ ] Wikidata SPARQL scripts for cities and events (North America, 2000+)
- [ ] Border snapshot builder from Natural Earth + patches
- [ ] Zod schemas + validation reports
- [ ] Load real bundles in app

**Exit:** Real cities appear; borders for curated dates; build is repeatable.

### Phase 3 — Interaction Layer (Weeks 5–6)

- [ ] Picking → `RichCard` for cities
- [ ] Conflict regions and polity border clicks
- [ ] `RelationLayer`: polylines/polygons for routes/conflicts
- [ ] Card content from packed JSON with Wikidata links

**Exit:** Core loop complete: explore, time travel, click, learn.

### Phase 4 — Polish & Period Aesthetic (Weeks 7–8)

- [ ] Stylized political overlays (color palette, line weights by era band)
- [ ] Adaptive granularity rules for at least one curated conflict window
- [ ] Performance pass (layer culling, mobile tuning)
- [ ] Accessibility baseline (keyboard, contrast)
- [ ] Attribution footer (Wikidata, Cesium, data sources)

**Exit:** v1 acceptance criteria met (see REQUIREMENTS.md).

### Phase 5 — Launch Prep

- [ ] Choose donation platform and add link
- [ ] Error states (data load failure, WebGL unsupported)
- [ ] Analytics (privacy-conscious, optional)
- [ ] Decide public name / branding

---

## 8. Project Structure (Proposed)

```
historical-earth/
├── docs/
│   ├── VISION.md
│   ├── REQUIREMENTS.md
│   └── IMPLEMENTATION.md
├── static/
│   └── data/                 # Generated bundles (SvelteKit static dir)
├── scripts/
│   ├── wikidata/             # SPARQL fetchers
│   ├── geo/                  # Border merge & snapshot
│   └── build-data.ts         # Orchestrator
├── src/
│   ├── lib/
│   │   ├── components/
│   │   │   ├── GlobeViewer.svelte
│   │   │   ├── TimelineUI.svelte
│   │   │   └── RichCard.svelte
│   │   ├── layers/
│   │   │   ├── borderLayer.ts
│   │   │   ├── entityLayer.ts
│   │   │   └── relationLayer.ts
│   │   ├── stores/
│   │   │   └── timeStore.ts
│   │   ├── cesium/
│   │   │   ├── viewer.ts       # init, destroy, token
│   │   │   └── pickController.ts
│   │   ├── time/
│   │   │   ├── timeEngine.ts
│   │   │   └── granularity.ts
│   │   └── types/
│   │       └── data.ts
│   ├── routes/
│   │   ├── +layout.svelte
│   │   └── +page.svelte        # fullscreen globe shell
│   ├── app.html
│   └── app.css
├── svelte.config.js            # adapter-static
├── package.json
├── tsconfig.json
├── vite.config.ts
└── .env.example                # PUBLIC_CESIUM_ION_TOKEN=
```

---

## 9. Development Environment

### Prerequisites

- Node.js 20+
- npm or pnpm
- Cesium ion account (free tier) for default terrain/imagery

### Local Setup (once scaffold exists)

```bash
cp .env.example .env
# Add PUBLIC_CESIUM_ION_TOKEN

npm install
npm run dev
```

### Cesium + SvelteKit Notes

- Use `vite-plugin-cesium` or copy `Cesium/Workers` and assets to `static/cesium`
- Set `CESIUM_BASE_URL` for worker paths (e.g. in `app.html` or viewer init)
- **Do not** put the Cesium viewer inside Svelte-controlled DOM that re-renders frequently; mount once in `GlobeViewer.svelte` with a stable container `div`
- Subscribe layer modules to `timeStore` with `$effect` or explicit store subscriptions; avoid re-creating the viewer on date changes
- Watch bundle size; lazy-load non-critical data JSON by region if needed later

### Svelte ↔ Cesium integration pattern

```svelte
<!-- GlobeViewer.svelte (illustrative) -->
<script lang="ts">
  import { onMount, onDestroy } from 'svelte';
  import { createViewer, destroyViewer } from '$lib/cesium/viewer';
  import { activeDate } from '$lib/stores/timeStore';

  let container: HTMLDivElement;
  let viewer: import('cesium').Viewer | undefined;

  onMount(() => {
    viewer = createViewer(container);
    // layers attach here; subscribe to activeDate outside hot paths
    return () => destroyViewer(viewer);
  });

  onDestroy(() => {
    if (viewer) destroyViewer(viewer);
  });
</script>

<div class="globe-container" bind:this={container}></div>
```

---

## 10. Testing Strategy

| Type | Focus |
|------|-------|
| Unit | `TimeEngine`, `AdaptiveGranularity`, date filtering |
| Schema | Zod validation on all data build outputs |
| Integration | Picking returns correct entity for known coordinates |
| Manual QA | Timeline scrub/play, mobile touch, WebGL browsers (Chrome, Firefox, Safari) |
| Visual | Screenshot comparison for border snapshots at key dates (optional, later) |

Automated E2E (Playwright) recommended for: load globe, scrub date, click known city, card appears.

---

## 11. Risks & Mitigations

| Risk | Impact | Mitigation |
|------|--------|------------|
| Wikidata geometry gaps | Missing/wrong borders | Natural Earth baseline + manual patches; show confidence in dev |
| Sparse 2000–today border changes in North America | Weak demo of time mechanic | Curate conflict overlays, territorial status stories (Puerto Rico context, Arctic claims, Haiti, etc.) + relational layers |
| Cesium bundle size / mobile perf | Poor mobile UX | Limit entities in v1; simplify overlays; test early on mid-tier phones |
| License/attribution complexity | Legal issues | Track per-source licenses in data manifest; footer attribution |
| Ion token abuse / cost | Service disruption | Domain-restrict token; static imagery fallback |
| Over-scoping click types | Delayed launch | Ship cities + conflicts + 3 relation types; defer leaders/geography where thin |

---

## 12. Post-v1 Technical Roadmap

1. **Search** — prebuilt index (Flexsearch) over entities; fly-to on select.
2. **Accounts** — Supabase or similar for auth + saved views (optional alignment with existing tooling).
3. **i18n** — `svelte-i18n` or Paraglide; Wikidata labels in multiple languages at build time.
4. **Offline** — service worker + cached data packs per region.
5. **Expand time/region** — extend pipeline, not rewrite globe core.
6. **Live Wikidata refresh** — scheduled CI data builds, not hot queries in client.

---

## 13. Immediate Next Steps

1. Confirm stack: **SvelteKit + TypeScript + CesiumJS + Tailwind + Svelte stores/runes**.
2. Scaffold repository and deploy Phase 0 shell.
3. Define v1 **content manifest**: which cities, events, and border dates ship in first release.
4. Write first Wikidata SPARQL queries and validate coverage for North America 2000+.
5. Prototype timeline + one border snapshot swap on real GeoJSON.

Once those are done, implementation proceeds phase-by-phase against REQUIREMENTS.md acceptance criteria.
