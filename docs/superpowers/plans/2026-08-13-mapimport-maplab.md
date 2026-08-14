# MapLab extraction QA Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make MapLab the place to judge extraction: click a pixel to see its color vs the palette, and list which countries still come from scenario fallback.

**Architecture:** Pure helper `nearestPaletteRegion` in MapLab. Image-view click reads canvas pixel RGB (the map PNG is already drawn). Panel shows hex, nearest region id, and `quality.json` scenario country codes. No writes to `scripts/mapimport`. No new npm dependencies.

**Tech Stack:** TypeScript, Canvas 2D, Vite MapLab, Vitest from repo root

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

**Depends on:** `2026-08-13-mapimport-00-contracts.md` merged (not required for MapLab files, but quality.json shape is unchanged either way).

**Owns:** `maplab/**`  
**Must not modify:** `scripts/mapimport/**`

---

### Task 1: nearestPaletteRegion helper

**Files:**
- Create: `maplab/src/lib/sample-color.ts`
- Create: `maplab/src/lib/sample-color.test.ts`

**Interfaces:**
- Consumes: RGB triple + `{ id: string; rgb: [number, number, number] }[]`
- Produces: `nearestPaletteRegion(r, g, b, regions): { id: string; distSq: number } | null`

- [ ] **Step 1: Write the failing test**

Create `maplab/src/lib/sample-color.test.ts`:

```ts
import { describe, it, expect } from 'vitest';
import { nearestPaletteRegion, rgbToHex } from './sample-color';

describe('nearestPaletteRegion', () => {
	const regions = [
		{ id: 'ussr', rgb: [232, 72, 56] as [number, number, number] },
		{ id: 'axis', rgb: [100, 132, 200] as [number, number, number] }
	];

	it('picks the closest palette id', () => {
		const hit = nearestPaletteRegion(230, 70, 50, regions);
		expect(hit?.id).toBe('ussr');
	});

	it('returns null for an empty palette', () => {
		expect(nearestPaletteRegion(0, 0, 0, [])).toBeNull();
	});
});

describe('rgbToHex', () => {
	it('formats a hex color', () => {
		expect(rgbToHex(232, 72, 56)).toBe('#e84838');
	});
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `timeout 110 npx vitest run maplab/src/lib/sample-color.test.ts`

Expected: FAIL with cannot find module `./sample-color`

- [ ] **Step 3: Write minimal implementation**

Create `maplab/src/lib/sample-color.ts`:

```ts
export interface PaletteSwatch {
	id: string;
	rgb: [number, number, number];
}

export function rgbToHex(r: number, g: number, b: number): string {
	return `#${[r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('')}`;
}

export function nearestPaletteRegion(
	r: number,
	g: number,
	b: number,
	regions: PaletteSwatch[]
): { id: string; distSq: number } | null {
	if (regions.length === 0) return null;
	let bestId = regions[0]!.id;
	let best = Infinity;
	for (const region of regions) {
		const dr = r - region.rgb[0];
		const dg = g - region.rgb[1];
		const db = b - region.rgb[2];
		const distSq = dr * dr + dg * dg + db * db;
		if (distSq < best) {
			best = distSq;
			bestId = region.id;
		}
	}
	return { id: bestId, distSq: best };
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `timeout 110 npx vitest run maplab/src/lib/sample-color.test.ts`

Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add maplab/src/lib/sample-color.ts maplab/src/lib/sample-color.test.ts
git commit -m "$(cat <<'EOF'
feat(maplab): add nearest palette color helper

EOF
)"
```

---

### Task 2: Click the image canvas to sample a pixel

**Files:**
- Modify: `maplab/src/views/image-view.ts`
- Modify: `maplab/src/ui/panel.ts`
- Modify: `maplab/src/main.ts`

**Interfaces:**
- Consumes: canvas click, `palette.json` via `fixtureUrl`
- Produces: panel status line `Sample: #e84838 → ussr` plus copyable JSON snippet in a `<pre>`

- [ ] **Step 1: Extend ImageViewHandles and add a testable sampler**

Add to `maplab/src/lib/sample-color.ts` (keep tests covering it):

```ts
export function formatSampleLine(
	hex: string,
	regionId: string | null
): string {
	return regionId ? `Sample: ${hex} → ${regionId}` : `Sample: ${hex}`;
}

export function paletteSnippet(id: string, rgb: [number, number, number]): string {
	return JSON.stringify({ id, rgb, label: id }, null, 2);
}
```

Add tests in `sample-color.test.ts`:

```ts
it('formats a sample line', () => {
	expect(formatSampleLine('#e84838', 'ussr')).toBe('Sample: #e84838 → ussr');
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `timeout 110 npx vitest run maplab/src/lib/sample-color.test.ts`

Expected: FAIL — `formatSampleLine is not exported`

- [ ] **Step 3: Wire canvas click**

In `maplab/src/ui/panel.ts`, extend `PanelStatus`:

```ts
	sampleLine?: string;
	sampleSnippet?: string;
	scenarioCountries?: string[];
```

In `setStatus`, after georef/max-edge parts:

```ts
		if (status.sampleLine) {
			parts.push(escapeHtml(status.sampleLine));
		}
		if (status.scenarioCountries && status.scenarioCountries.length > 0) {
			parts.push(
				`<span class="warn">Scenario fallback: ${escapeHtml(status.scenarioCountries.join(', '))}</span>`
			);
		}
```

After building `statusEl.innerHTML`, if `status.sampleSnippet` is set, append:

```ts
		if (status.sampleSnippet) {
			statusEl.innerHTML += `<pre class="snippet">${escapeHtml(status.sampleSnippet)}</pre>`;
		}
```

In `maplab/src/views/image-view.ts`, change `loadImageView` to accept an optional `onSample` callback and attach one click listener:

```ts
export interface ImageViewHandles {
	featureCount: number;
	dispose: () => void;
}

export async function loadImageView(
	canvas: HTMLCanvasElement,
	fixture: string,
	onSample?: (payload: { hex: string; regionId: string | null; snippet: string }) => void
): Promise<ImageViewHandles> {
```

After drawing, fetch `palette.json`:

```ts
	const palRes = await fetch(fixtureUrl(fixture, 'palette.json'));
	const palette = palRes.ok
		? ((await palRes.json()) as { regions: { id: string; rgb: [number, number, number] }[] })
		: { regions: [] };

	const onClick = (ev: MouseEvent) => {
		const rect = canvas.getBoundingClientRect();
		const scaleX = canvas.width / rect.width;
		const scaleY = canvas.height / rect.height;
		const x = Math.floor((ev.clientX - rect.left) * scaleX);
		const y = Math.floor((ev.clientY - rect.top) * scaleY);
		if (x < 0 || y < 0 || x >= canvas.width || y >= canvas.height) return;
		const ctx = canvas.getContext('2d');
		if (!ctx) return;
		const pixel = ctx.getImageData(x, y, 1, 1).data;
		const r = pixel[0]!;
		const g = pixel[1]!;
		const b = pixel[2]!;
		const hex = rgbToHex(r, g, b);
		const nearest = nearestPaletteRegion(r, g, b, palette.regions ?? []);
		onSample?.({
			hex,
			regionId: nearest?.id ?? null,
			snippet: paletteSnippet(nearest?.id ?? 'new-region', [r, g, b])
		});
	};
	canvas.addEventListener('click', onClick);
```

Return `{ featureCount: geojson.features.length, dispose: () => canvas.removeEventListener('click', onClick) }`.

In `clearImageView`, do not remove listeners (caller uses `dispose`).

In `maplab/src/main.ts`, keep a `disposeImage?: () => void`. Before `loadImageView`, call `disposeImage?.()`. Pass `onSample` that calls `panel.setStatus` merging the last geographic/image counts already shown. Simplest: store `lastStatus` in `main.ts` and merge:

```ts
let lastStatus: PanelStatus = { warnings: [] };
let disposeImage: (() => void) | undefined;

function publish(partial: PanelStatus): void {
	lastStatus = { ...lastStatus, ...partial, warnings: partial.warnings ?? lastStatus.warnings };
	panel.setStatus(lastStatus);
}
```

When image view loads, `publish({ importCount, colorRegionCount, ... quality fields, sampleLine: undefined })`.

On sample: `publish({ sampleLine: formatSampleLine(hex, regionId), sampleSnippet: snippet, warnings: lastStatus.warnings })`.

Load quality as today and also pass `scenarioCountries: quality?.scenarioCountries`.

- [ ] **Step 4: Run tests and typecheck**

Run: `timeout 110 npx vitest run maplab/src/lib/sample-color.test.ts`

Then: `timeout 110 npm run build --prefix maplab`

Expected: tests PASS; MapLab `tsc --noEmit && vite build` exits 0

- [ ] **Step 5: Commit**

```bash
git add maplab/src/lib/sample-color.ts maplab/src/lib/sample-color.test.ts maplab/src/views/image-view.ts maplab/src/ui/panel.ts maplab/src/main.ts
git commit -m "$(cat <<'EOF'
feat(maplab): sample palette colors from the image view

EOF
)"
```

---

### Task 3: Help text for sampling

**Files:**
- Modify: `maplab/src/ui/panel.ts`
- Modify: `maplab/README.md`

**Interfaces:**
- Consumes: existing help paragraph
- Produces: user-visible instruction to click the image

- [ ] **Step 1: Update help copy**

In `createPanel` HTML, change the image-view help to:

```html
		<p class="help" id="help-text">
			<strong>Image view</strong> overlays extracted regions on the source map.
			Click the image to sample a pixel color and see the nearest palette region.
			Switch to <strong>Geographic</strong> to check alignment with the Esri satellite basemap.
		</p>
```

Add to `maplab/README.md` under What to look for:

```markdown
- **Click sample** — in image view, click a country fill; the panel shows `#rrggbb` and the nearest `palette.json` id. Paste the JSON snippet into `palette.json` if you need a new region.
- **Scenario fallback** — codes listed from `quality.json` are countries not taken from the scan.
```

- [ ] **Step 2: No failing test required** (copy only). Confirm help id `help-text` still exists so `main.ts` can update it if it already does.

- [ ] **Step 3: If `main.ts` overwrites help-text on view change, keep the click sentence in that branch too.**

Search `maplab/src/main.ts` for `help-text`. If it sets innerHTML per view mode, add the click sentence to the image-mode string.

- [ ] **Step 4: Build**

Run: `timeout 110 npm run build --prefix maplab`

Expected: exit 0

- [ ] **Step 5: Commit**

```bash
git add maplab/src/ui/panel.ts maplab/src/main.ts maplab/README.md
git commit -m "$(cat <<'EOF'
docs(maplab): explain click-to-sample and scenario fallback

EOF
)"
```

---

## Done when

- `nearestPaletteRegion` and `rgbToHex` unit tests pass
- Image view click shows hex + nearest region + JSON snippet
- Panel lists `quality.json` scenario fallback codes
- No files under `scripts/mapimport/` changed
