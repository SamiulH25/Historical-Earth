# Mapimport segmentation Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Label map pixels with fewer color-bleed mistakes by using CIE Lab distance and optional morphological cleanup.

**Architecture:** Keep `segmentByPalette` and `SegmentResult`. When `colorSpace` is `"lab"`, convert sRGB to Lab and pick the nearest palette region by Delta E. Optional open/close on each label before the existing 3×3 majority filter. RGB path stays bit-identical when new fields are at defaults.

**Tech Stack:** TypeScript, pngjs, Vitest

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

**Owns:** `scripts/mapimport/v2/segment.ts`, `scripts/mapimport/v2/segment.test.ts`  
**Must not modify:** `v2/types.ts`, `v2/extract.ts`, `v2/vectorize.ts`, `contour.ts`, `assign-countries.ts`, `affine.ts`, `maplab/**`, fixture `pipeline.json` (contracts already sets `colorSpace` / morph radii)

---

### Task 1: RGB to Lab conversion

**Files:**
- Modify: `scripts/mapimport/v2/segment.ts`
- Modify: `scripts/mapimport/v2/segment.test.ts`

**Interfaces:**
- Consumes: sRGB 0–255 triples
- Produces: `rgbToLab(r, g, b): [L, a, b]` and `deltaE(labA, labB): number`

- [ ] **Step 1: Write the failing test**

Add to `scripts/mapimport/v2/segment.test.ts`:

```ts
import { rgbToLab, deltaE } from './segment.js';

describe('rgbToLab', () => {
	it('maps white to L near 100 and black to L near 0', () => {
		const white = rgbToLab(255, 255, 255);
		const black = rgbToLab(0, 0, 0);
		expect(white[0]).toBeGreaterThan(95);
		expect(black[0]).toBeLessThan(5);
	});

	it('treats similar blues as farther in Lab than RGB implies', () => {
		const axis = rgbToLab(100, 132, 200);
		const vichy = rgbToLab(248, 200, 196);
		const axisDark = rgbToLab(64, 104, 184);
		expect(deltaE(axis, vichy)).toBeGreaterThan(deltaE(axis, axisDark));
	});
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `timeout 110 npx vitest run scripts/mapimport/v2/segment.test.ts`

Expected: FAIL with `rgbToLab is not exported`

- [ ] **Step 3: Write minimal implementation**

Add to `scripts/mapimport/v2/segment.ts`:

```ts
function srgbToLinear(c: number): number {
	const s = c / 255;
	return s <= 0.04045 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
}

/** sRGB 0–255 → CIE Lab D65. */
export function rgbToLab(r: number, g: number, b: number): [number, number, number] {
	const rl = srgbToLinear(r);
	const gl = srgbToLinear(g);
	const bl = srgbToLinear(b);
	const x = rl * 0.4124564 + gl * 0.3575761 + bl * 0.1804375;
	const y = rl * 0.2126729 + gl * 0.7151522 + bl * 0.072175;
	const z = rl * 0.0193339 + gl * 0.119192 + bl * 0.9503041;
	const xn = x / 0.95047;
	const yn = y / 1;
	const zn = z / 1.08883;
	const f = (t: number) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
	const fx = f(xn);
	const fy = f(yn);
	const fz = f(zn);
	return [116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz)];
}

export function deltaE(a: [number, number, number], b: [number, number, number]): number {
	const dL = a[0] - b[0];
	const da = a[1] - b[1];
	const db = a[2] - b[2];
	return Math.sqrt(dL * dL + da * da + db * db);
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `timeout 110 npx vitest run scripts/mapimport/v2/segment.test.ts`

Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add scripts/mapimport/v2/segment.ts scripts/mapimport/v2/segment.test.ts
git commit -m "$(cat <<'EOF'
feat(mapimport): add sRGB to CIE Lab conversion for segmentation

EOF
)"
```

---

### Task 2: Lab nearest-color labeling

**Files:**
- Modify: `scripts/mapimport/v2/segment.ts`
- Modify: `scripts/mapimport/v2/segment.test.ts`

**Interfaces:**
- Consumes: `opts.colorSpace`, `PaletteRegion.maxLabDist` (default 18)
- Produces: same `SegmentResult`; Lab path when `colorSpace === 'lab'`

- [ ] **Step 1: Write the failing test**

Add a 2×1 synthetic image: left pixel axis blue `[100, 132, 200]`, right pixel a slightly different blue that RGB nearest-neighbor would steal for a pink region if thresholds are wide. Simpler bleed test:

```ts
it('lab mode does not assign vichy pink to the axis palette entry', () => {
	const png = new PNG({ width: 2, height: 1 });
	png.data[0] = 100; png.data[1] = 132; png.data[2] = 200; png.data[3] = 255;
	png.data[4] = 248; png.data[5] = 200; png.data[6] = 196; png.data[7] = 255;
	const image = { width: 2, height: 1, data: png.data };
	const palette = paletteFileSchema.parse({
		regions: [
			{ id: 'axis', rgb: [100, 132, 200], maxLabDist: 18 },
			{ id: 'vichy', rgb: [248, 200, 196], maxLabDist: 18 }
		]
	});
	const result = segmentByPalette(image, { x: 0, y: 0, width: 2, height: 1 }, palette, {
		cleanup: false,
		colorSpace: 'lab'
	});
	expect(result.labels[0]).toBe(1);
	expect(result.labels[1]).toBe(2);
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `timeout 110 npx vitest run scripts/mapimport/v2/segment.test.ts`

Expected: FAIL — `colorSpace: 'lab'` is ignored so both pixels may still work in RGB, but implement the assertion that Lab is actually used by also testing a pixel whose RGB nearest region differs. Add this second case in the same test file:

```ts
it('lab mode can reject a pixel that RGB mode would accept', () => {
	const png = new PNG({ width: 1, height: 1 });
	png.data[0] = 180; png.data[1] = 80; png.data[2] = 80; png.data[3] = 255;
	const image = { width: 1, height: 1, data: png.data };
	const palette = paletteFileSchema.parse({
		regions: [{ id: 'ussr', rgb: [232, 72, 56], maxDistSq: 40000, maxLabDist: 12 }]
	});
	const rgb = segmentByPalette(image, { x: 0, y: 0, width: 1, height: 1 }, palette, {
		cleanup: false,
		colorSpace: 'rgb'
	});
	const lab = segmentByPalette(image, { x: 0, y: 0, width: 1, height: 1 }, palette, {
		cleanup: false,
		colorSpace: 'lab'
	});
	expect(rgb.labels[0]).toBe(1);
	expect(lab.labels[0]).toBe(0);
});
```

If RGB also rejects, lower `maxLabDist` to 8 or pick a pixel farther in Lab. Adjust the fixture pixel until RGB accepts and Lab rejects, then keep those numbers in the test.

- [ ] **Step 3: Write minimal implementation**

In `segmentByPalette`, after building `ignore`, precompute `labByIndex = palette.regions.map((r) => rgbToLab(...r.rgb))`.

In the pixel loop, if `opts.colorSpace === 'lab'`:

```ts
const lab = rgbToLab(r, g, b);
let best = 0;
let bestDist = Infinity;
for (let i = 0; i < palette.regions.length; i++) {
	const d = deltaE(lab, labByIndex[i]!);
	if (d < bestDist) {
		bestDist = d;
		best = i + 1;
	}
}
const threshold = best > 0 ? (palette.regions[best - 1]!.maxLabDist ?? 18) : 18;
labels[idx] = bestDist <= threshold ? best : 0;
```

Else keep the existing RGB `colorDist` / `maxDistSq` path exactly.

Keep `isIgnored` as RGB (near-white and ignore hex). Do not Lab-ignore.

- [ ] **Step 4: Run test to verify it passes**

Run: `timeout 110 npx vitest run scripts/mapimport/v2/segment.test.ts`

Expected: PASS including existing `ignores near-white pixels` and fixture crop test

- [ ] **Step 5: Commit**

```bash
git add scripts/mapimport/v2/segment.ts scripts/mapimport/v2/segment.test.ts
git commit -m "$(cat <<'EOF'
feat(mapimport): label pixels in CIE Lab when colorSpace is lab

EOF
)"
```

---

### Task 3: Morphological open and close

**Files:**
- Modify: `scripts/mapimport/v2/segment.ts`
- Modify: `scripts/mapimport/v2/segment.test.ts`

**Interfaces:**
- Consumes: `opts.morphOpenRadius`, `opts.morphCloseRadius` (0 = no-op)
- Produces: `morphOpenClose(labels, width, height, openR, closeR): Uint16Array`

- [ ] **Step 1: Write the failing test**

```ts
import { morphOpenClose } from './segment.js';

it('open radius 1 removes a 1-pixel speckle', () => {
	const w = 5;
	const h = 5;
	const labels = new Uint16Array(w * h);
	labels[2 * w + 2] = 1;
	const out = morphOpenClose(labels, w, h, 1, 0);
	expect(out[2 * w + 2]).toBe(0);
});

it('close radius 1 fills a 1-pixel hole', () => {
	const w = 5;
	const h = 5;
	const labels = new Uint16Array(w * h);
	for (let y = 1; y <= 3; y++) {
		for (let x = 1; x <= 3; x++) labels[y * w + x] = 1;
	}
	labels[2 * w + 2] = 0;
	const out = morphOpenClose(labels, w, h, 0, 1);
	expect(out[2 * w + 2]).toBe(1);
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `timeout 110 npx vitest run scripts/mapimport/v2/segment.test.ts`

Expected: FAIL with `morphOpenClose is not exported`

- [ ] **Step 3: Write minimal implementation**

```ts
function erodeLabels(labels: Uint16Array, width: number, height: number, radius: number): Uint16Array {
	if (radius <= 0) return labels;
	const out = new Uint16Array(labels.length);
	for (let y = 0; y < height; y++) {
		for (let x = 0; x < width; x++) {
			const idx = y * width + x;
			const center = labels[idx]!;
			if (center === 0) continue;
			let keep = true;
			for (let dy = -radius; dy <= radius && keep; dy++) {
				for (let dx = -radius; dx <= radius; dx++) {
					const nx = x + dx;
					const ny = y + dy;
					if (nx < 0 || ny < 0 || nx >= width || ny >= height) {
						keep = false;
						break;
					}
					if (labels[ny * width + nx] !== center) {
						keep = false;
						break;
					}
				}
			}
			if (keep) out[idx] = center;
		}
	}
	return out;
}

function dilateLabels(labels: Uint16Array, width: number, height: number, radius: number): Uint16Array {
	if (radius <= 0) return labels;
	const out = labels.slice();
	for (let y = 0; y < height; y++) {
		for (let x = 0; x < width; x++) {
			const center = labels[y * width + x]!;
			if (center === 0) continue;
			for (let dy = -radius; dy <= radius; dy++) {
				for (let dx = -radius; dx <= radius; dx++) {
					const nx = x + dx;
					const ny = y + dy;
					if (nx < 0 || ny < 0 || nx >= width || ny >= height) continue;
					const nidx = ny * width + nx;
					if (out[nidx] === 0) out[nidx] = center;
				}
			}
		}
	}
	return out;
}

export function morphOpenClose(
	labels: Uint16Array,
	width: number,
	height: number,
	openRadius: number,
	closeRadius: number
): Uint16Array {
	let out = labels;
	if (openRadius > 0) {
		out = dilateLabels(erodeLabels(out, width, height, openRadius), width, height, openRadius);
	}
	if (closeRadius > 0) {
		out = erodeLabels(dilateLabels(out, width, height, closeRadius), width, height, closeRadius);
	}
	return out;
}
```

In `segmentByPalette`, after the pixel loop and **before** `cleanupSegmentLabels`:

```ts
	const opened = morphOpenClose(
		labels,
		width,
		height,
		opts.morphOpenRadius ?? 0,
		opts.morphCloseRadius ?? 0
	);
	const finalLabels = opts.cleanup !== false ? cleanupSegmentLabels(opened, width, height) : opened;
```

- [ ] **Step 4: Run test to verify it passes**

Run: `timeout 110 npx vitest run scripts/mapimport/v2/segment.test.ts`

Expected: PASS. Existing tests use default radii 0 so they stay unchanged.

- [ ] **Step 5: Commit**

```bash
git add scripts/mapimport/v2/segment.ts scripts/mapimport/v2/segment.test.ts
git commit -m "$(cat <<'EOF'
feat(mapimport): add morphological open/close before majority cleanup

EOF
)"
```

---

### Task 4: Fixture crop still labels under Lab + morph

**Files:**
- Modify: `scripts/mapimport/v2/segment.test.ts` only

**Interfaces:**
- Consumes: contracts already set colored `pipeline.json` to `colorSpace: "lab"` and morph radius 1
- Produces: proof `segmentByPalette` honors those opts on a 200×200 crop

- [ ] **Step 1: Write the failing test**

Replace is not needed if Task 2 already covers Lab. Add an integration assertion that uses the fixture file's flags:

```ts
import { pipelineConfigSchema } from './types.js';

it('labels the colored fixture crop when using pipeline colorSpace and morph opts', () => {
	const palette = paletteFileSchema.parse(
		JSON.parse(readFileSync(join(FIXTURE, 'palette.json'), 'utf8'))
	);
	const pipeline = pipelineConfigSchema.parse(
		JSON.parse(readFileSync(join(FIXTURE, 'pipeline.json'), 'utf8'))
	);
	const image = decodeImageFile(join(FIXTURE, 'map.png'));
	const result = segmentByPalette(image, { x: 0, y: 0, width: 200, height: 200 }, palette, {
		cleanup: pipeline.segmentCleanup,
		colorSpace: pipeline.colorSpace,
		morphOpenRadius: pipeline.morphOpenRadius,
		morphCloseRadius: pipeline.morphCloseRadius
	});
	let labeled = 0;
	for (let i = 0; i < result.labels.length; i++) {
		if (result.labels[i]! > 0) labeled++;
	}
	expect(pipeline.colorSpace).toBe('lab');
	expect(labeled).toBeGreaterThan(100);
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `timeout 110 npx vitest run scripts/mapimport/v2/segment.test.ts`

Expected: FAIL before Task 2/3 if Lab/morph are unimplemented; after those tasks this should be the only remaining failure if `colorSpace` is still ignored. If Tasks 2–3 already pass this, skip to Step 4.

- [ ] **Step 3: No fixture JSON edits**

If the test fails because Lab/morph are not wired, fix `segment.ts` only (Tasks 2–3). Do not edit `pipeline.json`.

- [ ] **Step 4: Run tests**

Run: `timeout 110 npx vitest run scripts/mapimport/v2/segment.test.ts`

Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add scripts/mapimport/v2/segment.test.ts scripts/mapimport/v2/segment.ts
git commit -m "$(cat <<'EOF'
test(mapimport): segment colored fixture crop with Lab pipeline flags

EOF
)"
```

---

## Done when

- `rgbToLab` / `deltaE` tested
- Lab labeling rejects RGB-near / Lab-far pixels
- Open removes speckles; close fills pinholes
- Fixture crop test uses Lab flags already set by contracts
- This track never edited frozen files
