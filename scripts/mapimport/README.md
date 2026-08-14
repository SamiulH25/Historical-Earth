# Map import pipeline

Offline pipeline that turns scanned historical map images (front lines, moving borders) into georeferenced data for the globe.

## Parallel upgrade ownership

After the contracts merge, tracks must not edit each other's files.

| Track | Owns | Frozen |
|-------|------|--------|
| Segmentation | `v2/segment.ts`, `v2/segment.test.ts` | `v2/types.ts`, `v2/extract.ts` |
| Vectorization | `v2/vectorize.ts`, `contour.ts` | `geometry-repair.ts` |
| Georef | `v2/georef.ts`, `affine.ts`, `projection.ts`, `v2/georef-bounds.ts`, fixture `points.json` | transform type `affine` |
| Assignment | `assign-countries.ts`, `polity-sides.ts` | `integrate-snapshot.ts` |
| MapLab | `maplab/**` | `scripts/mapimport/**` |

Shared frozen: `quality-report.ts`, `run-pipeline.ts` (except the `assignCountriesForFixture` signature already updated), `geometry-repair.ts`.

## Workflow

1. **Scan** — obtain a PNG/JPG of a historical map with visible front lines or borders.
2. **Control points** — author `points.json` with at least three pixel ↔ lon/lat pairs (corners or known cities).
3. **Georeference** — fit an affine transform and write `ref.json`.
4. **Extract** — color-match front-line pixels, trace polylines, output `fronts.geojson`.
5. **Extract boundaries** — color-match filled regions, trace polygon outlines, output `borders.geojson`.
6. **Emit** — produce a v2 war-theater keyframe fragment (and optional border snapshot).
7. **Rebuild data** — merge the keyframe into a `WarSpec` under `scripts/war/v2/specs/` and run `npm run data:wars:build`.

## Control points format

```json
{
  "points": [
    { "pixel": [120, 80], "lonlat": [-2.5, 51.5] },
    { "pixel": [400, 60], "lonlat": [8.0, 54.0] },
    { "pixel": [100, 350], "lonlat": [-3.0, 48.0] }
  ]
}
```

## Commands

Preferred v2 pipeline:

```bash
npm run map:import -- --fixture ww2-europe-1942-colored
```

```bash
npm run map:georef -- --image scan.png --points points.json --out ref.json
npm run map:extract -- --ref ref.json --config extract.json --out fronts.geojson
npm run map:extract-boundaries -- --ref ref.json --config boundaries.json --out borders.geojson
npm run map:emit -- --fronts fronts.geojson --date 1942-01-01 --sides axis,allies --out keyframe.json
```

### One-command integration (preferred)

For the WW2 Europe 1942 colored fixture, integrate borders into the app data in one step (~1–2 min):

```bash
npm run map:integrate -- --fixture ww2-europe-1942-colored --date 1942-06-01
npm run map:integrate -- --fixture ww2-europe-1942-colored --date 1942-06-01 --war war-ww2
```

This runs extract-boundaries (if needed), builds the scenario-first border snapshot, validates geometry, writes `static/data/borders/{date}.json`, patches `manifest.json`, and optionally rebuilds war theaters.

| Flag | Description |
|------|-------------|
| `--fixture` | Fixture directory name under `scripts/mapimport/fixtures/` |
| `--date` | ISO snapshot date (e.g. `1942-06-01`) |
| `--war` | Optional war id to rebuild via `data:wars:build` |
| `--force` | Re-run extract-boundaries even if `borders.geojson` exists |

The multi-step workflow below remains available as a fallback for other fixtures or manual inspection.

### Extract config (`extract.json`)

```json
{
  "targetColor": "#cc0000",
  "tolerance": 40,
  "minComponentPixels": 8,
  "simplifyToleranceDeg": 0.01,
  "crop": { "x": 0, "y": 0, "width": 800, "height": 600 }
}
```

Use `colorRange` instead of `targetColor` for RGB min/max boxes.

### Boundary extract config (`boundaries.json`)

Extracts filled country/territory regions as `Polygon`/`MultiPolygon` features (not front-line polylines).

```json
{
  "regions": [
    { "id": "ussr", "label": "Soviet Union", "targetColor": "#e84838", "tolerance": 35, "side": "ussr" },
    { "id": "axis-occupied", "targetColor": "#6283c8", "tolerance": 35, "side": "axis" }
  ],
  "minRegionPixels": 2000,
  "simplifyToleranceDeg": 0.04,
  "mergeAdjacent": true,
  "skipBackground": true,
  "crop": { "x": 0, "y": 0, "width": 3000, "height": 3400 }
}
```

Each region entry supports `targetColor` or `colorRange`, optional `label`, `side`, and `polityIds`. Adjacent components of the same color are merged into one feature when `mergeAdjacent` is true.

### Emit options

| Flag | Description |
|------|-------------|
| `--fronts` | Front-line GeoJSON from extract |
| `--date` | Keyframe ISO date |
| `--sides` | Default belligerent pair, e.g. `axis,allies` |
| `--meta` | Optional per-front metadata JSON |
| `--label` | Keyframe label |
| `--border-date` | Border patch snapshot date |
| `--border-mode` | `align` or `supersede` |
| `--border-out` | Write border snapshot JSON |
| `--borders` | Border polygons GeoJSON (required with `--border-out`) |
| `--border-source` | Provenance string for border snapshot |

## Output shapes

- **`ref.json`** — image path, dimensions, affine forward/inverse matrices, residual stats (km).
- **`fronts.geojson`** — `FeatureCollection` of `LineString` front lines in lon/lat.
- **`borders.geojson`** — `FeatureCollection` of `Polygon`/`MultiPolygon` territory regions in lon/lat.
- **Keyframe fragment** — `{ date, frontOverrides: [{ id, sides, line }], borderPatch? }` for `scripts/war/v2/build-theater.ts`.
- **Border snapshot** — `{ date, geojson, source }` validated against `borderSnapshotSchema`.

## Real map fixtures

Pre-generated outputs from real Wikimedia Commons WW2 maps live under [`fixtures/`](fixtures/). See [`fixtures/ATTRIBUTION.md`](fixtures/ATTRIBUTION.md) for image credits.

**Preferred fixture:** `fixtures/ww2-europe-1942-colored/` — full European political map (1942) with distinct country colors (red USSR, blue axis-occupied, green UK, grey neutral), making color-based front extraction reliable.

| Directory | Map | Outputs |
|-----------|-----|---------|
| `fixtures/ww2-europe-1942-colored/` | Europe political 1942 (colored) | `ref.json`, `fronts-ussr.geojson`, `fronts-axis.geojson`, `fronts-uk.geojson`, `borders.geojson`, keyframes |
| `fixtures/ww2-eastern-1942/` | Eastern Front May–Nov 1942 | `ref.json`, `fronts-black.geojson`, `fronts-green.geojson`, keyframes |
| `fixtures/ww2-western-1944/` | Western Front 1944–1945 | `ref.json`, `fronts-red.geojson`, `fronts-yellow.geojson`, keyframes |

To regenerate a fixture manually (from the fixture directory):

```bash
npm run map:georef -- --image map.png --points points.json --out ref.json
npm run map:extract -- --ref ref.json --config extract-black-front.json --out fronts-black.geojson
npm run map:extract-boundaries -- --ref ref.json --config boundaries.json --out borders.geojson
npm run map:emit -- --fronts fronts-black.geojson --date 1942-05-07 --sides axis,allies --label "Eastern Front May 1942" --out keyframe-black.json
```

Adjust `--config`, `--date`, `--label`, and output filenames per layer. `ww2-fixtures.test.ts` validates the committed outputs without re-running the pipeline.

## Tests

```bash
timeout 110 npx vitest run scripts/mapimport
```

Synthetic test images are generated in tests. Real map PNGs and their derived GeoJSON/keyframes are committed under `fixtures/`.
