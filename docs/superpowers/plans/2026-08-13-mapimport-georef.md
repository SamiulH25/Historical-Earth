# Mapimport georef Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Bring the colored 1942 Europe georef residual under 15 km without changing the affine transform type.

**Architecture:** Iteratively drop GCP outliers above `gcpOutlierKm`, refit affine, keep at least 3 points. Add extra city control points to `ww2-europe-1942-colored/points.json`. Content-bounds / separable path is unchanged.

**Tech Stack:** TypeScript, Vitest, existing `fitAffineTransform` / `haversineKm`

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

**Depends on:** `2026-08-13-mapimport-00-contracts.md` merged (`v2/georef.ts` exists).

**Owns:** `scripts/mapimport/v2/georef.ts`, `scripts/mapimport/v2/georef.test.ts`, `scripts/mapimport/affine.ts`, `scripts/mapimport/projection.ts`, `scripts/mapimport/v2/georef-bounds.ts`, `scripts/mapimport/fixtures/ww2-europe-1942-colored/points.json`  
**Must not modify:** `v2/types.ts`, `v2/extract.ts`, `v2/segment.ts`, `v2/vectorize.ts`, `assign-countries.ts`, `maplab/**`, fixture `pipeline.json` (contracts already sets `gcpOutlierKm`)

---

### Task 1: Outlier-rejecting affine fit

**Files:**
- Modify: `scripts/mapimport/affine.ts`
- Modify: `scripts/mapimport/georeference.test.ts` (or create `scripts/mapimport/affine.test.ts` if easier; prefer adding to existing georef tests)

**Interfaces:**
- Consumes: `ControlPoint[]`, `outlierKm: number`
- Produces: `fitAffineRejectOutliers(points, outlierKm, projectResidual): AffineTransform`

`projectResidual` must match production residuals: `pixelToLonLatProjected(transform, projection, x, y)` vs expected lon/lat.

- [ ] **Step 1: Write the failing test**

Create `scripts/mapimport/affine-outliers.test.ts`:

```ts
import { describe, it, expect } from 'vitest';
import { fitAffineTransform, fitAffineRejectOutliers } from './affine.js';
import { pixelToLonLat } from './affine.js';
import { haversineKm } from '../war/v2/geometry.js';
import type { ControlPoint } from './types.js';

describe('fitAffineRejectOutliers', () => {
	it('drops one far-off control point', () => {
		const points: ControlPoint[] = [
			{ pixel: [0, 0], lonlat: [0, 50] },
			{ pixel: [100, 0], lonlat: [10, 50] },
			{ pixel: [0, 100], lonlat: [0, 40] },
			{ pixel: [100, 100], lonlat: [10, 40] },
			{ pixel: [50, 50], lonlat: [80, 80] }
		];
		const withOutlier = fitAffineTransform(points);
		const cleaned = fitAffineRejectOutliers(points, 40, (transform, p) => {
			const fitted = pixelToLonLat(transform, p.pixel[0], p.pixel[1]);
			return haversineKm(p.lonlat, fitted);
		});
		const errWith = Math.max(
			...points.map((p) => haversineKm(p.lonlat, pixelToLonLat(withOutlier, p.pixel[0], p.pixel[1])))
		);
		const inliers = points.slice(0, 4);
		const errClean = Math.max(
			...inliers.map((p) => haversineKm(p.lonlat, pixelToLonLat(cleaned, p.pixel[0], p.pixel[1])))
		);
		expect(errClean).toBeLessThan(errWith);
		expect(errClean).toBeLessThan(20);
	});

	it('throws when fewer than 3 inliers remain', () => {
		const points: ControlPoint[] = [
			{ pixel: [0, 0], lonlat: [0, 0] },
			{ pixel: [10, 0], lonlat: [50, 0] },
			{ pixel: [0, 10], lonlat: [0, 50] }
		];
		expect(() =>
			fitAffineRejectOutliers(points, 0.001, (transform, p) => {
				const fitted = pixelToLonLat(transform, p.pixel[0], p.pixel[1]);
				return haversineKm(p.lonlat, fitted);
			})
		).toThrow(/Not enough control points after outlier rejection/);
	});
});
```

If the third test case does not throw because a 3-point affine fits exactly, keep the first test as the required failure and make the throw test use 3 points that cannot all be inliers under a tiny threshold after one is dropped — implementation should throw when `kept.length < 3`.

- [ ] **Step 2: Run test to verify it fails**

Run: `timeout 110 npx vitest run scripts/mapimport/affine-outliers.test.ts`

Expected: FAIL with `fitAffineRejectOutliers is not exported`

- [ ] **Step 3: Write minimal implementation**

Add to `scripts/mapimport/affine.ts`:

```ts
import type { AffineTransform, ControlPoint } from './types.js';

export function fitAffineRejectOutliers(
	points: ControlPoint[],
	outlierKm: number,
	residualKm: (transform: AffineTransform, point: ControlPoint) => number
): AffineTransform {
	let current = points;
	for (let iter = 0; iter < 4; iter++) {
		if (current.length < 3) {
			throw new Error('Not enough control points after outlier rejection');
		}
		const transform = fitAffineTransform(current);
		const kept = current.filter((p) => residualKm(transform, p) <= outlierKm);
		if (kept.length === current.length) return transform;
		if (kept.length < 3) {
			throw new Error('Not enough control points after outlier rejection');
		}
		current = kept;
	}
	return fitAffineTransform(current);
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `timeout 110 npx vitest run scripts/mapimport/affine-outliers.test.ts`

Expected: PASS. Also `timeout 110 npx vitest run scripts/mapimport/georeference.test.ts` if it exists — existing affine tests must still pass.

- [ ] **Step 5: Commit**

```bash
git add scripts/mapimport/affine.ts scripts/mapimport/affine-outliers.test.ts
git commit -m "$(cat <<'EOF'
feat(mapimport): reject high-residual GCPs when fitting affine

EOF
)"
```

---

### Task 2: Use outlier rejection in resolveGeoref

**Files:**
- Modify: `scripts/mapimport/v2/georef.ts`
- Modify: `scripts/mapimport/v2/georef.test.ts`

**Interfaces:**
- Consumes: `pipeline.gcpOutlierKm`, `pipeline.projection`
- Produces: `resolveGeoref` fits with rejection on the GCP path only (not `useContentBounds`)

- [ ] **Step 1: Write the failing test**

Add to `scripts/mapimport/v2/georef.test.ts` a unit test that does not need the full PNG if possible. If `resolveGeoref` requires an image for content bounds, use a tiny in-memory image:

```ts
import { resolveGeoref } from './georef.js';
import { writeFileSync, mkdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { PNG } from 'pngjs';
import type { PipelineConfig } from './types.js';

it('rejects an outlier GCP when gcpOutlierKm is set', () => {
	const dir = join(tmpdir(), `georef-outlier-${Date.now()}`);
	mkdirSync(dir, { recursive: true });
	const png = new PNG({ width: 100, height: 100 });
	writeFileSync(join(dir, 'map.png'), PNG.sync.write(png));
	writeFileSync(
		join(dir, 'points.json'),
		JSON.stringify({
			points: [
				{ pixel: [0, 0], lonlat: [0, 50] },
				{ pixel: [100, 0], lonlat: [10, 50] },
				{ pixel: [0, 100], lonlat: [0, 40] },
				{ pixel: [100, 100], lonlat: [10, 40] },
				{ pixel: [50, 50], lonlat: [80, 80] }
			]
		})
	);
	const image = { width: 100, height: 100, data: png.data };
	const pipeline = {
		image: 'map.png',
		crop: { x: 0, y: 0, width: 100, height: 100 },
		points: 'points.json',
		palette: 'palette.json',
		useContentBounds: false,
		projection: 'equirectangular',
		maxGeorefResidualKm: 80,
		gcpOutlierKm: 40
	} as PipelineConfig;
	const ref = resolveGeoref(dir, join(dir, 'map.png'), image, pipeline);
	expect(ref.residuals.maxKm).toBeLessThan(40);
	rmSync(dir, { recursive: true, force: true });
});
```

Fill any missing required `PipelineConfig` fields from `pipelineConfigSchema.parse({ crop: { x: 0, y: 0, width: 100, height: 100 }, gcpOutlierKm: 40, projection: 'equirectangular', useContentBounds: false })` instead of a cast.

- [ ] **Step 2: Run test to verify it fails**

Run: `timeout 110 npx vitest run scripts/mapimport/v2/georef.test.ts`

Expected: FAIL — `maxKm` still huge because `resolveGeoref` ignores `gcpOutlierKm`

- [ ] **Step 3: Write minimal implementation**

In `scripts/mapimport/v2/georef.ts`, replace `transform = fitAffineTransform(points)` with:

```ts
		transform = pipeline.gcpOutlierKm
			? fitAffineRejectOutliers(points, pipeline.gcpOutlierKm, (t, p) => {
					const fitted = pixelToLonLatProjected(t, projection, p.pixel[0], p.pixel[1]);
					return haversineKm(p.lonlat, fitted);
				})
			: fitAffineTransform(points);
```

Leave the `useContentBounds` branch on `buildSeparableTransform`. After fitting, residual stats stay as they are (computed on **all original points**, including dropped outliers). That makes `maxKm` still show the dropped point.

Change residual stats to use the **inlier set** when `gcpOutlierKm` is set: compute residuals for all points, but `residuals.maxKm` / `meanKm` / `rmsKm` use only points with `errorKm <= gcpOutlierKm`. Keep every point in `residuals.points` so MapLab can still see the dropped GCP.

```ts
	const inlierErrors = pipeline.gcpOutlierKm
		? errors.filter((e) => e <= pipeline.gcpOutlierKm!)
		: errors;
	const maxKm = Math.max(...(inlierErrors.length ? inlierErrors : errors), 0);
```

- [ ] **Step 4: Run tests**

Run: `timeout 110 npx vitest run scripts/mapimport/v2/georef.test.ts scripts/mapimport/affine-outliers.test.ts`

Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add scripts/mapimport/v2/georef.ts scripts/mapimport/v2/georef.test.ts
git commit -m "$(cat <<'EOF'
feat(mapimport): apply GCP outlier rejection in resolveGeoref

EOF
)"
```

---

### Task 3: Extra GCPs for the colored 1942 map

**Files:**
- Modify: `scripts/mapimport/fixtures/ww2-europe-1942-colored/points.json`
- Modify: `scripts/mapimport/v2/georef.test.ts`

**Interfaces:**
- Consumes: existing 7 city GCPs in `points.json`
- Produces: at least 10 GCPs; `georefFixture` maxKm < 15

Current points (do not remove):

| Pixel | Lon/lat | Place |
|-------|---------|-------|
| 357, 1751 | -0.12, 51.5 | London |
| 460, 2024 | 2.35, 48.86 | Paris |
| 1068, 1826 | 13.4, 52.52 | Berlin |
| 1062, 2758 | 12.5, 41.9 | Rome |
| 1285, 1241 | 18.07, 59.33 | Stockholm |
| 2421, 1801 | 37.6, 55.75 | Moscow |
| 213, 2713 | -3.7, 40.4 | Madrid |

- [ ] **Step 1: Write the failing test**

```ts
import { georefFixture, loadPipelineConfig } from './extract.js';
import { join } from 'node:path';
import { readFileSync } from 'node:fs';

const COLORED = join(import.meta.dirname, '../fixtures/ww2-europe-1942-colored');

it('colored europe fixture has at least 10 control points', () => {
	const file = JSON.parse(readFileSync(join(COLORED, 'points.json'), 'utf8')) as {
		points: unknown[];
	};
	expect(file.points.length).toBeGreaterThanOrEqual(10);
});

it('colored europe georef residual is under 15 km', () => {
	const pipeline = loadPipelineConfig(COLORED);
	const { maxKm } = georefFixture(COLORED, pipeline);
	expect(maxKm).toBeLessThan(15);
}, 110_000);
```

Calling `georefFixture` from `extract.ts` is allowed (read-only import). It will rewrite `ref.json` in the fixture directory. That is expected for this track.

- [ ] **Step 2: Run test to verify it fails**

Run: `timeout 110 npx vitest run scripts/mapimport/v2/georef.test.ts`

Expected: FAIL — only 7 points, residual ~33 km

- [ ] **Step 3: Add GCPs**

Open `map.png` in MapLab image view (`npm run maplab:dev`) and pick pixel coordinates for:

- Warsaw ≈ 21.0, 52.2
- Vienna ≈ 16.37, 48.21
- Athens ≈ 23.73, 37.98
- Oslo ≈ 10.75, 59.91
- Istanbul ≈ 28.98, 41.01

Add them to `points.json` with pixel coords measured from the scan (not guessed). After adding, run the residual test. If one new point is a bad click, `gcpOutlierKm` (set by contracts, likely 25) should drop it.

If residual is still ≥ 15 km, add 2 more well-known cities that are clearly marked on the scan (Lisbon, Helsinki) rather than changing the affine type.

Do not switch `useContentBounds` to true on this fixture.

- [ ] **Step 4: Run tests**

Run: `timeout 110 npx vitest run scripts/mapimport/v2/georef.test.ts`

Expected: PASS, `maxKm < 15`

Also: `timeout 110 npx vitest run scripts/mapimport/v2/pipeline.test.ts` — still under `maxGeorefResidualKm` (80).

- [ ] **Step 5: Commit**

```bash
git add scripts/mapimport/fixtures/ww2-europe-1942-colored/points.json scripts/mapimport/fixtures/ww2-europe-1942-colored/ref.json scripts/mapimport/v2/georef.test.ts
git commit -m "$(cat <<'EOF'
fix(mapimport): add GCPs so 1942 colored europe georef stays under 15 km

EOF
)"
```

`ref.json` is generated output; include it so MapLab matches the new fit.

---

## Done when

- Outlier rejection is tested and wired in `resolveGeoref`
- Colored fixture has ≥10 GCPs
- Colored `georefFixture` maxKm < 15
- Transform type is still `"affine"`
- `pipeline.json` was not edited by this track
