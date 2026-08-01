# Data sources and coverage gaps

Historical Earth combines **curated narratives** with **automated ingestion** from open datasets. This document explains what we use today, what is missing, and the recommended source stack for historically accurate borders and war progression.

## Current coverage (v1)

| Layer | Source today | Snapshots | Notes |
|-------|----------------|-----------|-------|
| Borders | [aourednik/historical-basemaps](https://github.com/aourednik/historical-basemaps) + Natural Earth 50m admin-0 | 34 years (1600–2024) | Basemap polities pre-1900; NE coastlines for modern states; Civil War + Mexican–American War scenarios |
| Cities / events | Curated + Wikidata + Wikipedia lists | 68 entities | Americas focus |
| Conflicts | Curated polygons + points | 1 zone + 3 points | Thin; not tied to academic war datasets yet |
| Trade routes | Curated | 1 (NAFTA/USMCA) | Line geometry densified for globe rendering |
| Leaders / government | Curated `leaders.ts` + era rules | Per ISO/year | Flags and government types vary by regime (`flag-eras.ts`, `government-eras.ts`) |

The timeline runs **1600 → today** across the Americas with era-based scrub granularity.

## Border pipeline (implemented)

Build path: `scripts/geo/world-borders.ts` → `static/data/historical-earth.db`.

1. **Historical basemaps** — world cultural/political layers at ~20 CE snapshot years.
2. **Natural Earth admin-0** — modern country polygons; **full replacement only from 2020+**; earlier years prefer basemap geometry with NE filling gaps.
3. **Scenario overrides** — US Civil War (admin-1 state union), Mexican–American War (1845–1848).
4. **Geometry cleanup** — empty polygon rings removed, duplicate polities deduped (NE preferred), Russia slivers excluded in Americas-only builds (`src/lib/geo/borderGeometry.ts`).
5. **Era-varying flags & government** — `src/lib/polity/flag-eras.ts` and `government-eras.ts` resolve regime-specific flags and polity types by year at build and runtime.

Attribution: record all sources in `static/data/manifest.json` (`sources[]`).

---

## Recommended source stack (borders + war progression)

Prioritized for **historical accuracy** while staying fun and shippable. Mix automated snapshots with hand-authored “scenario” layers for famous wars.

### Tier 1 — Border snapshots (high value, open license)

| Source | Coverage | Format | License | Best for |
|--------|----------|--------|---------|----------|
| **[aourednik/historical-basemaps](https://github.com/aourednik/historical-basemaps)** | World, ~20 CE snapshots (1600–2010) | GeoJSON | CC BY-SA 4.0 | Colonial empires, pre-modern polities, Americas overview |
| **[Natural Earth](https://www.naturalearthdata.com/)** | Modern countries | GeoJSON/Shapefile | Public domain | Accurate modern coastlines and admin-0 |
| **[CShapes 2.0](https://icr.ethz.ch/data/cshapes/)** | 1886–2019 global states + colonies | GeoJSON, Shapefile, CSV | Academic / open | Research-grade country-year borders; good for 20th century |
| **[OpenHistoricalMap](https://www.openhistoricalmap.org/)** | Settlement + boundary relations with `start_date` / `end_date` | OSM PBF, Overpass API | ODbL (CC0 where contributed) | City-level detail, infrastructure, granular boundary changes |
| **[Cliopatria](https://github.com/Seshat-Global-History-Databank/cliopatria)** (Seshat) | Global polities, deep time | GeoJSON | CC BY-SA | Deep antiquity; needs heavy Americas clipping (partially integrated) |

**Integration plan**

- Keep historical-basemaps + NE as the fast path (already live).
- Add **CShapes** for 1886+ as a validation layer and to fill gaps between basemap snapshot years.
- Add **OHM Overpass** builder for key dates (1776, 1861, 1914, 1945) when we need city-scale accuracy.

### Tier 2 — Dynamic war progression (front lines & control)

No single global “front line” dataset exists. Use a **hybrid model**:

| Source | Coverage | What you get | Integration idea |
|--------|----------|--------------|------------------|
| **Curated scenario GeoJSON** (in-repo) | US Civil War, Mexican–American War | Union/CSA split, cession lines | Expand: WWI Western Front slices, WWII ETO phases |
| **[WarAtlas](https://github.com/jtroll/waratlas)** | 1,340 conflicts, 372 empires, time-sliced polygons | Conflict metadata + empire borders | Import conflict catalog; reuse empire polygons where CC BY-SA compatible |
| **[UCDP Georeferenced Event Dataset](https://ucdp.uu.se/downloads/)** | 1975–present armed conflict events | Point/area events with dates | Heatmaps, “active conflict” indicators |
| **[Geoconflicts API](https://geospatial-ai.de/)** | UCDP-based daily aggregates | GeoJSON hex bins / clusters | Live-ish conflict density (research use) |
| **WWI trench maps** — [NLS](https://maps.nls.uk/ww1/trenches/), [tMapper API](https://api.tmapper.com/) | Western Front 1915–1918 | Georeferenced trenches, battles | Deep-dive mode when user zooms to France/Belgium |
| **ACLED** (licensed) | Contemporary conflicts | Daily events with actors | Future: requires API key / academic license |

**Fun + accurate pattern**

1. **Snapshot borders** — country/empire polygons at anchor years (what we do now).
2. **War scenarios** — replace relevant polygons for discrete periods (Civil War model).
3. **Front-line overlays** — separate line/polygon layer for campaigns (WWI trenches, WWII bulge, Ukraine 2022+ if desired).
4. **Event pulses** — UCDP/curated battles as timed points, not continuous front lines (cheaper, still educational).

### Tier 3 — Narrative & identity (already started)

| Source | Role |
|--------|------|
| Wikipedia article lists → Wikidata | Events, incidents, stable Q-ids |
| Wikidata SPARQL (bounded) | City coordinates |
| Curated `leaders.ts` | Heads of state / government type |
| Manual curation | Rich cards, related entities, corrections |

---

## Licensing & attribution checklist

- **historical-basemaps** — CC BY-SA 4.0; link GitHub repo in manifest.
- **Natural Earth** — public domain; credit in manifest.
- **CShapes** — cite Weidmann et al. 2020 / CShapes 2.0 paper if used.
- **OpenHistoricalMap** — ODbL; share-alike considerations if we redistribute edited tiles.
- **Wikipedia/Wikidata** — CC BY-SA 3.0 / CC0; retain Q-id links on cards.

---

## Build flags

| Env | Effect |
|-----|--------|
| `SKIP_WIKIDATA=1` | Curated entities only; no Wikidata city coords or Wikipedia event import |
| `npm run data:build` | Full pipeline including Wikipedia events |
| `npm run data:build:fast` | Same with `SKIP_WIKIDATA=1` |

After changing border scripts, run `npm run data:build` (or `:fast`) and hard-refresh the browser so `historical-earth.db` reloads.
