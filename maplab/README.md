# MapLab — 2D border import lab

A standalone **flat MapLibre** workspace for developing and testing the map-import / border-snapshot pipeline before integrating changes into the main globe app.

The main app (`src/lib/maplibre/map.ts`) uses MapLibre globe projection, war layers, border scrub, and rich picking — too heavy for fast iteration on georeferencing and boundary extraction. MapLab keeps everything on a simple flat Mercator map (plus a canvas pixel view).

## Quick start

From the repo root:

```bash
npm run maplab:dev
```

Or from this directory:

```bash
cd maplab
npm install
npm run dev
```

Dev server: **http://localhost:5174**

## Workflow (v2 pipeline — preferred)

1. **Prepare fixture** — `scripts/mapimport/fixtures/{name}/` with `map.png`, `points.json`, `palette.json`, `pipeline.json`
2. **Run extraction**:
   ```bash
   npm run map:import -- --fixture ww2-europe-1942-colored
   ```
   Writes `borders-v2.geojson` (color regions), `borders-by-country.geojson`, `quality.json`
3. **Compare in MapLab** — image view for extraction QA; geographic view for georef alignment
4. **Integrate** when satisfied:
   ```bash
   npm run map:integrate -- --fixtures ww2-europe-1942-colored,ww2-eastern-1942,ww2-europe-1942-political --date 1942-06-01
   ```
   Or rebuild all 1942 fixtures: `npm run map:import-1942`

### Pipeline stages

| Stage | Output | What to check |
|-------|--------|---------------|
| Georef | `ref.json` | Residual km in MapLab status (target <15 km) |
| Segment | labels in memory | Color bleed, noise — image view overlay |
| Vectorize | `borders-v2.geojson` | Fragment count in `quality.json` (fewer is better) |
| Assign | `borders-by-country.geojson` | Scenario fallbacks listed in `quality.json` warnings |
| Integrate | `static/data/borders/{date}.json` | Globe border layer |

## Legacy workflow (v1)

## What to look for

- **Alignment** — reference image corners vs extracted regions and snapshot outlines
- **Missing countries** — gaps in snapshot fill or import regions
- **Spike edges** — bad contour tracing or simplify tolerance
- **Color region match** — import fill colors line up with the source map
- **Click sample** — in image view, click a country fill; the panel shows `#rrggbb` and the nearest `palette.json` id. Paste the JSON snippet into `palette.json` if you need a new region.
- **Scenario fallback** — codes listed from `quality.json` are countries not taken from the scan.

## Layer stack (bottom → top)

| # | Layer | Source |
|---|-------|--------|
| 1 | Dark Carto basemap raster | CARTO dark tiles |
| 2 | Border snapshot fill | `static/data/borders/{date}.json` |
| 3 | Border snapshot outlines | same GeoJSON |
| 4 | Mapimport regions (dashed) | `fixtures/{fixture}/borders.geojson` |
| 5 | Reference historical map | `fixtures/{fixture}/map.png` + `ref.json` affine |
| 6 | Country labels | snapshot `name` + `labelCentroidLon/Lat` |

## Data serving

MapLab does **not** copy data. Vite middleware maps:

- `/data/borders/*.json` → `../static/data/borders/`
- `/fixtures/{name}/*` → `../scripts/mapimport/fixtures/{name}/`

## Build

```bash
npm run maplab:build
```
