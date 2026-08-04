# MapLab — 2D border import lab

A standalone **flat MapLibre** workspace for developing and testing the map-import / border-snapshot pipeline before integrating changes into the main globe app.

The main app (`src/lib/maplibre/map.ts`) uses globe projection, war layers, and Cesium — too heavy for fast iteration on georeferencing and boundary extraction. MapLab keeps everything on a simple Mercator map.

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

## Workflow

1. **Georeference** a historical map scan → `ref.json`
   ```bash
   npm run map:georef -- --image map.png --points points.json --out ref.json
   ```
2. **Extract boundaries** from colored regions → `borders.geojson`
   ```bash
   npm run map:extract-boundaries -- --ref ref.json --config boundaries.json --out borders.geojson
   ```
3. **Compare in MapLab** — toggle the reference image overlay against snapshot borders and import regions on a flat 2D map.
4. **Integrate** when satisfied:
   ```bash
   npm run map:integrate
   ```

## What to look for

- **Alignment** — reference image corners vs extracted regions and snapshot outlines
- **Missing countries** — gaps in snapshot fill or import regions
- **Spike edges** — bad contour tracing or simplify tolerance
- **Color region match** — import fill colors line up with the source map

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
