# Europe war overhaul — verification results

**Date:** 2026-08-03  
**Dev server:** http://localhost:5173/ (HTTP 200 confirmed)

## Browser automation status

**BLOCKED.** The `cursor-ide-browser` MCP server was not available in this agent session
(only `cursor-app-control` / `user-godot` remained after an intermittent drop). Tabs created
earlier vanished before navigation; subsequent calls returned
`MCP server does not exist: cursor-ide-browser`.

No Playwright scripts were used (per instructions). Live screenshots could not be captured.

Re-run live verification once `cursor-ide-browser` is enabled in Cursor.

## Code / data changes verified statically

### Data build + validate
- `npm run data:build:fast` — success (160 border snapshots, including `1941-06-22`)
- `npm run data:validate` — pass (19 wars, 2040 battles, 33 fronts)
- Unit tests: `warUtils`, `curated-wars`, `warStore` — 37/37 pass

### WW2 snapshot label eligibility (static, mirrors runtime filter)

| Snapshot | Scenario polities | All curated | All have flagId | Czechoslovakia present? | Bohemia/Moravia? |
|----------|-------------------|-------------|-----------------|-------------------------|------------------|
| 1939-09-01 | 10 | 10 | 10 | no | yes |
| 1940-06-22 | 11 | 11 | 11 | no | yes (+ Vichy) |
| 1941-06-22 | 16 | 16 | 16 | no | yes (Barbarossa+) |
| 1941-07-01 | 16 | 16 | 16 | no | yes |
| 1943-09-08 | 18 | 18 | 18 | no | yes (+ RSI/ITK) |
| 1944-08-01 | 23 | 23 | 23 | no | yes (W. Europe restored) |
| 1945-05-08 | 0 (post-scenario) | — | — | yes (CShapes) | no |

1939-09 sample leaders/flags after eligibility:
- German Reich — `de-ww2` — Führer Adolf Hitler
- Occupied Poland (General Government) — occupation annotation on DE — `pl`
- Soviet-occupied Poland — `su`
- Protectorate of Bohemia and Moravia — `cz-protectorate` — President Emil Hácha *(correct for protectorate; not stale “Czechoslovakia”)*
- Slovak Republic — `sk-ww2`
- UK / Spain / Portugal / Sweden / Ireland — flags + leaders present

### WW2 fronts
16 curated front entities wired into `entities.json` (Western, Eastern, Italian, North African).

## Checklist (live browser)

| # | Item | Result |
|---|------|--------|
| 1 | Enter WWII, zoom Europe | BLOCKED (no browser MCP) |
| 2 | WW2 date sweep screenshots | BLOCKED |
| 3 | WWI sweep | BLOCKED |
| 4 | Pre-1900 + Austro-Prussian 1866 | BLOCKED |
| 5 | Europe/world polygon & label quality | BLOCKED |
| 6 | War slider continuous drag | BLOCKED |
| 7 | Global 1600–2026 scrub | BLOCKED |
| 8 | Console errors via CDP | BLOCKED |

## Screenshots

None captured this session. Directory: `.verification/europe-war-overhaul/`

## Remaining known issues
- Live visual confirmation still required when browser MCP is available.
- Snapshot quality audit still reports many non-European `missing_flagId` / `label_outside` (pre-existing; not hard failures).
- Iceland may be absent from 1938 basemap neutrals when geometry is missing.
- Western Poland remains merged into DE geometry (by design); legibility is via occupation annotation labels, not a separate fill polygon.
