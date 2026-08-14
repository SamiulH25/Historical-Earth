# Mapimport vectorization Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Turn label rasters into polygons without 150–510 km spike edges, and keep enclosed holes when asked.

**Architecture:** Strip spikes on pixel rings before georef. Optionally trace unlabeled components fully inside a label as inner rings. Leave `geometry-repair.ts` frozen. `vectorizeLabels` return type and feature properties stay the same.

**Tech Stack:** TypeScript, GeoJSON, Vitest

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

**Depends on:** `2026-08-13-mapimport-00-contracts.md` merged.

**Owns:** `scripts/mapimport/v2/vectorize.ts`, `scripts/mapimport/v2/vectorize.test.ts`, `scripts/mapimport/contour.ts`, `scripts/mapimport/contour.test.ts`  
**Must not modify:** `v2/types.ts`, `v2/extract.ts`, `v2/segment.ts`, `geometry-repair.ts`, `assign-countries.ts`, `maplab/**`, fixture `pipeline.json` (contracts already sets `spikeWidthPx` / `keepHoles`)

---

### Task 1: Pixel-space spike stripping

**Files:**
- Modify: `scripts/mapimport/contour.ts`
- Modify: `scripts/mapimport/contour.test.ts`

**Interfaces:**
- Consumes: closed pixel ring `[number, number][]`, `spikeWidthPx: number`
- Produces: `stripPixelSpikes(ring, spikeWidthPx): [number, number][]`

- [ ] **Step 1: Write the failing test**

Add to `scripts/mapimport/contour.test.ts`:

```ts
import { stripPixelSpikes } from './contour.js';

describe('stripPixelSpikes', () => {
	it('removes a thin outward vertex from a square ring', () => {
		const ring: [number, number][] = [
			[0, 0],
			[20, 0],
			[20, 10],
			[100, 10],
			[20, 11],
			[20, 20],
			[0, 20],
			[0, 0]
		];
		const stripped = stripPixelSpikes(ring, 3);
		expect(stripped.some(([x, y]) => x === 100 && y === 10)).toBe(false);
		expect(stripped.length).toBeGreaterThanOrEqual(5);
		const first = stripped[0]!;
		const last = stripped[stripped.length - 1]!;
		expect(first[0]).toBe(last[0]);
		expect(first[1]).toBe(last[1]);
	});

	it('is a no-op when spikeWidthPx is 0', () => {
		const ring: [number, number][] = [
			[0, 0],
			[10, 0],
			[10, 10],
			[0, 10],
			[0, 0]
		];
		expect(stripPixelSpikes(ring, 0)).toEqual(ring);
	});
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `timeout 110 npx vitest run scripts/mapimport/contour.test.ts`

Expected: FAIL with `stripPixelSpikes is not exported`

- [ ] **Step 3: Write minimal implementation**

Add to `scripts/mapimport/contour.ts`:

```ts
function pointLineDistance(
	p: [number, number],
	a: [number, number],
	b: [number, number]
): number {
	const dx = b[0] - a[0];
	const dy = b[1] - a[1];
	const lenSq = dx * dx + dy * dy;
	if (lenSq === 0) {
		const ex = p[0] - a[0];
		const ey = p[1] - a[1];
		return Math.sqrt(ex * ex + ey * ey);
	}
	const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / lenSq));
	const px = a[0] + t * dx;
	const py = a[1] + t * dy;
	return Math.hypot(p[0] - px, p[1] - py);
}

function dist(a: [number, number], b: [number, number]): number {
	return Math.hypot(a[0] - b[0], a[1] - b[1]);
}

/** Drop vertices that stick out in a thin spike. Closed rings stay closed. */
export function stripPixelSpikes(
	ring: [number, number][],
	spikeWidthPx: number
): [number, number][] {
	if (spikeWidthPx <= 0 || ring.length < 5) return ring;
	const closed =
		ring[0]![0] === ring[ring.length - 1]![0] && ring[0]![1] === ring[ring.length - 1]![1];
	const pts = closed ? ring.slice(0, -1) : ring.slice();
	const minEdge = spikeWidthPx * 3;
	let changed = true;
	let guard = 0;
	while (changed && pts.length >= 4 && guard < 8) {
		changed = false;
		guard++;
		for (let i = 0; i < pts.length; i++) {
			const prev = pts[(i + pts.length - 1) % pts.length]!;
			const curr = pts[i]!;
			const next = pts[(i + 1) % pts.length]!;
			if (dist(prev, curr) < minEdge || dist(curr, next) < minEdge) continue;
			if (pointLineDistance(curr, prev, next) < spikeWidthPx) {
				pts.splice(i, 1);
				changed = true;
				break;
			}
		}
	}
	if (pts.length < 4) return ring;
	if (closed) pts.push(pts[0]!);
	return pts;
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `timeout 110 npx vitest run scripts/mapimport/contour.test.ts`

Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add scripts/mapimport/contour.ts scripts/mapimport/contour.test.ts
git commit -m "$(cat <<'EOF'
feat(mapimport): strip thin spike vertices from pixel rings

EOF
)"
```

---

### Task 2: Call spike strip from extractComponentRings

**Files:**
- Modify: `scripts/mapimport/contour.ts`
- Modify: `scripts/mapimport/v2/vectorize.ts`
- Modify: `scripts/mapimport/v2/vectorize.test.ts`

**Interfaces:**
- Consumes: `opts.spikeWidthPx` already on `vectorizeLabels` from contracts
- Produces: rings passed through `stripPixelSpikes` when `spikeWidthPx > 0`

- [ ] **Step 1: Write the failing test**

Add to `scripts/mapimport/v2/vectorize.test.ts`:

```ts
it('drops a pixel spike when spikeWidthPx is set', () => {
	const w = 40;
	const h = 40;
	const labels = new Uint16Array(w * h);
	const region: PaletteRegion = { id: 'box', rgb: [200, 0, 0] };
	const regionByLabel = new Map<number, PaletteRegion>([[1, region]]);
	for (let y = 10; y < 30; y++) {
		for (let x = 10; x < 30; x++) labels[y * w + x] = 1;
	}
	for (let x = 30; x < 39; x++) labels[20 * w + x] = 1;

	const spiked = vectorizeLabels(
		labels, w, h, { x: 0, y: 0 }, identityTransform, 'equirectangular', regionByLabel,
		{ minRegionPixels: 50, simplifyToleranceDeg: 0.0001, mergeAdjacent: true, spikeWidthPx: 0 }
	);
	const cleaned = vectorizeLabels(
		labels, w, h, { x: 0, y: 0 }, identityTransform, 'equirectangular', regionByLabel,
		{ minRegionPixels: 50, simplifyToleranceDeg: 0.0001, mergeAdjacent: true, spikeWidthPx: 3 }
	);
	expect(spiked.length).toBe(1);
	expect(cleaned.length).toBe(1);
	const spikeCoords = (spiked[0]!.geometry as { coordinates: number[][][] }).coordinates[0]!;
	const cleanCoords = (cleaned[0]!.geometry as { coordinates: number[][][] }).coordinates[0]!;
	expect(cleanCoords.length).toBeLessThan(spikeCoords.length);
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `timeout 110 npx vitest run scripts/mapimport/v2/vectorize.test.ts`

Expected: FAIL — `cleanCoords.length` not smaller (spikeWidthPx ignored)

- [ ] **Step 3: Write minimal implementation**

Change `extractComponentRings` signature in `contour.ts` to add `spikeWidthPx = 0` after `simplifyPixelRadius`:

```ts
export function extractComponentRings(
	mask: Uint8Array,
	w: number,
	h: number,
	minPixels: number,
	erode = true,
	simplifyPixelRadius = 0,
	spikeWidthPx = 0
): [number, number][][] {
```

After simplify, before `rings.push`:

```ts
				const simplified =
					simplifyPixelRadius > 0 ? simplifyPixelRing(ring, simplifyPixelRadius) : ring;
				const stripped = stripPixelSpikes(simplified, spikeWidthPx);
				if (stripped.length >= 4) rings.push(stripped);
```

In `vectorize.ts` `vectorizeInternal`, pass `opts.spikeWidthPx ?? 0` into `extractComponentRings`:

```ts
		const rings = extractComponentRings(
			mask,
			width,
			height,
			opts.minRegionPixels,
			true,
			opts.simplifyPixelRadius ?? 0,
			opts.spikeWidthPx ?? 0
		);
```

Existing `extractComponentRings` callers in `contour.test.ts` keep working because the new arg defaults to 0.

- [ ] **Step 4: Run tests**

Run: `timeout 110 npx vitest run scripts/mapimport/v2/vectorize.test.ts scripts/mapimport/contour.test.ts`

Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add scripts/mapimport/contour.ts scripts/mapimport/v2/vectorize.ts scripts/mapimport/v2/vectorize.test.ts
git commit -m "$(cat <<'EOF'
feat(mapimport): apply pixel spike stripping during vectorize

EOF
)"
```

---

### Task 3: Inner rings when keepHoles is true

**Files:**
- Modify: `scripts/mapimport/contour.ts`
- Modify: `scripts/mapimport/v2/vectorize.ts`
- Modify: `scripts/mapimport/v2/vectorize.test.ts`

**Interfaces:**
- Consumes: `opts.keepHoles`
- Produces: GeoJSON Polygon `coordinates: [outer, ...holes]`

- [ ] **Step 1: Write the failing test**

```ts
it('keeps an enclosed hole when keepHoles is true', () => {
	const w = 30;
	const h = 30;
	const labels = new Uint16Array(w * h);
	const region: PaletteRegion = { id: 'donut', rgb: [0, 200, 0] };
	const regionByLabel = new Map<number, PaletteRegion>([[1, region]]);
	for (let y = 5; y < 25; y++) {
		for (let x = 5; x < 25; x++) labels[y * w + x] = 1;
	}
	for (let y = 12; y < 18; y++) {
		for (let x = 12; x < 18; x++) labels[y * w + x] = 0;
	}

	const features = vectorizeLabels(
		labels, w, h, { x: 0, y: 0 }, identityTransform, 'equirectangular', regionByLabel,
		{ minRegionPixels: 20, simplifyToleranceDeg: 0.0001, mergeAdjacent: true, keepHoles: true }
	);
	expect(features.length).toBe(1);
	expect(features[0]!.geometry?.type).toBe('Polygon');
	const poly = features[0]!.geometry as { coordinates: number[][][] };
	expect(poly.coordinates.length).toBeGreaterThanOrEqual(2);
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `timeout 110 npx vitest run scripts/mapimport/v2/vectorize.test.ts`

Expected: FAIL — `coordinates.length` is 1 (outer only)

- [ ] **Step 3: Write minimal implementation**

Add `pointInRing` (same function as Task 4) to `contour.ts` before using it:

```ts
export function pointInRing(pt: [number, number], ring: [number, number][]): boolean {
	let inside = false;
	for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
		const xi = ring[i]![0];
		const yi = ring[i]![1];
		const xj = ring[j]![0];
		const yj = ring[j]![1];
		const intersect =
			yi > pt[1] !== yj > pt[1] &&
			pt[0] < ((xj - xi) * (pt[1] - yi)) / (yj - yi + 1e-12) + xi;
		if (intersect) inside = !inside;
	}
	return inside;
}
```

Then add `findInteriorHoles`:

```ts
export function findInteriorHoles(
	mask: Uint8Array,
	w: number,
	h: number,
	minPixels: number
): [number, number][][] {
	const inverse = new Uint8Array(mask.length);
	for (let i = 0; i < mask.length; i++) inverse[i] = mask[i] ? 0 : 1;
	const rings = extractComponentRings(inverse, w, h, minPixels, false, 0, 0);
	const holes: [number, number][][] = [];
	for (const ring of rings) {
		const touchesEdge = ring.some(([x, y]) => x <= 1 || y <= 1 || x >= w - 2 || y >= h - 2);
		if (!touchesEdge && ring.length >= 4) holes.push(ring);
	}
	return holes;
}
```

In `vectorizeInternal`, change `toPolygon` usage so each component can be an outer + holes. Replace the per-ring `toPolygon(offsetRing)` loop with:

When `opts.keepHoles` is true, after building `mask` for a label:

```ts
		const outers = extractComponentRings(
			mask, width, height, opts.minRegionPixels, true,
			opts.simplifyPixelRadius ?? 0, opts.spikeWidthPx ?? 0
		);
		const holes = opts.keepHoles
			? findInteriorHoles(mask, width, height, Math.max(16, Math.floor(opts.minRegionPixels / 8)))
			: [];

		const polygons: Polygon[] = [];
		for (const ring of outers) {
			if (ring.length < 4) continue;
			const offsetOuter = ring.map(([x, y]) => [x + crop.x, y + crop.y] as [number, number]);
			let poly: Polygon | null;
			try {
				poly = toPolygon(offsetOuter);
			} catch {
				continue;
			}
			if (!poly) continue;
							if (opts.keepHoles && poly.type === 'Polygon') {
				const holeRings: [number, number][][] = [];
				for (const hole of holes) {
					const sample = hole[0]!;
					if (!pointInRing(sample, ring)) continue;
					const offsetHole = hole.map(([x, y]) => [x + crop.x, y + crop.y] as [number, number]);
					const holePoly = toPolygon(offsetHole);
					if (holePoly?.type === 'Polygon' && holePoly.coordinates[0]) {
						holeRings.push(holePoly.coordinates[0] as [number, number][]);
					}
				}
				if (holeRings.length > 0) {
					poly = { type: 'Polygon', coordinates: [poly.coordinates[0]!, ...holeRings] };
				}
			}
			// existing repairPolygon branch for source === 'mapimport-v2'
```

`repairPolygon` already keeps holes (frozen API). Pass the polygon with holes into the existing repair branch.

`toPolygon` currently takes one ring and returns a Polygon with one ring. That is enough: attach extra rings after.

For `vectorizeLabelsPixel`, the same `vectorizeInternal` path applies.

- [ ] **Step 4: Run tests**

Run: `timeout 110 npx vitest run scripts/mapimport/v2/vectorize.test.ts scripts/mapimport/contour.test.ts`

Expected: PASS. Existing rectangle test still emits one Polygon without holes.

- [ ] **Step 5: Commit**

```bash
git add scripts/mapimport/contour.ts scripts/mapimport/v2/vectorize.ts scripts/mapimport/v2/vectorize.test.ts
git commit -m "$(cat <<'EOF'
feat(mapimport): keep enclosed unlabeled holes in vectorized polygons

EOF
)"
```

---

### Task 4: Add pointInRing used by hole assignment

**Files:**
- Modify: `scripts/mapimport/contour.ts`
- Modify: `scripts/mapimport/contour.test.ts`

**Interfaces:**
- Consumes: pixel point + outer ring
- Produces: `pointInRing(pt, ring): boolean` (ray-cast, used by Task 3)

If Task 3 already inlined a local `pointInRing`, export it from `contour.ts` and test it here instead of duplicating.

- [ ] **Step 1: Write the failing test**

```ts
import { pointInRing } from './contour.js';

it('pointInRing detects a point inside a square', () => {
	const ring: [number, number][] = [
		[0, 0],
		[10, 0],
		[10, 10],
		[0, 10],
		[0, 0]
	];
	expect(pointInRing([5, 5], ring)).toBe(true);
	expect(pointInRing([50, 50], ring)).toBe(false);
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `timeout 110 npx vitest run scripts/mapimport/contour.test.ts`

Expected: FAIL unless Task 3 already exported it

- [ ] **Step 3: Write minimal implementation**

```ts
export function pointInRing(pt: [number, number], ring: [number, number][]): boolean {
	let inside = false;
	for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
		const xi = ring[i]![0];
		const yi = ring[i]![1];
		const xj = ring[j]![0];
		const yj = ring[j]![1];
		const intersect =
			yi > pt[1] !== yj > pt[1] &&
			pt[0] < ((xj - xi) * (pt[1] - yi)) / (yj - yi + 1e-12) + xi;
		if (intersect) inside = !inside;
	}
	return inside;
}
```

- [ ] **Step 4: Run tests**

Run: `timeout 110 npx vitest run scripts/mapimport/contour.test.ts scripts/mapimport/v2/vectorize.test.ts`

Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add scripts/mapimport/contour.ts scripts/mapimport/contour.test.ts
git commit -m "$(cat <<'EOF'
feat(mapimport): add point-in-ring test for hole assignment

EOF
)"
```

---

## Done when

- `stripPixelSpikes` removes thin vertices
- Vectorize uses it when `spikeWidthPx > 0`
- Donut labels emit inner rings when `keepHoles` is true
- `geometry-repair.ts` was not modified
- This track never edited fixture `pipeline.json`
