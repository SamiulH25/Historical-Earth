# Mapimport extraction upgrade — design

**Date:** 2026-08-13  
**Status:** Approved approach (contract-first, five parallel tracks)  
**Companion plans:** `docs/superpowers/plans/2026-08-13-mapimport-*.md`

## Problem

The v2 mapimport pipeline turns scanned historical map PNGs into border GeoJSON. It already runs, but the 1942 fixtures show the extraction is not good enough to trust as the source of borders:

| Fixture | Georef residual | Max edge | Countries from image | Countries from scenario fallback |
|---------|-----------------|----------|----------------------|----------------------------------|
| ww2-europe-1942-colored | 33.6 km | 149 km | 11 | 8 (SOP, HU, PT, CH, SE, GB, IE, TR) |
| ww2-europe-1942-political | 0.35 km | 510 km | 13 | 6 |
| ww2-eastern-1942 | 4.7 km | 510 km | 1 (RU) | 18 |

MapLab README target for georef is **under 15 km**. Spike edges should not survive into the snapshot. The image should define occupied land, not only paint colors onto scenario GIS polygons.

Current stages:

1. Georef — affine or separable bounds → `ref.json`
2. Segment — nearest RGB to `palette.json` → label raster
3. Vectorize — Moore contours → lon/lat polygons
4. Assign — clip extracted polygons to WW2 scenario polities
5. Quality — warnings in `quality.json`; MapLab overlays the result

## Goal

Upgrade every stage so 1942 Europe fixtures produce clean, georeferenced, country-named polygons that follow the scan. Work must split so agents can implement tracks in parallel after one contract merge.

## Approach

Keep TypeScript. Do not add Python/OpenCV. Do not change the affine transform type. Freeze file names, CLI, and stage return types. Add optional `pipeline.json` fields that default to **today’s behavior**. Each track then turns on its improvements in fixture configs and in its own files.

## Architecture

```
palette.json + map.png
        │
        ▼
   segmentByPalette  →  SegmentResult { labels, width, height, regionByLabel }
        │
        ▼
   vectorizeLabels   →  FeatureCollection (source: mapimport-v2)
        │
        ▼
   assignMapBordersToCountries  →  FeatureCollection (countryCode, source)
        │
        ▼
   quality.json + borders-by-country.geojson
```

Georef is independent of color labels. It only produces `ref.json` (`AffineTransform` + residuals). Vectorize reads `ref.transform`. Assignment never looks at pixels.

## Global constraints

- Stay in TypeScript. No Python, OpenCV, or new runtime dependencies.
- AffineTransform remains the only georef transform type (`type: "affine"`).
- Output filenames stay: `ref.json`, `borders-v2.geojson`, `borders-pixel.geojson`, `borders-by-country.geojson`, `borders.geojson`, `quality.json`.
- CLI stays `npm run map:import -- --fixture <name>`.
- Do not modify files owned by another track (see ownership table).
- Do not modify `src/lib/maplibre/**`, Svelte routes, or `timeStore.ts`.
- Tests must finish in 110 seconds: `timeout 110 npx vitest run <file>`.
- New `pipeline.json` fields are optional and default to current behavior.
- Feature properties must keep: `id`, `regionId`, `label`, `side`, `countryCode`, `source`, `fillColor`.
- `SegmentResult` shape stays: `labels`, `width`, `height`, `regionByLabel`.
- `extractBordersFromFixture` still returns `{ geo, pixel }`.
- `geometry-repair.ts` public API is frozen (`repairPolygon`, `sanitizeGeometry`, `maxGeometryEdgeKm`).

## Frozen contracts

### `SegmentResult`

```ts
interface SegmentResult {
  labels: Uint16Array; // 0 = unlabeled, 1..n = palette index + 1
  width: number;
  height: number;
  regionByLabel: Map<number, PaletteRegion>;
}
```

### Extracted feature properties

`source` is `"mapimport-v2"` (geo) or `"mapimport-v2-pixel"` (pixel). Optional `countryCode` and `side` come from the palette region.

### Assigned feature properties

`countryCode` is required. `source` is `mapimport:<fixture>` when the image was used, otherwise the scenario source string (usually `"scenario"`).

### New `pipeline.json` fields (defaults = current behavior)

| Field | Type | Default | Owner after contract |
|-------|------|---------|----------------------|
| `colorSpace` | `"rgb"` \| `"lab"` | `"rgb"` | segmentation |
| `morphOpenRadius` | int 0–5 | `0` | segmentation |
| `morphCloseRadius` | int 0–5 | `0` | segmentation |
| `gcpOutlierKm` | positive number | omitted (no rejection) | georef |
| `spikeWidthPx` | number ≥ 0 | `0` (off) | vectorization |
| `keepHoles` | boolean | `false` | vectorization |
| `preferMapGeometry` | boolean | `false` | assignment |

### New palette field

`maxLabDist?: number` on each region. Used only when `colorSpace` is `"lab"`. Default 18.

## File ownership (after contract merge)

| Track | Owns | Must not modify |
|-------|------|-----------------|
| Contracts (lands first) | `v2/types.ts`, `v2/extract.ts`, `v2/georef.ts` (new), this spec | nothing else except unused opts on stage functions |
| Segmentation | `v2/segment.ts`, `v2/segment.test.ts` | vectorize, contour, assign, affine, maplab |
| Vectorization | `v2/vectorize.ts`, `contour.ts`, their tests | segment, assign, affine, maplab, types.ts |
| Georef | `v2/georef.ts`, `affine.ts`, `projection.ts`, `v2/georef-bounds.ts`, fixture `points.json` / `geographicBounds` | segment, vectorize, assign, maplab |
| Assignment | `assign-countries.ts`, `polity-sides.ts`, their tests | segment, vectorize, affine, maplab |
| MapLab | `maplab/**` | `scripts/mapimport/**` |

Shared frozen: `quality-report.ts`, `run-pipeline.ts`, `geometry-repair.ts`, `integrate-snapshot.ts`, fixture `pipeline.json` after the contracts merge (contracts writes the opt-in flags once so tracks do not conflict).

## Track designs

### Segmentation

Nearest-RGB mis-labels similar blues and ignores perceptual distance. After contract, `segmentByPalette` reads `colorSpace`. When `"lab"`, convert sRGB to CIE Lab (D65) and pick the nearest region by Delta E. Keep RGB path unchanged. Optional morphological open (remove speckles) then close (fill pinholes) on each label before the existing 3×3 majority filter. White / `palette.ignore` still unlabeled.

Success: synthetic bleed test (two close RGB colors that are far in Lab) labels correctly; existing ignore-white test still passes; colored fixture still produces ≥4 regions.

### Vectorization

Moore outer-ring tracing plus degree-space simplify creates 150–510 km spikes. Strip spikes in **pixel space** before georef: drop a vertex when its distance to the prev–next chord is `< spikeWidthPx` and both adjacent edges are long. When `keepHoles` is true, trace unlabeled components fully enclosed by a label as inner rings. Do not change `geometry-repair.ts`. `repairPolygon` remains the last geo cleanup.

Success: synthetic chevron spike is removed; a donut label emits a Polygon with one hole; europe extracted `maxEdgeKm` on v2 geo features drops below 80 km on a unit test that vectorizes a spiked mask.

### Georef

Colored 1942 fixture residual is 33.6 km (seven GCPs, affine in lon/lat). Add iterative outlier rejection: fit affine, drop points with residual `> gcpOutlierKm`, refit, keep at least 3 points. Improve `points.json` for `ww2-europe-1942-colored` with extra city GCPs so inliers cover the panel. Content-bounds path stays separable affine. Transform type stays `"affine"`.

Success: `georefFixture` on `ww2-europe-1942-colored` reports `maxKm < 15`. Political and eastern fixtures stay under their current `maxGeorefResidualKm`.

### Assignment

Today every region is clipped to scenario polity polygons, so the scan cannot grow or shrink a country. When `preferMapGeometry` is true:

1. Palette regions with `countryCode` use the **extracted polygon** as that country’s geometry (sanitize only; do not intersect with the scenario shape).
2. Theater colors (no `countryCode`) still intersect compatible polities, as today.
3. Scenario geometry is used only when the country has no accepted map fragment.

Also fix `classifyWw2PolitySide`: `GB` is Allied in 1942, not neutral (it is currently in `NEUTRAL_CODES`, which blocks UK green from painting Britain when the region is `side: "allies"` without going through the direct-code path).

Success: unit test where extracted DE is larger than scenario DE keeps the extracted shape; GB is classified `allies`; colored fixture assignment uses mapimport source for GB when the UK green region is present.

### MapLab

Image view already overlays `borders-pixel.geojson`. Add click-to-sample: clicking the canvas reads the PNG pixel RGB, shows hex, and names the nearest `palette.json` region (client-side, no file writes). Show `quality.json` scenario-fallback codes as a list. Do not change pipeline scripts.

Success: `nearestPaletteRegion` unit test; panel shows sampled hex after click (manual in `npm run maplab:dev`).

## Error handling

- Georef with fewer than 3 inliers after outlier rejection throws: `Not enough control points after outlier rejection`.
- Degenerate affine still throws the existing collinear-points error.
- Unlabeled pixels stay 0; they are not forced into a region.
- Assignment with empty extracted input still returns every scenario polity (fallback).

## Testing

Each track owns tests next to its files. Use `timeout 110 npx vitest run <path>`. Do not add tests that re-run the full CLI unless already present. Synthetic PNGs via `pngjs` for segment/vectorize. Real fixture PNG only in georef residual test and existing pipeline tests.

## Out of this wave

- Thin-plate spline / polynomial georef (would change `AffineTransform`)
- Python/OpenCV
- Rewriting the v1 line-front extractor (`scripts/mapimport/extract.ts`)
- Auto-writing `palette.json` from MapLab (clipboard snippet only)
- Changing `static/data/borders` integrate behavior (`integrate-snapshot.ts` frozen)

## Parallel order

1. Merge **contracts** plan (`2026-08-13-mapimport-00-contracts.md`).
2. Run the five track plans in parallel. They do not touch each other’s files.
3. After all five merge, one person re-runs `timeout 110 npx vitest run scripts/mapimport` and `npm run map:import -- --fixture ww2-europe-1942-colored` to refresh `quality.json`.
