# Documentation images

Images used in the [README](../README.md) and project docs.

| File | Type | Description |
|------|------|-------------|
| `hero-architecture.png` | AI illustration | Hero banner — globe + UI callouts |
| `architecture-pipeline.png` | AI diagram | Build pipeline flow |
| `screenshot-globe-world.png` | AI mockup | World view with timeline |
| `screenshot-rich-card.png` | AI mockup | Detail card layout |
| `screenshot-country-card-real.png` | **App capture** | Actual Rich Card from dev build (Anguilla) |
| `screenshot-globe-live.png` | App capture | Full globe (generate with Playwright — see below) |

## Capturing live screenshots

With the dev server running (`npm run dev`):

```bash
npx playwright install chromium
node scripts/capture-screenshots.mjs
```

Outputs land in this folder for README updates.
