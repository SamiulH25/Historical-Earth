# Mapimport v3 — border extraction from situation-map images

## Problem (measured, not vibes)

Baseline `ww2-europe-1942-colored` quality.json: georef residual 18.8 km, 12 countries
from map scan / 7 scenario fallback, maxEdgeKm 147 (spike artifacts).

Root causes in v2:

1. **Segmentation is per-pixel nearest-palette with fixed thresholds.** Shades not in the
   palette (anti-aliasing, print drift, second-source maps) fall to `0` or bleed to the
   wrong label. Palette must be hand-tuned per fixture.
2. **Morph close + majority cleanup erases thin internal borders.** The source images draw
   country/admin boundaries as 1–3 px white lines *inside* uniform fills (Spain/Portugal in
   gray; RK Ostland/RK Ukraine in the same blue). v2 closes over them → one blob per color
   → country borders inside a fill come from scenario geometry, not the image.
3. **Independent mask tracing per label** (Moore boundary + per-mask erosion) produces
   rings that don't tile: gaps/overlaps between adjacent polities; spikes need repair
   heuristics downstream.
4. **Affine-only georef** cannot absorb scan shear/curvature of reprojected basemaps.

## Design

Keep the frozen contracts: CLI (`map:import`), output filenames (`ref.json`,
`borders-v2.geojson`, `borders-pixel.geojson`, `borders-by-country.geojson`, `quality.json`),
feature property contract (`id, regionId, label, side, countryCode, source, fillColor`),
MapLab untouched. Rewrite the guts.

### Stage B — segmentation: seeded region growing (replaces nearest-palette)

- Precompute Lab for the crop once.
- **Seeds**: pixels matching a palette entry within a tight band (ΔE76 ≤ seedDist, ~10)
  get that palette label immediately. Palette stays the semantic anchor (countryCode!).
- **Grow**: multi-source best-first flood (bucket queue on ΔE). A pixel adopts its
  neighbor's label when:
  - ΔE(pixel, region running mean) ≤ growDist (~26) — global shade gate;
  - ΔE(pixel, neighbor pixel) ≤ flowDist (~14) — gradient gate; white/black/text strokes
    are steep gradients → never crossed, so internal borders survive as separators.
  - Region mean updates incrementally (running average) to track gradient fills.
- **Unlabeled leftovers** = margins, text, border strokes, hatched fronts → label 0.
- Keep existing morph open/close + 3×3 majority as optional post-pass (off by default —
  they're what erased borders; only used when a fixture proves noisy).
- Quality: report unlabeled % + discovered large unmapped fills (histogram peaks far from
  every palette entry) as warnings so curators extend palettes without guesswork.

### Stage C — vectorization: crack-following on the shared lattice

- For each label: outer rings and holes traced along **pixel cracks** (integer lattice
  between pixels). Every crack edge is emitted at most once per side → adjacent regions
  share identical vertex sequences by construction. No erosion/dilation fudge.
- Components < minRegionPixels dropped; holes ≥ minHolePixels kept when keepHoles.
- Spike strip + Douglas-Peucker in pixel space (tolerance ~1.5 px), then **snap simplified
  vertices back to lattice vertices within tolerance** so shared borders stay shared.
- Georef each vertex through the fitted transform; RFC 7946 winding enforced.
- Existing repairPolygon (frozen API) still runs downstream for validity/max-edge.

### Stage D — georef: homography option

- Fit full projective homography (normalized DLT, SVD-free Gaussian solve on 8 params,
  RANSAC-lite outlier rejection) when ≥6 GCPs and `transform: "projective"` (default).
- ref.json stays back-compatible: keep `transform.forward` = best-fit affine (MapLab
  overlay keeps working) and add additive field `projective` (3×3, row-major) which the
  pipeline itself uses. MapLab ignores unknown fields.

### Stage E — assignment: component-first matching

For each extracted component (post-vectorize):
1. Direct palette `countryCode` → that polity (as today).
2. Else compute overlap against same-side scenario polities:
   - dominant match (best overlap ≥ 60% of component area) → assign whole component to
     that polity (image border wins);
   - else (component genuinely spans several polities) → v2 behavior: clip to all
     compatible polities.
Countries with no surviving map fragments keep scenario fallback (unchanged tail).

## Testing

- Unit: Lab conversion sanity; flood-fill splits two same-color countries separated by a
  white line (synthetic); crack tracer tiles two adjacent rectangles with zero gap/overlap;
  hole keeping; spike strip; homography recovers known projective warp within tolerance;
  component-first assignment rules (dominant vs split).
- Fixture runs: all four colored/political fixtures re-run; success = strictly better
  quality.json vs baseline (georef ↓, scenario-fallback count ↓, maxEdgeKm ↓, no
  fragmentation regression), plus ww2-boundaries.test.ts green.
- Integration: rebuild 1942-06-01 snapshot via integrate-snapshot; validateSnapshotFeatures
  passes; app schema parses it.
- Visual QA: MapLab geographic view (it reads the same output files).

## Results (measured 2026-08-21)

| Metric | v2 baseline | v3 |
|---|---|---|
| Runtime, colored fixture CLI | >600 s (timeout) | ~165 s |
| Segmentation stage, 3000×3400 crop | n/a (nearest-palette) | 4.4 s |
| Countries from map scan (integrated 1942-06-01) | 12 | 14 (HU, TR newly pulled) |
| Scenario fallback countries | 7 | 5 |
| Georef residual, political fixture | tolerated up to 200 km | 0.35 km (homography) |
| Internal borders inside uniform fills | erased by morph close + majority filter | preserved as unlabeled separators |
| Adjacent-region geometry | independent eroded traces per mask | shared crack lattice (exact tiling) |

Tests: full mapimport suite green except 2 pre-existing failures in untracked
`puller.test.ts` (user WIP; fails identically without this change — files absent at HEAD).
Integration validated by `data:validate` and `borderSnapshotSchema`; `npm run check`
clean across 949 files. Visual QA via MapLab geographic view: reference overlay aligned,
ES/PT border present in the rendered snapshot.
