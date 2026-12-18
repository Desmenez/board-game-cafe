# Kingdomino shared data

- **Source of truth:** `data/dominoes.json` (domino numbers, terrains, crowns, exact Cloudinary URLs).
- **Runtime mirror:** `data/dominoes-data.ts` — generated for Node ESM (JSON import attributes are awkward with this package’s `tsc` target).

After editing the JSON:

```bash
pnpm --filter shared sync:kingdomino-dominoes
pnpm --filter shared build
```

Data integrity: `packages/server/test/kingdomino-dominoes-data.test.ts` asserts the JSON and the TS mirror are deeply equal (and that totals stay 96 squares / 39 crowns).
