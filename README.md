# Търся / Tarsya

A marketplace for **car, truck, tractor and machinery parts** where buyers post what they
need (**Търся / Wanted**) and sellers post what they have (**Продавам / For sale**), and
each side is matched to the other. Bulgarian and English, prices in EUR, built for mobile and desktop.

## Run it

```bash
./start.sh            # builds if needed, then serves on http://localhost:3000
npm run dev           # development mode with hot reload
npm run seed          # reset the database to the demo data
```

**Demo account:** `demo@tarsya.bg` / `demo1234`. You can also use the **"Влез с демо профил"**
button on the login page. The other seeded accounts (e.g. `avtomorga@tarsya.bg`, `agro@tarsya.bg`,
`georgi@tarsya.bg`) use the same password.

To stop the server: press `Ctrl+C` in its terminal, or run `pkill -f "next start"`.

## What's inside

| Area | Where |
| --- | --- |
| Pages (Next.js 16 App Router, server components + server actions) | `src/app/` |
| Smart search: Latin↔Cyrillic, Bulgarian stemming, BG↔EN synonyms, typo tolerance, query understanding | `src/lib/search/` |
| Two-sided matching (wanted ↔ for sale) | `findMatches` in `src/lib/search/score.ts` |
| Vehicle data (makes, models, generations, cities) | `src/data/vehicles.ts` |
| Translations | `src/i18n/dictionaries.ts` |
| Database (built-in `node:sqlite`, file at `data/tarsya.db`) | `src/lib/db.ts`, `src/lib/schema.ts`, `src/lib/repo.ts` |
| Demo data | `src/lib/seed.ts` |
| Accounts (bcrypt + signed cookie) | `src/lib/auth.ts` |

Uploaded photos are stored in `data/uploads/`. Requires Node 22.13+ (uses `node:sqlite`).

## Tests

```bash
npm test              # unit tests + search-quality tests on the demo data
npm run typecheck && npm run lint
```

## For developers and agents

See [HANDOFF.md](HANDOFF.md) for the architecture, file map and gotchas.
