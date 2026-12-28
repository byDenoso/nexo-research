# NEXO Research Institute

Public scientific portal of NEXO, Nature, Exploration & Origins. Independent research in astronomy, astrophysics and cosmology, founded and directed by Dener Pereira (Barra Mansa, Brazil). Official site: [nexoresearch.org](https://nexoresearch.org/), in [Portuguese](https://nexoresearch.org/pt) and [English](https://nexoresearch.org/en).

Next.js (App Router, React Server Components), TypeScript strict, Tailwind CSS 4, MDX, KaTeX, Zod, Vitest, Playwright. Static generation for every page.

## What the site shows

| Route | Content |
|---|---|
| `/` | Selectable sky atlas and dated astrophysics findings |
| `/campaigns`, `/campaigns/[campaign]` | Study questions, reference fields, findings and source links |
| `/research` | Research lines with their projects and public results |
| `/results`, `/results/[slug]` | Public test summaries with status, provenance and key figures |
| `/projects` | Research programmes |
| `/methods` | Methodology and reproducibility (MDX, equations in KaTeX) |
| `/data` | Weekly aggregate CSV and JSON, public catalogue snapshot and cited data sets |
| `/code` | Public repositories |
| `/updates` | Public records by update date |
| `/about`, `/contact` | Researcher and collaboration |

## Data flow

```
Tower public manifest (ATLAS_PUBLIC_V1)
        │  scripts/sync-tower.mjs   validates, refuses older or shrinking snapshots
        ▼
data/source/atlas-public.json        last validated public snapshot (committed)
        │  scripts/build-data.mjs   Zod validation + data/curated/*
        ▼
data/generated/manifest.json         NEXO_RESEARCH_MANIFEST_V1 (built, not committed)
        ▼
static pages
```

The browser never calls the Tower. If the Tower is unavailable the site keeps the last committed snapshot.

### Weekly campaign findings

The home page, catalogue, research overview, data page and individual campaigns share a
dated set of aggregate observations. The data build generates the CSV from the dated JSON. See [the editorial procedure](docs/EDITORIAL.md#weekly-campaigns).
Campaign figures do not increment the count of published catalogue records.

### Scientific status

Statuses are `CANDIDATE`, `TESTING`, `VALIDATED`, `REFUTED` and `PUBLISHED`. A record that comes from the Tower is always `CANDIDATE`. The only way to change a status is an entry in `data/curated/approvals.json`, which is validated against the Tower records (unknown identifiers fail the build). See `docs/EDITORIAL.md`.

### What is curated by hand

- `data/curated/approvals.json`: status, dataset, data version, model, statistical method, parameters, references, code and plain-language text per result.
- `data/curated/publications.json`: only works cleared for public display (`publicAuthorized: true`). DOI and arXiv identifiers are format-checked; nothing is generated.
- `data/curated/projects.json`, `data/curated/profile.json` (ORCID, contact e-mail, profile URL and repositories stay empty until the researcher provides them).

## Commands

```bash
npm ci
npm run data:build   # generate the manifest and search index before development
npm run dev          # development server
npm run check        # data build, typecheck, unit tests and private-material scan
npm run build        # data, social cards and production build
npm run test:e2e     # Playwright (use PW_CHANNEL=chrome to use an installed Chrome)
npm run data:sync    # refresh the snapshot (CI builds it from the public Pantheon repository)
```

The public index at /records/index.json lists localized URLs, SHA-256 checksums and available reproduction links for each record. Source dates and analysis dates are distinct. Missing dates stay null. The record files, index and cards are generated, so they do not belong in version control.

## Environment

| Variable | Use | Default |
|---|---|---|
| `NEXT_PUBLIC_SITE_URL` | canonical URLs, sitemap, hreflang | `https://nexoresearch.org` |
| `TOWER_PUBLIC_URL` | source for `data:sync` | `https://bydenoso.github.io/Pantheon/atlas-public.json` (unavailable until a new feed is set) |

No secret is needed to build or run this site. See `docs/DEPLOY.md` and `docs/SECURITY.md`.
