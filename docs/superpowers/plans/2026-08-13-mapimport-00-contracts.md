# Mapimport contracts Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Land the frozen stage contracts so five other tracks can run in parallel without fighting over types or `extract.ts`.

**Architecture:** Add optional `pipeline.json` fields that default to current behavior, move georef out of `extract.ts` into `v2/georef.ts`, and pass the new fields through as unused options on segment / vectorize / assign. No extraction quality change in this plan.

**Tech Stack:** TypeScript, Zod, Vitest, tsx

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

**This plan must merge before the five parallel track plans.**

## File structure

- Modify: `scripts/mapimport/v2/types.ts` — new optional pipeline + palette fields
- Create: `scripts/mapimport/v2/georef.ts` — move `resolveGeoref` here
- Modify: `scripts/mapimport/v2/extract.ts` — import georef; pass new opts
- Modify: `scripts/mapimport/v2/segment.ts` — accept unused color/morph opts
- Modify: `scripts/mapimport/v2/vectorize.ts` — accept unused spike/hole opts
- Modify: `scripts/mapimport/assign-countries.ts` — accept unused `preferMapGeometry`
- Create: `scripts/mapimport/v2/types.test.ts` — schema default tests
- Modify: `scripts/mapimport/README.md` — ownership table
- Modify: fixture `pipeline.json` files — opt-in flags only (tracks must not edit these files)

---

### Task 1: Schema fields default to current behavior

**Files:**
- Modify: `scripts/mapimport/v2/types.ts`
- Create: `scripts/mapimport/v2/types.test.ts`

**Interfaces:**
- Consumes: existing `pipelineConfigSchema`, `paletteRegionSchema`
- Produces: `PipelineConfig` with `colorSpace`, `morphOpenRadius`, `morphCloseRadius`, `gcpOutlierKm`, `spikeWidthPx`, `keepHoles`, `preferMapGeometry`; `PaletteRegion.maxLabDist`

- [ ] **Step 1: Write the failing test**

Create `scripts/mapimport/v2/types.test.ts`:

```ts
import { describe, it, expect } from 'vitest';
import { paletteFileSchema, pipelineConfigSchema } from './types.js';

describe('pipelineConfigSchema defaults', () => {
	it('keeps current behavior when new fields are omitted', () => {
		const parsed = pipelineConfigSchema.parse({
			crop: { x: 0, y: 0, width: 10, height: 10 }
		});
		expect(parsed.colorSpace).toBe('rgb');
		expect(parsed.morphOpenRadius).toBe(0);
		expect(parsed.morphCloseRadius).toBe(0);
		expect(parsed.gcpOutlierKm).toBeUndefined();
		expect(parsed.spikeWidthPx).toBe(0);
		expect(parsed.keepHoles).toBe(false);
		expect(parsed.preferMapGeometry).toBe(false);
		expect(parsed.segmentCleanup).toBe(true);
		expect(parsed.simplifyPixelRadius).toBe(1.5);
	});
});

describe('paletteRegionSchema', () => {
	it('allows optional maxLabDist', () => {
		const parsed = paletteFileSchema.parse({
			regions: [{ id: 'ussr', rgb: [232, 72, 56], maxLabDist: 18 }]
		});
		expect(parsed.regions[0]!.maxLabDist).toBe(18);
	});
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `timeout 110 npx vitest run scripts/mapimport/v2/types.test.ts`

Expected: FAIL — `parsed.colorSpace` is undefined / schema does not know `colorSpace`

- [ ] **Step 3: Write minimal implementation**

In `scripts/mapimport/v2/types.ts`, add `maxLabDist` to `paletteRegionSchema`:

```ts
	/** Max CIE Lab Delta E when pipeline colorSpace is "lab" (default 18). */
	maxLabDist: z.number().positive().optional()
```

Add these keys to `pipelineConfigSchema` (keep every existing key):

```ts
	colorSpace: z.enum(['rgb', 'lab']).default('rgb'),
	morphOpenRadius: z.number().int().min(0).max(5).default(0),
	morphCloseRadius: z.number().int().min(0).max(5).default(0),
	gcpOutlierKm: z.number().positive().optional(),
	spikeWidthPx: z.number().nonnegative().default(0),
	keepHoles: z.boolean().default(false),
	preferMapGeometry: z.boolean().default(false)
```

- [ ] **Step 4: Run test to verify it passes**

Run: `timeout 110 npx vitest run scripts/mapimport/v2/types.test.ts`

Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add scripts/mapimport/v2/types.ts scripts/mapimport/v2/types.test.ts
git commit -m "$(cat <<'EOF'
feat(mapimport): add optional pipeline fields with current-behavior defaults

EOF
)"
```

---

### Task 2: Move resolveGeoref into v2/georef.ts

**Files:**
- Create: `scripts/mapimport/v2/georef.ts`
- Create: `scripts/mapimport/v2/georef.test.ts`
- Modify: `scripts/mapimport/v2/extract.ts`

**Interfaces:**
- Consumes: `PipelineConfig`, `fitAffineTransform`, `buildSeparableTransform`, `detectContentBounds`
- Produces: `resolveGeoref(fixtureDir, imagePath, image, pipeline): GeorefRef` and existing `georefFixture` still in `extract.ts`

- [ ] **Step 1: Write the failing test**

Create `scripts/mapimport/v2/georef.test.ts`:

```ts
import { describe, it, expect } from 'vitest';
import { resolveGeoref } from './georef.js';

describe('resolveGeoref export', () => {
	it('is a function', () => {
		expect(typeof resolveGeoref).toBe('function');
	});
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `timeout 110 npx vitest run scripts/mapimport/v2/georef.test.ts`

Expected: FAIL with cannot find module `./georef.js`

- [ ] **Step 3: Write minimal implementation**

Create `scripts/mapimport/v2/georef.ts` by moving the existing `resolveGeoref` function out of `extract.ts` unchanged (same imports, same body). Export it.

In `extract.ts`, delete the local `resolveGeoref` and add:

```ts
import { resolveGeoref } from './georef.js';
```

`georefFixture` stays in `extract.ts` and still calls `resolveGeoref`.

Do not implement outlier rejection yet. If `pipeline.gcpOutlierKm` is set, ignore it.

- [ ] **Step 4: Run tests to verify they pass**

Run: `timeout 110 npx vitest run scripts/mapimport/v2/georef.test.ts scripts/mapimport/v2/pipeline.test.ts`

Expected: PASS (pipeline georef test still under 80 km)

- [ ] **Step 5: Commit**

```bash
git add scripts/mapimport/v2/georef.ts scripts/mapimport/v2/georef.test.ts scripts/mapimport/v2/extract.ts
git commit -m "$(cat <<'EOF'
refactor(mapimport): move georef resolution into v2/georef.ts

EOF
)"
```

---

### Task 3: Pass new options through stage functions

**Files:**
- Modify: `scripts/mapimport/v2/segment.ts` (opts type only)
- Modify: `scripts/mapimport/v2/vectorize.ts` (opts type only)
- Modify: `scripts/mapimport/assign-countries.ts` (opts field only)
- Modify: `scripts/mapimport/v2/extract.ts` (wire calls)
- Modify: `scripts/mapimport/v2/extract.ts` `assignCountriesForFixture`

**Interfaces:**
- Consumes: `PipelineConfig` new fields
- Produces: stage functions that accept the fields and ignore them

- [ ] **Step 1: Write the failing test**

Add to `scripts/mapimport/v2/types.test.ts` (or a new `extract-opts` assertion in `scripts/mapimport/v2/pipeline.test.ts`):

```ts
import { loadPipelineConfig } from './extract.js';
import { join } from 'node:path';

it('europe fixture config parses new optional fields', () => {
	const pipeline = loadPipelineConfig(
		join(import.meta.dirname, '../fixtures/ww2-europe-1942-colored')
	);
	expect(pipeline.colorSpace).toBe('rgb');
	expect(pipeline.preferMapGeometry).toBe(false);
});
```

This should already pass after Task 1. The real compile check is the next step: extract.ts must pass the fields.

- [ ] **Step 2: Confirm current extract does not pass new fields**

Read `scripts/mapimport/v2/extract.ts` `extractBordersFromFixture` and `assignCountriesForFixture`. They must not yet pass `colorSpace` / `spikeWidthPx` / `preferMapGeometry`.

- [ ] **Step 3: Extend signatures and wire extract.ts**

`segmentByPalette` opts:

```ts
opts: {
	cleanup?: boolean;
	colorSpace?: 'rgb' | 'lab';
	morphOpenRadius?: number;
	morphCloseRadius?: number;
} = {}
```

Do not read the new fields in the body.

`vectorizeInternal` / `vectorizeLabels` opts add:

```ts
	spikeWidthPx?: number;
	keepHoles?: boolean;
```

Do not read them in the body.

`AssignCountriesOptions` add:

```ts
	preferMapGeometry?: boolean;
```

Do not read it in the body.

In `extractBordersFromFixture`:

```ts
	const segmented = segmentByPalette(image, pipeline.crop, palette, {
		cleanup: pipeline.segmentCleanup,
		colorSpace: pipeline.colorSpace,
		morphOpenRadius: pipeline.morphOpenRadius,
		morphCloseRadius: pipeline.morphCloseRadius
	});
	const opts = {
		minRegionPixels: pipeline.minRegionPixels,
		simplifyToleranceDeg: pipeline.simplifyToleranceDeg,
		mergeAdjacent: pipeline.mergeAdjacent,
		simplifyPixelRadius: pipeline.simplifyPixelRadius,
		spikeWidthPx: pipeline.spikeWidthPx,
		keepHoles: pipeline.keepHoles
	};
```

In `assignCountriesForFixture`:

```ts
	const features = assignMapBordersToCountries(extracted.features, scenarioPolities, {
		mapSource: `mapimport:${fixture}`,
		date,
		preferMapGeometry: pipeline.preferMapGeometry
	});
```

`assignCountriesForFixture` currently does not receive `pipeline`. Change the signature to:

```ts
export function assignCountriesForFixture(
	fixtureDir: string,
	date: string,
	extracted: FeatureCollection,
	pipeline: PipelineConfig
): FeatureCollection
```

Update `run-pipeline.ts` call from:

```ts
const byCountry = assignCountriesForFixture(fixture, date, geo);
```

to:

```ts
const byCountry = assignCountriesForFixture(fixture, date, geo, pipeline);
```

`run-pipeline.ts` already has `pipeline` in `main()`. This is the only allowed `run-pipeline.ts` edit in the whole upgrade.

- [ ] **Step 4: Run tests**

Run: `timeout 110 npx vitest run scripts/mapimport/v2/pipeline.test.ts scripts/mapimport/assign-countries.test.ts scripts/mapimport/v2/segment.test.ts scripts/mapimport/v2/vectorize.test.ts`

Expected: PASS (behavior unchanged)

- [ ] **Step 5: Commit**

```bash
git add scripts/mapimport/v2/segment.ts scripts/mapimport/v2/vectorize.ts scripts/mapimport/assign-countries.ts scripts/mapimport/v2/extract.ts scripts/mapimport/v2/run-pipeline.ts scripts/mapimport/v2/types.test.ts
git commit -m "$(cat <<'EOF'
feat(mapimport): thread unused pipeline options through extract stages

EOF
)"
```

---

### Task 4: Document ownership freeze

**Files:**
- Modify: `scripts/mapimport/README.md`

**Interfaces:**
- Consumes: spec ownership table
- Produces: README section other tracks must follow

- [ ] **Step 1: Add the ownership section**

At the top of `scripts/mapimport/README.md` after the first paragraph, add:

```markdown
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
```

- [ ] **Step 2: Confirm README still describes the existing CLI**

The commands `npm run map:import -- --fixture ww2-europe-1942-colored` must remain documented.

- [ ] **Step 3: No code change**

- [ ] **Step 4: Re-run schema + pipeline tests**

Run: `timeout 110 npx vitest run scripts/mapimport/v2/types.test.ts scripts/mapimport/v2/pipeline.test.ts`

Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add scripts/mapimport/README.md
git commit -m "$(cat <<'EOF'
docs(mapimport): freeze stage file ownership for parallel tracks

EOF
)"
```

---

### Task 5: Opt fixtures into the new flags

**Files:**
- Modify: `scripts/mapimport/fixtures/ww2-europe-1942-colored/pipeline.json`
- Modify: `scripts/mapimport/fixtures/ww2-europe-1942-political/pipeline.json`
- Modify: `scripts/mapimport/v2/types.test.ts`

**Why this is in contracts:** Four tracks would otherwise edit the same `pipeline.json` and conflict. Flags are ignored until each track implements them.

**Interfaces:**
- Consumes: new schema fields from Task 1
- Produces: colored fixture requests Lab, morph, outlier km, spikes, holes, preferMapGeometry; political fixture requests spikes and holes

- [ ] **Step 1: Write the failing test**

Add to `scripts/mapimport/v2/types.test.ts`:

```ts
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

it('colored fixture opts into every new pipeline flag', () => {
	const raw = JSON.parse(
		readFileSync(
			join(import.meta.dirname, '../fixtures/ww2-europe-1942-colored/pipeline.json'),
			'utf8'
		)
	);
	const parsed = pipelineConfigSchema.parse(raw);
	expect(parsed.colorSpace).toBe('lab');
	expect(parsed.morphOpenRadius).toBe(1);
	expect(parsed.morphCloseRadius).toBe(1);
	expect(parsed.gcpOutlierKm).toBe(25);
	expect(parsed.spikeWidthPx).toBe(3);
	expect(parsed.keepHoles).toBe(true);
	expect(parsed.preferMapGeometry).toBe(true);
});

it('political fixture opts into spike stripping and holes', () => {
	const raw = JSON.parse(
		readFileSync(
			join(import.meta.dirname, '../fixtures/ww2-europe-1942-political/pipeline.json'),
			'utf8'
		)
	);
	const parsed = pipelineConfigSchema.parse(raw);
	expect(parsed.spikeWidthPx).toBe(3);
	expect(parsed.keepHoles).toBe(true);
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `timeout 110 npx vitest run scripts/mapimport/v2/types.test.ts`

Expected: FAIL — new keys missing from fixture JSON

- [ ] **Step 3: Add keys to fixture files**

In `scripts/mapimport/fixtures/ww2-europe-1942-colored/pipeline.json` add (keep existing keys):

```json
	"colorSpace": "lab",
	"morphOpenRadius": 1,
	"morphCloseRadius": 1,
	"gcpOutlierKm": 25,
	"spikeWidthPx": 3,
	"keepHoles": true,
	"preferMapGeometry": true
```

In `scripts/mapimport/fixtures/ww2-europe-1942-political/pipeline.json` add:

```json
	"spikeWidthPx": 3,
	"keepHoles": true
```

Do not change `points.json`, palettes, or crop.

- [ ] **Step 4: Run tests**

Run: `timeout 110 npx vitest run scripts/mapimport/v2/types.test.ts scripts/mapimport/v2/pipeline.test.ts`

Expected: PASS. Flags are unused so extraction quality does not change yet.

- [ ] **Step 5: Commit**

```bash
git add scripts/mapimport/fixtures/ww2-europe-1942-colored/pipeline.json scripts/mapimport/fixtures/ww2-europe-1942-political/pipeline.json scripts/mapimport/v2/types.test.ts
git commit -m "$(cat <<'EOF'
feat(mapimport): opt 1942 fixtures into new pipeline flags

EOF
)"
```

---

## Done when

- New pipeline fields default to current behavior
- `resolveGeoref` lives in `v2/georef.ts`
- Stage functions accept the new opts
- Existing mapimport tests pass
- Five track plans can start in parallel
