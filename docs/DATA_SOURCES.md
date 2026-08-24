# Data sources and coverage gaps

Historical Earth combines **curated narratives** with **automated ingestion** from open datasets. This document explains what we use today, what is missing, and the recommended source stack for historically accurate borders and war progression.

## Current coverage (v1)

| Layer | Source today | Snapshots | Notes |
|-------|----------------|-----------|-------|
| Borders | Era-stratified: Cliopatria (<1886), CShapes 2.1 (1886–2019), Natural Earth (≥2020) | 1000–2026 snapshots (1000–1599: Cliopatria + historical-basemaps + medieval placeholder polities; 1600+ overview still applies) | NA scenarios (Civil War, Mexican–American War) overlay CShapes era |
| Cities / events | Curated + Wikidata + Wikipedia lists | 68 entities | Americas focus |
| Conflicts | Curated polygons + points | 1 zone + 3 points | Thin; not tied to academic war datasets yet |
| Trade routes | Curated | 1 (NAFTA/USMCA) | Line geometry densified for globe rendering |
| Leaders / government | Curated `leaders.ts` + era rules | Per ISO/year | Flags and government types vary by regime (`flag-eras.ts`, `government-eras.ts`) |

The app timeline now runs **1000 → today**. Border snapshots match (`BORDER_SNAPSHOT_MIN_YEAR = 1000` in `scripts/geo/border-era.ts`); medieval era uses anchors 1000, 1200, 1300, 1400, 1500 (`MEDIEVAL_ANCHOR_YEARS`) and 13 hand-authored placeholder kingdoms/chiefdoms/tribal regions for pre-Columbian Americas, Aboriginal Australia, the Zimbabwe complex, and other Cliopatria gaps (`scripts/geo/medieval-placeholders.ts`).

## Border pipeline (implemented)

Build path: `scripts/geo/world-borders.ts` → `static/data/historical-earth.db`.

### Era-stratified sources

| Era | Years | Primary source | Module |
|-----|-------|----------------|--------|
| Medieval / early modern | < 1886 | **Cliopatria** (world scope) | `cliopatria-world-borders.ts` |
| Modern nation-states | 1886–2019 | **CShapes 2.1** | `cshapes-borders.ts` |
| Contemporary | ≥ 2020 | **Natural Earth** 50m admin-0 | `fetch-natural-earth.ts` |

Era routing is defined in `scripts/geo/border-era.ts` (`getBorderEra`).

### Build steps

1. **Cliopatria** — world polity index with area threshold; explicit ISO codes only when curated (`resolve-country-code.ts`).
2. **CShapes 2.1** — filter polygons active on January 1 of snapshot year; map `cntry_name`/`gwcode` to ISO.
3. **Natural Earth** — full admin-0 replacement for contemporary borders.
4. **Scenario overrides** — US Civil War, Mexican–American War (CShapes era only).
5. **Geometry cleanup** — `prepareBorderFeatures` (`src/lib/geo/borderGeometry.ts`).
6. **Era-varying flags & government** — `flag-eras.ts`, `government-eras.ts`.

Medieval anchor years (1000, 1200, 1300, 1400, 1500) are defined in `MEDIEVAL_ANCHOR_YEARS` and populated with Cliopatria, historical-basemaps (world_1000…world_1500), and medieval placeholder polities.

### Medieval placeholders (1000–1599) — enriched

Source: `scripts/geo/medieval-placeholders.ts` (17 polities, MIT; derives from open sources):

| Placeholder | Real source(s) | License | Notes |
|-------------|----------------|---------|-------|
| Mississippian Culture, Plains Village, Pacific Northwest, Thule | **Native Land Digital** territories API + Wikimedia `File:Mississippian_sites_on_Lower_Ohio_Map_HRoe_2010.jpg` + Britannica | **CC0** (Native Land) / **CC BY-SA** (Wikimedia, Wikipedia) | Rings are hand-simplified cultural extents, not redistributed raw Native Land GeoJSON (which requires API key) |
| 5 Hispaniola chiefdoms (Marién, Maguá, Maguana, Jaragua, Higüey) + Kalinago | **Wikipedia "Chiefdoms of Hispaniola"** (CC BY-SA 4.0) | **CC BY-SA 4.0** | Digitized from article geographic references (rivers/mountains → modern provinces) and capitals |
| Marajoara Culture | **Nimuendajú (2017)** via Zenodo 12772630 (Barsanetti & Ferreira 2024) | Academic not-for-profit (reference) | Polygon is hand-simplified Amazon delta; raw dataset not redistributed |
| Mapungubwe / Great Zimbabwe | **UNESCO World Heritage** centres Q1136251/Q209217 + Huffman archaeological maps | CC BY-SA (Wikidata) | Centres at (29.39,-22.21) and (30.93,-20.27) |
| 4 Aboriginal Australia macro-regions | **AIATSIS Map** concept via **Native Land Digital CC0** Australian aggregate + researchdata.edu.au/2971927 | CC0 (Native Land) | Generic aggregates, not nation-level AIATSIS data (which requires permission) |

All placeholders carry `sourceDetail` per feature for card provenance.

Attribution: record all sources in `static/data/manifest.json` (`sources[]`).

---

## Recommended source stack (borders + war progression)

Prioritized for **historical accuracy** while staying fun and shippable. Mix automated snapshots with hand-authored “scenario” layers for famous wars.

### Tier 1 — Border snapshots (high value, open license)

| Source | Coverage | Format | License | Best for |
|--------|----------|--------|---------|----------|
| **[Cliopatria](https://github.com/Seshat-Global-History-Databank/cliopatria)** (Seshat) | Global polities, deep time | GeoJSON | CC BY-SA 4.0 | Pre-1886 / medieval (primary) |
| **[CShapes 2.1](https://icr.ethz.ch/data/cshapes/beta.html)** | 1886–2019 global states + colonies | GeoJSON, Shapefile, CSV | **CC BY-NC-SA 4.0** | Research-grade country-year borders; 20th century |
| **[Natural Earth](https://www.naturalearthdata.com/)** | Modern countries | GeoJSON/Shapefile | Public domain | Accurate modern coastlines and admin-0 |
| **[aourednik/historical-basemaps](https://github.com/aourednik/historical-basemaps)** | World, ~20 CE snapshots | GeoJSON | CC BY-SA 4.0 | Legacy supplement; optional thin overlay |
| **[OpenHistoricalMap](https://www.openhistoricalmap.org/)** | Settlement + boundary relations with `start_date` / `end_date` | OSM PBF, Overpass API | ODbL (CC0 where contributed) | City-level detail, infrastructure, granular boundary changes |

**Integration status**

- **Cliopatria** — live for < 1886 (world scope).
- **CShapes 2.1** — live for 1886–2019.
- **Natural Earth** — live for ≥ 2020.
- **OHM Overpass** — planned for key dates when city-scale accuracy is needed.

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

- **Cliopatria** — CC BY-SA 4.0; link Zenodo/GitHub in manifest.
- **CShapes 2.1** — **CC BY-NC-SA 4.0** (non-commercial share-alike). Cite Schvitz et al. 2022. **Note:** NC license may restrict commercial deployment — review before production use.
- **Natural Earth** — public domain; credit in manifest.
- **historical-basemaps** — CC BY-SA 4.0; link GitHub repo in manifest.
- **OpenHistoricalMap** — ODbL; share-alike considerations if we redistribute edited tiles.
- **Wikipedia/Wikidata** — CC BY-SA 3.0 / CC0; retain Q-id links on cards.

### CShapes manual setup

If automatic download fails, set:

```bash
export CSHAPES_GEOJSON_PATH=/path/to/CShapes-2.1.geojson
```

Download from [CShapes beta page](https://icr.ethz.ch/data/cshapes/beta.html) (`CShapes-2.1.geojson`).

---

## Build flags

| Env | Effect |
|-----|--------|
| `SKIP_WIKIDATA=1` | Curated entities only; no Wikidata city coords or Wikipedia event import |
| `CSHAPES_GEOJSON_PATH` | Use local CShapes GeoJSON instead of downloading |
| `npm run data:build` | Full pipeline including Wikipedia events |
| `npm run data:build:fast` | Same with `SKIP_WIKIDATA=1` |

After changing border scripts, run `npm run data:build` (or `:fast`) and hard-refresh the browser so `historical-earth.db` reloads.
