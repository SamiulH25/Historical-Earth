# Historical Earth — Requirements Document

**Status:** Draft v1  
**Last updated:** July 30, 2026  
**Companion:** [VISION.md](./VISION.md), [IMPLEMENTATION.md](./IMPLEMENTATION.md)

---

## 1. Scope Summary

| Item | v1 Requirement |
|------|----------------|
| Region | North America: US, Canada, Mexico, Caribbean |
| Time range | 2000-01-01 through present (rolling “today”) |
| Default view | Modern Earth (current borders) on first load |
| Platform | Responsive web application |
| Auth | None |
| Search | None |
| Languages | English only |
| Offline | None |

---

## 2. Functional Requirements

### 2.1 Globe & Map Display

| ID | Requirement | Priority |
|----|-------------|----------|
| FR-MAP-01 | Display an interactive 3D globe with pan, zoom, and rotate comparable to Google Earth. | Must |
| FR-MAP-02 | Show political boundaries for North American polities within the v1 time range. | Must |
| FR-MAP-03 | Display major cities as clickable markers or regions. | Must |
| FR-MAP-04 | Support stylized political overlays on realistic terrain/base imagery. | Must |
| FR-MAP-05 | Visual style of overlays may adapt by period within 2000–today (period-adaptive aesthetic). | Should |
| FR-MAP-06 | Render at usable frame rates on mid-range desktop hardware and acceptable performance on mobile. | Must |
| FR-MAP-07 | Fullscreen globe layout with minimal persistent chrome. | Must |

### 2.2 Time Navigation

| ID | Requirement | Priority |
|----|-------------|----------|
| FR-TIME-01 | Provide a timeline scrubber to jump to any date within 2000–today. | Must |
| FR-TIME-02 | Provide step forward/back controls at the current adaptive granularity. | Must |
| FR-TIME-03 | Provide play/pause to auto-advance time. | Must |
| FR-TIME-04 | Provide user-adjustable playback speed. | Must |
| FR-TIME-05 | Adaptive granularity: time step fineness varies by era/region (e.g., finer near major conflicts or political change). | Must |
| FR-TIME-06 | Scrubbing: smooth visual transition where geometry/interpolation allows. | Must |
| FR-TIME-07 | Playback: discrete stepped updates at each time increment. | Must |
| FR-TIME-08 | Display the active date prominently (always visible during time navigation). | Must |
| FR-TIME-09 | Boundary and overlay state must reflect the active date accurately per sourced data. | Must |

### 2.3 Click Interactions & Content

| ID | Requirement | Priority |
|----|-------------|----------|
| FR-CLICK-01 | Cities are clickable and open a rich content card. | Must |
| FR-CLICK-02 | Conflict regions / areas of significance are clickable. | Must |
| FR-CLICK-03 | Borders / polity boundaries are clickable (identify polity, show facts). | Should |
| FR-CLICK-04 | Trade routes and corridors are clickable where data exists. | Should |
| FR-CLICK-05 | Strategic geography (rivers, key terrain) clickable where curated. | Could |
| FR-CLICK-06 | Historical events (battles, treaties, etc.) clickable where curated. | Should |
| FR-CLICK-07 | Leaders/figures tied to a location clickable where curated. | Could |
| FR-CLICK-08 | Rich cards include: title, date context, short narrative, and optional image/map. | Must |
| FR-CLICK-09 | Cards anchor content to active map date or explicit event date. | Must |
| FR-CLICK-10 | Dismiss cards without losing globe orientation or date. | Must |

### 2.4 Neighbor & Relational History

| ID | Requirement | Priority |
|----|-------------|----------|
| FR-REL-01 | Show visual indicators on the map for neighbor interactions (trade routes, conflict zones, alliance/influence where modeled). | Must |
| FR-REL-02 | Clicking relational features opens rich cards with interaction detail. | Must |
| FR-REL-03 | City cards should reference national/regional role where data exists. | Should |
| FR-REL-04 | Polity cards should reference neighbor relationships where data exists. | Should |

### 2.5 Data & Content

| ID | Requirement | Priority |
|----|-------------|----------|
| FR-DATA-01 | Primary structured data source: Wikidata (entities, dates, relationships). | Must |
| FR-DATA-02 | Border/geometry data from Wikidata-compatible or supplemental GIS datasets. | Must |
| FR-DATA-03 | Narrative text may be curated or derived from Wikidata with editorial review for v1 quality. | Must |
| FR-DATA-04 | All displayed facts must cite source (Wikidata entity/link minimum). | Should |
| FR-DATA-05 | Content pipeline supports adding entities without redeploying entire globe logic. | Should |

### 2.6 Donations (Light v1)

| ID | Requirement | Priority |
|----|-------------|----------|
| FR-DON-01 | Optional unobtrusive link/button to support the project (donation platform TBD). | Could |
| FR-DON-02 | Donation UI must not obstruct globe or timeline. | Could |

---

## 3. Non-Functional Requirements

### 3.1 Performance

| ID | Requirement | Priority |
|----|-------------|----------|
| NFR-PERF-01 | Initial globe load target: under 5 seconds on typical broadband (excluding first-time tile cache). | Should |
| NFR-PERF-02 | Time scrub response: visual update within 200ms for cached geometry where possible. | Should |
| NFR-PERF-03 | Bundle and tile strategy to limit mobile data use. | Should |

### 3.2 Responsiveness & Accessibility

| ID | Requirement | Priority |
|----|-------------|----------|
| NFR-UI-01 | Layout works on desktop (1280px+) and mobile (375px+) widths. | Must |
| NFR-UI-02 | Touch gestures: pan/zoom on mobile; timeline usable via touch. | Must |
| NFR-UI-03 | Keyboard-accessible timeline and card dismiss (WCAG-oriented baseline). | Should |
| NFR-UI-04 | Text in cards meets minimum contrast on overlay panels. | Must |

### 3.3 Reliability & Maintainability

| ID | Requirement | Priority |
|----|-------------|----------|
| NFR-OPS-01 | Static or edge-deployable frontend; no required user auth backend for v1. | Must |
| NFR-OPS-02 | Data build pipeline documented and repeatable (regenerate from Wikidata/GIS). | Must |
| NFR-OPS-03 | Environment config for optional API keys (not committed to repo). Basemap uses Esri World Imagery tiles (no token required). | Must |

### 3.4 Legal & Attribution

| ID | Requirement | Priority |
|----|-------------|----------|
| NFR-LEGAL-01 | Attribute Wikidata, imagery providers, and border data sources in UI/footer. | Must |
| NFR-LEGAL-02 | Respect Wikidata and third-party license terms. | Must |

---

## 4. User Stories (v1)

### Explorer

1. **As a** first-time visitor, **I want** to see today’s North America on a globe **so that** I have a familiar starting point.
2. **As a** user, **I want** to scrub time backward to 2000 **so that** I can see how borders and situations changed in the 21st century.
3. **As a** user, **I want** to play time forward at adjustable speed **so that** I can watch change unfold without manual scrubbing.
4. **As a** user, **I want** to click a city **so that** I learn why it mattered at the date I’m viewing.

### Learner

5. **As a** user, **I want** rich cards with dates and images **so that** facts feel concrete and memorable.
6. **As a** user, **I want** to see trade or conflict visually on the map **so that** neighbor relationships are obvious before I read text.

### Mobile user

7. **As a** mobile user, **I want** to pan/zoom the globe and use the timeline **so that** I can explore on a phone.

---

## 5. Out of Scope (v1)

- Global coverage outside North America focus
- Time ranges before 2000
- User accounts, login, saved sessions
- Search (places, events, people)
- Offline/cache mode
- Multilingual UI
- Full encyclopedia articles as default UX
- User-generated content or editing
- Native desktop/mobile apps
- AI-generated facts without human verification

---

## 6. Acceptance Criteria (v1 Release)

- [ ] Globe loads and navigates smoothly on desktop and mobile.
- [ ] Active date is always visible; range clamped to 2000–today.
- [ ] All four time controls work: scrubber, step, play/pause, speed.
- [ ] Adaptive granularity demonstrable (at least two regimes, e.g., coarse default + fine during curated conflict window).
- [ ] Borders/overlays update correctly for at least 3 distinct dates in the period.
- [ ] Minimum 20 clickable cities with rich cards.
- [ ] Minimum 5 conflict/significance regions with cards.
- [ ] Minimum 3 relational visuals (routes, conflict overlays, etc.) with click detail.
- [ ] Wikidata (or documented derivative) cited on cards.
- [ ] No login required; site usable end-to-end in a fresh browser session.

---

## 7. Future Requirements (Post-v1 Backlog)

| Area | Requirement |
|------|-------------|
| Geography | Expand regions; eventual full world |
| Time | Earlier eras; stronger adaptive granularity engine |
| Search | Place, event, and people search with date context |
| Accounts | Optional login; favorites and saved timelines |
| i18n | Spanish (Americas), then additional languages |
| Offline | Service worker + cached tiles and data packs |
| Education | Curated “journeys” and educator mode |
| Data | Mixed pipeline: datasets for geometry, manual curation for narrative quality |
| Branding | Final public name and identity |

---

## 8. Dependencies & Assumptions

**Assumptions:**

- Wikidata coverage for North America 2000–today is sufficient for a credible v1 with selective curation.
- Esri World Imagery (or equivalent raster tiles) is available under acceptable terms for a donation-funded project.
- Border changes in North America 2000–today are limited but non-zero (e.g., status changes, overseas territories, administrative shifts, conflict-related control)—enough to demonstrate the time mechanic.

**Dependencies:**

- MapLibre GL JS (globe projection) and static hosting
- Wikidata Query Service or preprocessed Wikidata extracts
- Supplemental GeoJSON/vector border datasets where Wikidata geometry is incomplete
- CDN/static hosting (e.g., Cloudflare Pages, Vercel, Netlify)

---

## 9. Open Questions

| Question | Notes |
|----------|-------|
| Public product name | Historical Earth vs. alternative |
| Donation platform | Ko-fi, GitHub Sponsors, Open Collective, etc. |
| Minimum city/event set for v1 launch | Curatorial decision |
| Adaptive granularity rules | Document per-region/era tables in implementation phase |
| Border interpolation strategy | Topological changes vs. simple crossfade |
