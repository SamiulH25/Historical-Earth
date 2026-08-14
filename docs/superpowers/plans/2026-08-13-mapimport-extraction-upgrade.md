# Mapimport extraction upgrade — plan index

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans. Land contracts first, then run the five track plans in parallel. Steps use checkbox (`- [ ]`) syntax in each track plan.

**Goal:** Upgrade pulling borders from scanned map images, split so agents can work at the same time.

**Architecture:** Freeze stage contracts, then upgrade segmentation, vectorization, georef, assignment, and MapLab without sharing files.

**Tech Stack:** TypeScript, Zod, Vitest, pngjs, Turf, MapLibre (MapLab only)

## Global Constraints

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

**Spec:** `docs/superpowers/specs/2026-08-13-mapimport-extraction-upgrade-design.md`

## Order

1. **Sequential:** `2026-08-13-mapimport-00-contracts.md`
2. **Parallel (after contracts merge):**
   - `2026-08-13-mapimport-segmentation.md`
   - `2026-08-13-mapimport-vectorization.md`
   - `2026-08-13-mapimport-georef.md`
   - `2026-08-13-mapimport-assignment.md`
   - `2026-08-13-mapimport-maplab.md`
3. **After all five merge:** one person re-runs `timeout 110 npx vitest run scripts/mapimport` and `npm run map:import -- --fixture ww2-europe-1942-colored` to refresh `quality.json`. Do not do that refresh inside a track (it would rewrite shared fixture outputs).

## File ownership after contracts

| Track | Owns | Must not touch |
|-------|------|----------------|
| Segmentation | `v2/segment.ts` | types, extract, vectorize, assign, maplab, pipeline.json |
| Vectorization | `v2/vectorize.ts`, `contour.ts` | types, extract, segment, geometry-repair, pipeline.json |
| Georef | `v2/georef.ts`, `affine.ts`, `projection.ts`, `georef-bounds.ts`, colored `points.json` | types, extract, segment, assign, pipeline.json |
| Assignment | `assign-countries.ts`, `polity-sides.ts` | types, extract, segment, vectorize, pipeline.json |
| MapLab | `maplab/**` | `scripts/mapimport/**` |

## Success after the full wave

| Check | Target |
|-------|--------|
| Colored georef residual | `< 15 km` |
| Extracted spike edges (vectorize tests) | pixel spikes stripped |
| GB side | `allies` in 1942 |
| Direct-code countries | extracted shape kept when `preferMapGeometry` |
| MapLab | click sample + scenario fallback list |

Do not implement work in this index file. Open the named plan and execute it.
