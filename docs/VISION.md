# Historical Earth — Vision Document

**Status:** Draft v1  
**Last updated:** July 30, 2026

---

## 1. One-Line Summary

Historical Earth is a Google Earth–style web experience where users explore a 3D globe, scrub through time at human-scale granularity, and click places, borders, and events to learn how North America—and eventually the world—was shaped by shifting polities, cities, conflicts, and neighbor relationships.

---

## 2. The Problem

History is taught and consumed as disconnected facts: dates, names, and static maps. Real historical change is **spatial**, **relational**, and **incremental**. Empires do not appear in a slide; borders creep. Cities rise and fall in importance. Nations fight, trade, and ally in patterns that only make sense when you see them on a map *at the right moment in time*.

Existing tools split the experience:

- **Google Earth** excels at spatial exploration but has almost no historical depth.
- **Encyclopedias and timelines** excel at facts but lack spatial context and smooth temporal navigation.
- **Historical atlas projects** often jump between coarse eras rather than letting users feel density of change.

There is no mainstream product that combines **familiar globe navigation**, **slow adaptive time travel**, and **click-to-learn richness** for a general audience.

---

## 3. Vision Statement

**Give anyone the ability to stand above the Earth, choose a moment in time, and understand what existed, who controlled what, why it mattered, and how it connected to everything around it.**

The experience should feel like discovery—not homework. Users land on a world they recognize (modern Earth), then move backward or forward through time and watch the map breathe: borders shift, routes appear, conflicts flare, and cities reveal their stories.

---

## 4. Core Experience Pillars

### 4.1 Spatial First

The globe is the interface. Countries, cities, borders, rivers, trade corridors, and conflict regions are visible, clickable, and legible. Navigation (pan, zoom, rotate) should feel as natural as Google Earth.

### 4.2 Time as the Hero Feature

Time progression is **not** vast era jumps. History is dense; change is often gradual. The product’s defining mechanic is **slow, adaptive scrubbing through time**:

- Granularity adapts by era and region (e.g., finer steps near wars and political ruptures, broader steps in quieter periods).
- Users can scrub smoothly, step discretely, play/pause auto-advance, and control playback speed.
- When scrubbing: smooth interpolation where possible. When playing: stepped changes at each time increment.

### 4.3 Click to Understand

Every meaningful entity on the map is a doorway to context:

- Cities, conflict regions, borders, trade routes, strategic geography, historical events, and leaders tied to places.
- Clicks surface **rich cards**: concise narrative, dates, images or historical maps—not walls of text by default.

### 4.4 Relationships, Not Isolated States

History is interaction. The map should show how polities related to neighbors—wars, treaties, trade, influence—through **visual cues on the globe** (routes, arrows, overlays) plus **detail on click**, not only prose buried in articles.

### 4.5 Cities as Historical Lens

Cities are not dots on a map; they are engines of national and regional history. Clicking a city reveals its role in trade, politics, culture, and conflict within its country and across borders.

### 4.6 Period-Adaptive Aesthetics

Visual style evolves with the era: realistic terrain as the base, with **stylized political overlays** that feel appropriate to the period being viewed. The globe stays readable; overlays carry historical character without sacrificing clarity.

---

## 5. Audience

**Primary:** General public—curious explorers, students, casual history readers. No specialist knowledge required.

**Design implication:** Accessible language, strong visuals, discoverable interactions. Depth available on demand (expand cards, follow links) but never required to enjoy the core loop.

**Later audiences:** Educators (lesson hooks, curated paths), enthusiasts (deeper sourcing, finer granularity).

---

## 6. Long-Term Product (Beyond v1)

| Dimension | Long-term target |
|-----------|------------------|
| Geography | Full world |
| Time depth | Deep history with adaptive granularity per region/era |
| Click targets | Full set: cities, conflicts, borders, routes, geography, events, leaders |
| Interactions | Animated events, relationship panels, curated journeys |
| Languages | Multilingual |
| Accounts | Optional—favorites, bookmarks, saved timelines |
| Data | Wikidata + curated narrative + verified historical GIS |
| Monetization | Donation-supported; core experience free |

v1 deliberately narrows scope to prove the core loop before expanding.

---

## 7. v1 Focus (Proof of Concept)

**Region:** North America (United States, Canada, Mexico, Caribbean)  
**Era:** 2000–today (21st century)  
**Entry:** Modern Earth on load—familiar borders, explore backward and forward within the slice  
**Platform:** Responsive web (desktop-first interaction model, usable on mobile)  
**Search:** None—pure exploration  
**Accounts:** None  

v1 succeeds if a user can:

1. Orient on the globe and recognize North America today.
2. Scrub/play through 2000–today and see meaningful border or polity changes where they exist.
3. Click cities, regions, and points of interest and receive useful rich cards.
4. See at least some neighbor interactions visually on the map.
5. Feel that time navigation is the product—not a sidebar feature.

---

## 8. What We Are Not Building (v1)

- Full global coverage or deep ancient/medieval history
- User accounts, bookmarks, or social features
- Search or place lookup
- Offline mode
- Encyclopedia-length articles as the default click experience
- Monetization beyond a donation path (can be added lightly later)

---

## 9. Success Metrics (Qualitative → Quantitative)

**Qualitative (v1):**

- “I could see how things changed over time” (time mechanic works)
- “I understood something I didn’t know from the map” (click-to-learn works)
- “It felt like exploring, not reading a textbook” (tone works)

**Quantitative (post-launch):**

- Session length and return rate
- Time scrubber engagement (interactions per session)
- Click-through rate on map entities
- Donation conversion (once enabled)

---

## 10. Branding

**Working title:** Historical Earth  
**Public name:** Undecided—evaluate after v1 prototype for clarity and discoverability.

---

## 11. Guiding Principles for All Future Work

1. **The map is the UI**—never bury the globe behind chrome.
2. **Time density matters**—prefer slow, adaptive progression over era cards.
3. **Facts need place and date**—every card anchors to where and when.
4. **Show relationships**—neighbors, routes, and conflicts on the map, not only in text.
5. **Curated quality over raw volume**—especially for narrative; datasets for geometry.
6. **Expand scope only when the core loop is solid**—region and era before world and millennia.
