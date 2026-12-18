# STAY AWAKE

Interactive 3D portfolio hub and games: https://stayawake.ca/ (https://kitten-weed.github.io/)
itch.io: https://kittenweed.itch.io/

## Local development

Serve the repository root with `npm run serve` (http://127.0.0.1:4173/). The hub is at `/`; apps live at `/apps/r4tmaker/`, `/apps/ratrng/`, `/apps/br3w/`, `/apps/f4ll/`, `/apps/b3ll/` and `/apps/st0mp/`.

Checks (Node 22+):

```bash
npm run check       # syntax + single-source consistency
npm test            # unit tests
npm run smoke       # headless Chrome regression (set CHROME_BIN if needed)
npm run verify      # all three
```

`npm run build:rat-doll` regenerates `apps/shared/rat-doll.js` from the R4TMAKER engine sources. `scripts/build-st0mp-data.mjs` rebuilds `apps/st0mp/data/atlas.json` from `data/polyfork-index.json`.

GitHub Pages deploys from `main` with the legacy Pages builder (no Actions workflow).
