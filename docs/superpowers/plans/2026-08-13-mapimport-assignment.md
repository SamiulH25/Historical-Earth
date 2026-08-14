# Mapimport assignment Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Let the scanned map define country shapes when a palette region has a `countryCode`, instead of always clipping to scenario GIS.

**Architecture:** When `preferMapGeometry` is true, direct-code regions use sanitized extracted polygons as-is. Theater colors (no `countryCode`) still intersect compatible polities. Scenario geometry is the fallback only. Fix GB so it classifies as Allied in 1942.

**Tech Stack:** TypeScript, Turf, Vitest, GeoJSON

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

**Depends on:** `2026-08-13-mapimport-00-contracts.md` merged (`preferMapGeometry` on `AssignCountriesOptions`).

**Owns:** `scripts/mapimport/assign-countries.ts`, `scripts/mapimport/assign-countries.test.ts`, `scripts/mapimport/polity-sides.ts`, `scripts/mapimport/polity-sides.test.ts`  
**Must not modify:** `v2/types.ts`, `v2/extract.ts`, `v2/segment.ts`, `v2/vectorize.ts`, `affine.ts`, `maplab/**`, fixture `pipeline.json`

---

### Task 1: Classify GB as Allied

**Files:**
- Modify: `scripts/mapimport/polity-sides.ts`
- Modify: `scripts/mapimport/polity-sides.test.ts`

**Interfaces:**
- Consumes: `classifyWw2PolitySide(code, date)`
- Produces: `GB` → `'allies'` (remove from `NEUTRAL_CODES`)

- [ ] **Step 1: Write the failing test**

If `scripts/mapimport/polity-sides.test.ts` exists, add; otherwise create it:

```ts
import { describe, it, expect } from 'vitest';
import { classifyWw2PolitySide, sidesCompatible } from './polity-sides.js';

describe('classifyWw2PolitySide', () => {
	it('treats GB as allies in 1942', () => {
		expect(classifyWw2PolitySide('GB', '1942-06-01')).toBe('allies');
	});

	it('still treats Spain as neutral in 1942', () => {
		expect(classifyWw2PolitySide('ES', '1942-06-01')).toBe('neutral');
	});

	it('allows allied map regions to assign to GB', () => {
		expect(sidesCompatible('allies', classifyWw2PolitySide('GB', '1942-06-01'))).toBe(true);
	});
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `timeout 110 npx vitest run scripts/mapimport/polity-sides.test.ts`

Expected: FAIL — `GB` is `'neutral'`

- [ ] **Step 3: Write minimal implementation**

In `scripts/mapimport/polity-sides.ts` change:

```ts
const NEUTRAL_CODES = new Set(['ES', 'PT', 'CH', 'SE', 'IE', 'IS']);
```

(`GB` removed.)

Add after the AXIS check (or with RU):

```ts
	if (upper === 'GB') return 'allies';
```

Keep `IE` neutral.

- [ ] **Step 4: Run test to verify it passes**

Run: `timeout 110 npx vitest run scripts/mapimport/polity-sides.test.ts scripts/mapimport/assign-countries.test.ts`

Expected: PASS. Existing “does not assign axis regions to allied countries” still uses DE vs RU, not GB.

- [ ] **Step 5: Commit**

```bash
git add scripts/mapimport/polity-sides.ts scripts/mapimport/polity-sides.test.ts
git commit -m "$(cat <<'EOF'
fix(mapimport): classify wartime GB as allies, not neutral

EOF
)"
```

---

### Task 2: preferMapGeometry uses extracted direct-code polygons

**Files:**
- Modify: `scripts/mapimport/assign-countries.ts`
- Modify: `scripts/mapimport/assign-countries.test.ts`

**Interfaces:**
- Consumes: `AssignCountriesOptions.preferMapGeometry` (default false)
- Produces: direct `countryCode` regions keep extracted geometry when the flag is true

- [ ] **Step 1: Write the failing test**

Add to `scripts/mapimport/assign-countries.test.ts`:

```ts
	it('keeps extracted direct-code geometry when preferMapGeometry is true', () => {
		const extracted = [
			feature(box(0, 50, 2, 52), { regionId: 'germany-reich', countryCode: 'DE', side: 'axis' })
		];
		const scenario = [
			feature(box(0.4, 50.4, 0.6, 50.6), { countryCode: 'DE', name: 'Germany' })
		];
		const clipped = assignMapBordersToCountries(extracted, scenario, {
			minFragmentKm2: 1,
			minCoverageRatio: 0.01,
			preferMapGeometry: false,
			date: '1942-06-01'
		});
		const preferred = assignMapBordersToCountries(extracted, scenario, {
			minFragmentKm2: 1,
			minCoverageRatio: 0.01,
			preferMapGeometry: true,
			date: '1942-06-01'
		});
		const clipGeom = clipped.find((f) => f.properties?.countryCode === 'DE')!.geometry as Polygon;
		const prefGeom = preferred.find((f) => f.properties?.countryCode === 'DE')!.geometry as Polygon;
		expect(preferred.find((f) => f.properties?.countryCode === 'DE')?.properties?.source).toContain(
			'mapimport'
		);
		const clipLon = Math.max(...clipGeom.coordinates[0]!.map((c) => c[0]!));
		const prefLon = Math.max(...prefGeom.coordinates[0]!.map((c) => c[0]!));
		expect(prefLon).toBeGreaterThan(clipLon);
		expect(prefLon).toBeGreaterThan(1.5);
	});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `timeout 110 npx vitest run scripts/mapimport/assign-countries.test.ts`

Expected: FAIL — both paths clip to the tiny scenario box, so `prefLon` is not greater

- [ ] **Step 3: Write minimal implementation**

In `assignMapBordersToCountries`, in the direct-code loop, when `opts.preferMapGeometry` is true, skip `safeIntersect` with the polity:

```ts
		if (directCode && polityByCode.has(directCode)) {
			for (const poly of toPolygons(ext.geometry)) {
				const candidate = opts.preferMapGeometry ? poly : safeIntersect(poly, polityByCode.get(directCode)!.geometry as Polygon | MultiPolygon);
				if (!candidate) continue;
				const repaired = repairFragment(candidate);
				if (!repaired) continue;
				const list = fragmentsByCode.get(directCode) ?? [];
				list.push(repaired);
				fragmentsByCode.set(directCode, list);
			}
			directCodes.add(directCode);
			continue;
		}
```

When `preferMapGeometry` is true, `repairFragment` may reject large real countries because `MAX_MAP_EDGE_KM = 150`. Direct-code preferred geometry must not use that 150 km drop.

Add a helper used only for preferred direct geometry:

```ts
function repairPreferred(geometry: Polygon | MultiPolygon): Polygon | MultiPolygon | null {
	const repaired = repairPolygon(geometry, {
		maxEdgeThresholdKm: 500,
		simplifyToleranceDeg: 0.015
	});
	return repaired;
}
```

Use `repairPreferred` instead of `repairFragment` when `opts.preferMapGeometry` is true for direct codes.

In the final merge loop, when `directCodes.has(code) && opts.preferMapGeometry` and fragments exist, skip the `maxGeometryEdgeKm(candidate) <= MAX_MAP_EDGE_KM` rejection (that is what forces scenario fallback today). Still run `sanitizeGeometry(candidate, 500)` so one-pixel spikes can drop, but do not replace with scenario geometry.

```ts
		if (fragments.length > 0) {
			const merged = mergeGeometries(fragments);
			if (merged) {
				const edgeLimit = opts.preferMapGeometry && directCodes.has(code) ? 500 : MAX_MAP_EDGE_KM;
				const candidate = sanitizeGeometry(merged, edgeLimit);
				const mapArea = geometryAreaKm2(candidate);
				const passesCoverage =
					directCodes.has(code) ||
					mapArea >= referenceArea * minCoverage ||
					mapArea >= MIN_MAP_AREA_KM2;
				const passesEdge = maxGeometryEdgeKm(candidate) <= edgeLimit;
				if (passesCoverage && passesEdge) {
					geometry = candidate;
					usedMap = true;
				}
			}
		}
```

When `preferMapGeometry` is false, behavior stays exactly as today (`repairFragment` + 150 km).

- [ ] **Step 4: Run test to verify it passes**

Run: `timeout 110 npx vitest run scripts/mapimport/assign-countries.test.ts`

Expected: PASS including the two existing overlap/side tests

- [ ] **Step 5: Commit**

```bash
git add scripts/mapimport/assign-countries.ts scripts/mapimport/assign-countries.test.ts
git commit -m "$(cat <<'EOF'
feat(mapimport): use extracted polygons for direct country codes

EOF
)"
```

---

### Task 3: Theater colors still clip; missing countries still fall back

**Files:**
- Modify: `scripts/mapimport/assign-countries.test.ts`
- Modify: `scripts/mapimport/assign-countries.ts` only if Task 2 accidentally changed theater behavior

**Interfaces:**
- Consumes: existing side-compatible intersect path
- Produces: unchanged theater clipping when `preferMapGeometry` is true

- [ ] **Step 1: Write the failing test**

```ts
	it('still clips theater colors to compatible polities when preferMapGeometry is true', () => {
		const extracted = [
			feature(box(0, 50, 1, 51), { regionId: 'axis-occupied', side: 'axis' })
		];
		const scenario = [
			feature(box(0, 49.5, 0.55, 50.6), { countryCode: 'DE', name: 'Germany' }),
			feature(box(0.5, 49.5, 1.2, 50.6), { countryCode: 'RU', name: 'USSR' })
		];
		const result = assignMapBordersToCountries(extracted, scenario, {
			minFragmentKm2: 1,
			minCoverageRatio: 0.01,
			preferMapGeometry: true,
			date: '1942-06-01'
		});
		const de = result.find((f) => f.properties?.countryCode === 'DE');
		const ru = result.find((f) => f.properties?.countryCode === 'RU');
		expect(de?.properties?.source).toContain('mapimport');
		expect(ru?.properties?.source).not.toContain('mapimport');
	});

	it('falls back to scenario when a country has no map fragment', () => {
		const extracted = [
			feature(box(0, 50, 0.5, 50.5), { regionId: 'germany-reich', countryCode: 'DE', side: 'axis' })
		];
		const scenario = [
			feature(box(0, 49.5, 0.55, 50.6), { countryCode: 'DE', name: 'Germany' }),
			feature(box(5, 49.5, 6, 50.6), { countryCode: 'TR', name: 'Turkey' })
		];
		const result = assignMapBordersToCountries(extracted, scenario, {
			minFragmentKm2: 1,
			minCoverageRatio: 0.01,
			preferMapGeometry: true,
			mapSource: 'mapimport:test',
			date: '1942-06-01'
		});
		const tr = result.find((f) => f.properties?.countryCode === 'TR');
		expect(tr?.properties?.source).not.toContain('mapimport');
	});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `timeout 110 npx vitest run scripts/mapimport/assign-countries.test.ts`

Expected: FAIL only if Task 2 broke theater clipping. If it already passes, keep the tests and skip Step 3.

- [ ] **Step 3: Restore theater path**

The `countryCode`-less loop must still `safeIntersect` with each compatible polity. Do not apply `preferMapGeometry` to that loop.

- [ ] **Step 4: Run tests**

Run: `timeout 110 npx vitest run scripts/mapimport/assign-countries.test.ts scripts/mapimport/polity-sides.test.ts`

Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add scripts/mapimport/assign-countries.ts scripts/mapimport/assign-countries.test.ts
git commit -m "$(cat <<'EOF'
test(mapimport): keep theater clipping and scenario fallback with preferMapGeometry

EOF
)"
```

If there was no code change, still commit the tests.

---

## Done when

- GB is Allied in 1942
- Direct-code extracted shapes survive `preferMapGeometry`
- Axis theater colors still do not paint the USSR
- Countries with no overlap still use scenario geometry
- `pipeline.json` was not edited (contracts already sets `preferMapGeometry: true` on the colored fixture)
