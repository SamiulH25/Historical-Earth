# Fix 1600–1800 Border Overlaps & Metadata Accuracy

## Goal

Make every border snapshot from **1600 to 1800** show non-overlapping, historically accurate polities with correct flags and government types. The pipeline currently lets empire overlays coexist with their constituent polities (Ottoman+Qing+Holy Roman Empire etc.), keeps uncoded ethnographic basemap slivers past 1783 (the ~150 Australian Aboriginal tribes at 1800), and emits duplicate/anachronistic regimes (France + French Consulate, Cape Colony + British Cape Colony, Austrian Empire before 1804).

## Root causes (verified in code + data)

1. **World-scope merge keeps parent+children.** `buildCliopatriaEraBorderFeatures` (`scripts/geo/world-borders.ts`) merges Cliopatria empire overlays with their constituent polities. `dedupeBorderFeatures` (`src/lib/geo/borderGeometry.ts`) only dedupes by identical ISO code or normalized name — for `CN/DE/GB/IN/IT` it *deliberately* keeps multiple same-code polities, so HRE+Bavaria+Saxony, Qing+China, Mughal+Rajputana all survive and overlap.
2. **The colonial-era render filter stops at 1783.** `filterColonialEraRenderFeatures`/`filterColonialEraAreaThreshold` (`scripts/geo/era-rules/colonial-render.ts`) only run when `isColonialEraYear(year)` (≤1783). For 1784–1800, uncoded basemap features (tribal polygons, `Tibet`, `Nepal`, `Siam`, `Sokoto`…) flood the snapshot — 1800.json has ~374 polities, mostly tiny Aboriginal slivers.
3. **Metadata gaps.** `government-eras.ts` has no `FR` entry for 1792–1804 (falls back to `republic/nation` implicitly), no `ZA`/`AU` pre-1852 colony entries; `flag-eras.ts` has no `FR` rules (always modern tricolor, even for the Kingdom of France), no Ming flag (1600–1643 shows the PRC flag); leaders missing for Qing/Mughal/Ottoman/Safavid/Swedish/Polish monarchs of the era.

## Approach (per user decisions)

- **Every snapshot 1600–1800** fixed via pipeline rules (not just anchor years).
- **Curated parent→child overlap rules** (hand-authored, matching `era-rules/colonial.ts` pattern).
- **basemaps-dominant for 1776–1800** sovereign states (existing `overrideCodes` mechanism already does this for coded states; we extend the uncoded-basemap drop window to 1800).

---

## Implementation

### 1. New file `scripts/geo/era-rules/overlaps.ts`

Era constant + the three filter/resolve functions, following the `colonial.ts` style.

```ts
export const EARLY_MODERN_FROM = 1600;
export const EARLY_MODERN_TO = 1800;
export function isEarlyModernYear(year: number): boolean;
```

Rule shape (single unified table, both directions):

```ts
export interface OverlapRule {
  fromYear: number;
  toYear: number;
  action: 'drop-parent' | 'drop-children' | 'drop';
  parent?: string;                 // raw `polity` prop, any source
  drop?: string | readonly string[];
  whenPresent?: readonly string[];  // child names that trigger drop-parent
  whenCodePresent?: readonly string[]; // ISO codes that trigger
  children?: readonly string[];    // dropped while parent present
  reason: string;
}
export const OVERLAP_RESOLUTION_RULES: readonly OverlapRule[] = [
  // HRE overlay vs its German member states (all DE — CN/DE/IN/IT keep multi-polity)
  { fromYear: 1600, toYear: 1806, action: 'drop-parent', parent: 'Holy Roman Empire',
    whenPresent: ['Bavaria', 'Saxony', 'Hanover', 'Württemberg', 'Baden', 'Prussia'],
    reason: 'HRE overlay duplicates constituent German states (all DE).' },
  // Qing vs China core (same CN state) — direction verified by validator
  { fromYear: 1644, toYear: 1800, action: 'drop-parent', parent: 'Qing Empire',
    whenPresent: ['China'], reason: 'Qing Empire and China are the same CN state.' },
  // Mughal is the sovereign state; constituent mosaic is noise
  { fromYear: 1600, toYear: 1750, action: 'drop-children', parent: 'Mughal Empire',
    children: ['Rajputana', 'Bengal', 'Gujarat', 'Orissa'],
    reason: 'Mughal Empire (IN) is the sovereign state; constituent mosaic is noise.' },
  // Regime duplicates
  { fromYear: 1600, toYear: 1800, action: 'drop', drop: 'French Consulate',
    whenCodePresent: ['FR'], reason: 'French Consulate duplicates France (FR).' },
  // Anachronistic labels
  { fromYear: 1600, toYear: 1803, action: 'drop', drop: 'Austrian Empire',
    reason: 'Austrian Empire proclaimed 1804; Habsburg Monarchy is correct at 1800.' },
];
```

Deterministic same-code duplicate picker (for codes NOT in `CODES_WITH_DISTINCT_POLITIES`; replaces area-based tie-break for these):

```ts
export const REGIME_NAME_PRIORITY: Record<string, readonly string[]> = {
  FR: ['France', 'French First Republic', 'French Republic', 'French Consulate', 'Kingdom of France'],
  ZA: ['Cape Colony', 'British Cape Colony', 'Dutch Cape Colony'],
  SE: ['Sweden', 'Swedish Empire'],
  PL: ['Polish-Lithuanian Commonwealth', 'Poland-Lithuania', 'Poland'],
  AT: ['Habsburg Monarchy', 'Austrian Empire', 'Austria'],
};
```

Functions:

```ts
export function resolveOverlappingPolities(features: Feature[], year: number): Feature[];
export function filterEarlyModernRenderFeatures(features: Feature[], year: number): Feature[];
export function filterEarlyModernAreaThreshold(features: Feature[], year: number, minAreaKm2?: number): Feature[];
```

- `resolveOverlappingPolities` — builds present-name/code sets; applies active rules; then applies `REGIME_NAME_PRIORITY` per code. Idempotent. Zero geometry math (name/code drops only).
- `filterEarlyModernRenderFeatures` / `filterEarlyModernAreaThreshold` — same predicates as the existing colonial-render functions, but gated on `isEarlyModernYear` (1600–1800). The decisive change: **uncoded basemap features are dropped through 1800** (sovereign states must be coded to survive).

### 2. Modify `scripts/geo/era-rules/colonial-render.ts`

Change the internal guards in `filterColonialEraRenderFeatures` and `filterColonialEraAreaThreshold` from `isColonialEraYear(year)` to `isEarlyModernYear(year)` (import from `./overlaps.js`). Update the module docstring. Existing tests stay green (`colonial-render.test.ts` only asserts years 1600 and 1900).

`scripts/geo/era-rules/colonial.ts` — no change required (it keeps `isColonialEraYear` semantics; the new early-modern window lives in `overlaps.ts`). If preferred, re-export `isEarlyModernYear` from `colonial.ts` for discoverability.

### 3. Modify `scripts/geo/world-borders.ts`

In `buildCliopatriaEraBorderFeatures`, replace the colonial-only branch with the early-modern window (rules run BEFORE the uncoded drop so rule triggers like `Tibet`/`Siam` are still visible):

```ts
let features = [...cliopatria, ...basemapMerged, ...basemapUncoded];
if (isEarlyModernYear(year)) {
  features = resolveOverlappingPolities(features, year);
  features = filterColonialEraRenderFeatures(features, year);   // now covers 1600–1800
  features = filterColonialEraAreaThreshold(features, year);
}
features = await applyNorthAmericaScenarios(features, year);
return features;
```

Add anchor years `1650, 1750, 1763, 1800` to `WORLD_BORDER_ANCHOR_YEARS` (guarantees canonical snapshots even if signature dedupe would skip them).

### 4. Region `nameCountryCode` additions (`scripts/geo/regions/*/index.ts`)

Code the sovereign states that the basemaps miss so they survive the uncoded drop (feeding both basemap + Cliopatria resolution via `resolveExplicitCountryCode`):

- `western-europe`: `'French Consulate': 'FR'`, `'French First Republic': 'FR'`, `'Kingdom of Sweden': 'SE'`.
- `southern-africa`: `'Cape Colony': 'ZA'`, `'British Cape Colony': 'ZA'`, `'Dutch Cape Colony': 'ZA'`.
- `oceania-pacific`: `'New South Wales': 'AU'`, `'New South Wales (UK)': 'AU'`, `'Van Diemen\'s Land': 'AU'`.
- `southeast-asia`: `'Siam': 'TH'`, `'Ayutthaya': 'TH'`, `'Vietnam': 'VN'`, `'Dai Viet': 'VN'`, `'Annam': 'VN'`.
- `south-asia`: `'Nepal': 'NP'`, `'Mughal Empire': 'IN'`, `'Rajputana': 'IN'`, `'Bengal': 'IN'`.
- `eastern-europe`: `'Habsburg Monarchy': 'AT'`, `'Polish-Lithuanian Commonwealth': 'PL'`, `'Poland-Lithuania': 'PL'`.

Leave `Tibet` uncoded (already in `HISTORICAL_POLITY_NO_ISO`) so it is dropped by the uncoded-basemap rule (part of the Qing realm). Never add names already in `HISTORICAL_POLITY_NO_ISO`.

### 5. Metadata corrections

**`src/lib/polity/government-eras.ts`**
- `FR`: insert `{ governmentType: 'republic', polityType: 'nation', fromYear: 1792, toYear: 1804 }` (First Republic incl. Consulate).
- `ZA`: prepend `{ governmentType: 'monarchy', polityType: 'colony', fromYear: 1652, toYear: 1851 }`.
- `AU`: add `{ governmentType: 'monarchy', polityType: 'colony', fromYear: 1788, toYear: 1900 }`.

**`src/lib/polity/flag-eras.ts`**
- `FR`: `[{ flagId: 'fr-kingdom', fromYear: 1600, toYear: 1791 }, { flagId: 'fr', fromYear: 1792 }]` (royal banner pre-Revolution; tricolor 1792+ → Consulate gets the correct tricolor). Reuses existing `fr-kingdom.svg`.
- `CN`: add `{ flagId: 'cn-ming', fromYear: 1368, toYear: 1643 }` (1600–1643 is Ming; currently shows PRC flag). Requires new `static/flags/cn-ming.svg` + `CUSTOM_FLAG_IDS` entry. If asset work is undesired, leave CN 1600–1643 as-is and note the known anachronism.
- Verify no regressions: `CA` keeps `fr-kingdom` 1534–1762 (unaffected); modern `FR` still `fr`.

**Leaders** (`src/lib/polity/leaders/*.ts` + `polity-overrides.ts`)
- `middle-east.ts`: `TR` sultans Mehmed III (1595–1603) → Selim III (1789–1807); `IR` Safavid gap Safi (1629–1642) → Soltan Hoseyn (1694–1722), Nader Shah (1736–1747), Karim Khan Zand (1751–1779).
- `south-asia.ts`: `IN` Mughal emperors Jahangir (1605–1627) → Shah Alam II (1759–1806).
- `china-taiwan-mongolia.ts`: `CN` Ming emperors Wanli/Taichang/Tianqi/Chongzhen (1600–1644).
- `nordics-baltics.ts` / `eastern-europe.ts`: Swedish monarchs (Gustavus Adolphus → Gustav III) and Polish-Lithuanian Commonwealth monarchs (1600–1795) if missing.
- `polity-overrides.ts`: optional `'French Consulate'` → Napoleon, First Consul (1799–1804).

### 6. Validation & tests

**New `scripts/validate-overlaps.ts` + package.json script** `data:overlaps` (`tsx scripts/validate-overlaps.ts`):
- Reads `static/data/borders/*.json` for years 1600–1800 via the manifest.
- bbox-prefiltered pairwise `intersect` (skip pairs whose bboxes don't overlap) — cheap O(n²) with ~374 features.
- Reports any pair whose intersection area > `max(15% of smaller feature area, 5_000 km²)` and not in a curated `KNOWN_TOLERABLE_OVERLAPS` set (sorted `name|name` pairs, e.g. genuine Ottoman↔Safavid Caucasus fringe).
- Also warns about **uncoded basemap features ≥ 25,000 km²** surviving in a snapshot (self-documenting audit of `nameCountryCode` gaps).
- Exit non-zero on violations.

**New `scripts/geo/era-rules/overlaps.test.ts`** (mirror `colonial-render.test.ts` style): drop-parent-when-child, drop-children-when-parent, unconditional drop by year range, regime priority pick, uncoded-basemap drop at 1800 but passthrough at 1880, area threshold at 1800, `isEarlyModernYear` boundaries.

---

## Verification

1. `npm run data:build:fast` — regenerates all 148 snapshots with the new rules.
2. `npm run data:overlaps` — expect zero violations; review the uncoded-basemap warning list and add any missing `nameCountryCode` entries; flip rule direction if a drop leaves a hole (Qing/Mughal cases).
3. `npm test` — existing + new unit tests.
4. `npm run data:validate` — schema/DB validation stays green.
5. Spot-check `static/data/borders/{1600,1650,1700,1715,1776,1783,1789,1800}.json`:
   - France = exactly one feature (FR, tricolor, republic / Napoleon as First Consul).
   - No Australian Aboriginal tribal slivers at 1800.
   - One DE block (constituents, no HRE overlay).
   - One IN block (Mughal Empire, no Rajputana/Bengal noise).
   - Qing + coded Korea/Siam/Vietnam/Nepal (tributaries retained as distinct coded states).
   - Cape Colony = single ZA feature.
   - No `Austrian Empire` before 1804.

## Risks & Mitigations

- **turf perf:** overlap *validation* uses bbox prefilter; the build-time fixer does zero geometry math. Any geometry diff is deferred to a possible Phase 2 (curated winner/loser pairs only).
- **Drop holes (e.g. Qing):** caught by the validator's pair report + warning list; direction flippable per case.
- **`curated` semantics:** only code verified sovereign regimes; use drop rules for ethnographic layers; never code names in `HISTORICAL_POLITY_NO_ISO`.
- **Same-code multi-polity codes (CN/DE/GB/IN/IT):** all must be covered by `OVERLAP_RESOLUTION_RULES`; the validator confirms none are missed.
- **Scope boundary:** 1801–1885 Cliopatria years keep current behavior (uncoded basemap passes through) — strictly 1600–1800 in this pass.
- **Flag/leader asset limits:** `cn-ming.svg` is the only new asset; everything else reuses existing assets.
