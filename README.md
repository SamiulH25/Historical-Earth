# Historical Earth

**Explore the world through time** — a Google Earth–style web globe where you scrub history, watch borders shift, and click countries, cities, and events to learn what the world looked like and who led it.

<p align="center">
  <img src="docs/images/hero-architecture.png" alt="Historical Earth — globe, timeline, and detail cards" width="900" />
</p>

<p align="center">
  <a href="#quick-start">Quick start</a> ·
  <a href="#how-it-works">How it works</a> ·
  <a href="#screenshots">Screenshots</a> ·
  <a href="#data-pipeline">Data pipeline</a> ·
  <a href="#architecture">Architecture</a> ·
  <a href="docs/VISION.md">Vision</a>
</p>

---

## What is this?

Historical Earth combines:

| Layer | What you get |
|-------|----------------|
| **Globe** | MapLibre GL 3D globe with satellite imagery |
| **Borders** | Historical polity polygons from 1600 → today (~239 countries/territories in modern snapshots) |
| **Time** | Adaptive timeline — yearly stepping by default, finer near wars and crises |
| **Interaction** | Click a country for a detail card with **flag, government, leader, and summary** |
| **Events** | Curated cities, battles, and milestones as map pins (North America–heavy in v1) |

The goal is discovery, not homework: pan the globe, pick a year, click what interests you.

---

## Screenshots

### World view

Scrub the timeline at the bottom; the map updates to the nearest border snapshot. Labels and flags appear as you zoom in.

<p align="center">
  <img src="docs/images/screenshot-globe-world.png" alt="Globe view with timeline at 1945" width="800" />
  <br />
  <em>Illustration — representative UI layout. See <code>docs/images/screenshot-globe-live.png</code> for a capture from a local build when available.</em>
</p>

### Country detail card

Click open land (not on an event dot or trade route) to open a **Rich Card** with the polity flag as the hero image.

<p align="center">
  <img src="docs/images/screenshot-country-card-real.png" alt="Rich card for Anguilla with flag and leader" width="360" />
  &nbsp;&nbsp;
  <img src="docs/images/screenshot-rich-card.png" alt="Rich card layout illustration" width="280" />
</p>

### Data & architecture

<p align="center">
  <img src="docs/images/architecture-pipeline.png" alt="Build pipeline from basemaps to MapLibre globe" width="800" />
</p>

---

## Quick start

### Prerequisites

- **Node.js** 20+
- **npm** 10+

### Run locally

```bash
git clone https://github.com/SamiulH25/Historical-Earth.git
cd Historical-Earth
npm install
npm run dev
```

Open [http://localhost:5173](http://localhost:5173). The globe loads border data from `static/data/historical-earth.db` (~73 MB).

### Production build

```bash
npm run build
npm run preview
```

### Rebuild map data (optional)

Border GeoJSON and the SQLite bundle are **pre-built** in `static/data/`. To regenerate after editing scripts or regional curation:

```bash
# Fast — skips Wikidata enrichment (~5 min)
npm run data:build:fast

# Full — includes Wikidata coordinate enrichment
npm run data:build

npm run data:validate
```

---

## How it works

### 1. Scrub time

The timeline uses **adaptive granularity**:

- **World rules** — e.g. WWI/WWII use ~30-day steps globally
- **Regional rules** — e.g. US Civil War (monthly), Partition of India (weekly), Cuban Missile Crisis (daily) when that region is active

Outside curated windows, time steps **one year** per tick (1600 → 2026).

### 2. Borders update

For any date, the app loads the latest **border snapshot** on or before that date. Snapshots are built from:

1. **[historical-basemaps](https://github.com/aourednik/historical-basemaps)** — world cultural boundaries (1600+)
2. **[Natural Earth](https://www.naturalearthdata.com/)** — modern coastlines and country shapes (1900+ supplement)
3. **Scenario overrides** — e.g. Union vs. Confederacy (1861–1865), Mexican–American War

### 3. Click to learn

Pick priority when you click:

1. Event dots (within ~14 px)
2. Trade routes (within ~10 px)
3. Country / conflict fill
4. Map label

The **Rich Card** shows government type, leader (from curated terms by year), and a flag from [flagcdn](https://flagcdn.com/) or custom assets (`/flags/`).

### 4. Labels & flags

Country labels use **zoom tiers** — major powers (US, CN, DE, …) appear first; Caribbean microstates unlock when zoomed in. Each label can show the flag above the name on the map plane.

---

## Regional curation (20 sub-regions)

World coverage is split into **sub-regional bundles** (not whole continents), each with:

- Historical name → ISO code mappings for basemap polities
- Label anchor coordinates
- Border snapshot anchor years
- Leader terms (where curated)
- Government / polity metadata
- Timeline granularity rules

| Region ID | Coverage |
|-----------|----------|
| `us-canada` | United States, Canada, Greenland |
| `caribbean-central-america` | Mexico, Central America, Caribbean |
| `brazil` | Brazil |
| `andean-southern-cone` | Andes & Southern Cone |
| `south-america-north` | Colombia, Venezuela, Guianas |
| `british-isles` | UK, Ireland, crown dependencies |
| `western-europe` | France, Germany, Italy, Iberia, Benelux, Alps |
| `nordics-baltics` | Scandinavia & Baltics |
| `eastern-europe` | Balkans, Poland, Ukraine, Belarus, … |
| `russia-caucasus` | Russia & Caucasus |
| `middle-east` | Levant, Arabia, Iran, Turkey, Cyprus |
| `north-africa` | Maghreb & Egypt |
| `west-africa` | West Africa |
| `east-africa-horn` | Horn & East Africa |
| `southern-africa` | Southern & Central Africa |
| `south-asia` | India, Pakistan, Bangladesh, … |
| `china-taiwan-mongolia` | China, Taiwan, Mongolia, HK, MO |
| `japan-korea` | Japan, ROK, DPRK |
| `southeast-asia` | ASEAN + Timor-Leste |
| `oceania-pacific` | Australia, NZ, Pacific islands |

Bundles live under `scripts/geo/regions/<id>/` and merge at build time.

---

## Architecture

```mermaid
flowchart LR
  subgraph sources [Data sources]
    HB[historical-basemaps]
    NE[Natural Earth 50m]
    WD[Wikidata / Wikipedia]
  end

  subgraph build [Build pipeline]
    REG[20 regional bundles]
    WB[world-borders.ts]
    DB[(historical-earth.db)]
    JSON[JSON snapshots]
  end

  subgraph runtime [Browser runtime]
    SK[SvelteKit app]
    ML[MapLibre globe]
    TIME[Time engine + granularity]
    PICK[Pick controller → RichCard]
  end

  HB --> WB
  NE --> WB
  REG --> WB
  WB --> JSON
  WB --> DB
  WD --> JSON
  DB --> SK
  SK --> ML
  SK --> TIME
  ML --> PICK
```

### Key directories

```
Historical-Earth/
├── src/
│   ├── lib/
│   │   ├── components/     # GlobeViewer, TimelineUI, RichCard, …
│   │   ├── layers/         # Borders, entities, trade routes
│   │   ├── maplibre/       # Map setup, labels, picking
│   │   ├── polity/         # Leaders, flags, display names
│   │   ├── regions/        # Region registry (bbox, camera)
│   │   ├── time/           # Granularity + time engine
│   │   └── data/           # SQLite store (sql.js)
│   └── routes/             # App shell
├── scripts/
│   ├── geo/                # Border build, regional curation
│   └── build-data.ts       # Manifest + DB writer
├── static/data/            # Shipped dataset (borders, entities, DB)
└── docs/                   # Vision, requirements, images
```

### Module boundaries

Parallel development phases are documented in [`AGENTS.md`](AGENTS.md) (globe scaffold, time system, data pipeline, interaction layers).

---

## Data pipeline

| Output | Description |
|--------|-------------|
| `static/data/borders/<YYYY-MM-DD>.json` | GeoJSON border snapshots (anchor years + detected changes; Civil War uses sub-year dates) |
| `static/data/historical-earth.db` | SQLite: borders, entities, granularity rules |
| `static/data/entities.json` | Cities, events, conflicts |
| `static/data/granularity.json` | 116+ timeline step rules |
| `static/data/manifest.json` | Dataset version, sources, file index |

**Licenses:** Wikidata (CC0), Wikipedia (CC BY-SA), historical-basemaps (CC BY 4.0), Natural Earth (public domain). See [`docs/DATA_SOURCES.md`](docs/DATA_SOURCES.md).

---

## Development

```bash
npm run check      # TypeScript + Svelte
npm run test       # Vitest unit tests
npm run data:validate
```

### Environment

Copy `.env.example` if you add API keys for Wikidata-heavy builds (optional for `data:build:fast`).

---

## Roadmap

- [ ] Region picker UI (frame camera + regional timeline rules)
- [ ] Global events & cities beyond North America sample set
- [ ] Label performance tuning at world zoom
- [ ] More scenario overrides (WWII partitions, 1947 India, USSR dissolution)
- [ ] Optional [cgit](https://git.zx2c4.com/cgit/) or GitHub Pages deploy

---

## Contributing

1. Pick a **region bundle** under `scripts/geo/regions/` or a phase in `AGENTS.md`
2. Keep changes inside your module boundary
3. Run `npm run check` and `npm run test`
4. Rebuild data if you touch borders or curation: `npm run data:build:fast`

---

## License

[MIT](LICENSE) — code. **Data** carries upstream licenses listed in `static/data/manifest.json`.

---

<p align="center">
  <sub>Built with SvelteKit · MapLibre GL · historical-basemaps · Natural Earth</sub>
</p>
