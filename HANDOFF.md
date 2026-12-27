# Handoff: Търся / Tarsya

This file is for the next agent working on this repo. It covers what the product is, where things live, how the main pieces work, and what will trip you up.

## Product in one paragraph

Tarsya ("Търся" = "I'm looking for") is a marketplace for **car, van, truck, motorcycle, tractor, combine and construction-machinery parts** in Bulgaria. It works like eBay in reverse: buyers post what they need (**WANTED / "Търся"**) and sellers send offers. Sellers can also post normal **FOR_SALE / "Продавам"** listings, and every listing page shows matching listings from the other side.

Decisions the owner has made:

- **Languages:** Bulgarian (default) and English, switched by a toggle.
- **Currency:** EUR only. Do not add BGN/leva; the owner asked for it to be removed.
- **Theme:** the site is black (dark only). The owner asked for this.
- **Layout:** must work on mobile and desktop.
- **Out of scope for now:** community/forum ("Reddit-like") features, which were explicitly dropped, and GDPR/EU compliance work ("American style" for now).
- **Accounts:** there is a demo account with sample data.

## Run it

```bash
npm install
./start.sh            # builds if sources changed, then serves on http://0.0.0.0:3000
npm run dev           # dev server with hot reload (port 3000 by default)
npm run seed          # wipe data/ and re-seed the demo data
npm test              # vitest: unit tests + search-quality tests (40 tests)
npm run typecheck     # tsc --noEmit
npm run lint          # eslint
```

- Demo login: `demo@tarsya.bg` / `demo1234`, or use the "Влез с демо профил" button on `/login`.
- Other seeded users (all with password `demo1234`): `avtomorga@`, `agro@`, `trucks@`, `georgi@`, `maria@`, `euro@` at `tarsya.bg`.
- Stop the server with `pkill -f "next start"`. The log is in `data/server.log` when the server was started with `nohup ./start.sh > data/server.log`.
- Requires **Node ≥ 22.13**, because the app uses the built-in `node:sqlite`. It was developed on Node 26.

## Stack

| Concern | Choice |
| --- | --- |
| Framework | **Next.js 16.5** App Router, React 19, TypeScript, Turbopack |
| Styling | Tailwind CSS v4 (CSS-first config in `src/app/globals.css`), `lucide-react` icons |
| Database | Built-in **`node:sqlite`** (`DatabaseSync`), file `data/tarsya.db`, created and seeded on first request |
| Auth | `bcryptjs` password hashes + HS256 JWT in an httpOnly `session` cookie (`jose`); the secret is in `data/session.key` |
| i18n | Hand-rolled dictionaries (no next-intl); the locale comes from the `lang` cookie |
| Search | Custom, fully local TypeScript (no external service, no API keys) |
| Tests | vitest |

## Repository map

```
src/
  app/                         routes (App Router). All pages are dynamic (server-rendered per request)
    layout.tsx                 root layout: I18nProvider, Header, Footer, MobileNav
    page.tsx                   home: hero search, vehicle-type tiles, latest wanted / for sale, how-it-works
    search/page.tsx            results + "we understood" chips + kind tabs + sort + filters
    listings/[id]/page.tsx     detail: facts, offers (owner), offer form (others), matches, mobile action bar
    listings/[id]/edit/        edit form (owner only)
    post/page.tsx              create listing (?kind=WANTED|FOR_SALE&q=prefill text)
    login/ register/           auth pages (login has the demo button)
    account/page.tsx           tabs: listings | received | sent | favorites | profile
    messages/ + [id]/          conversation list and chat thread (polls every 5 s)
    users/[id]/page.tsx        public seller profile
    api/uploads/[file]/route.ts  serves uploaded photos from data/uploads
    actions.ts                 ALL server actions (auth, listings, offers, chat, favorites, locale)
    globals.css                Tailwind theme tokens + shared utilities (btn-*, input, card, chip…)
  components/                  UI pieces (Header, MobileNav, ListingCard, ListingForm, SearchFilters,
                               VehicleFilter, OfferForm, Chat, Gallery, LangToggle, …)
  data/vehicles.ts             vehicle taxonomy: types, makes, models, generations (+aliases), part
                               categories, conditions, fuels, delivery options, Bulgarian cities
  i18n/dictionaries.ts         ALL UI strings, `bg` (source of truth) and `en` (same shape, type-checked)
  i18n/server.ts               getLocale() / getDict() for server components (reads `lang` cookie)
  i18n/client.tsx              I18nProvider + useI18n() for client components
  lib/
    db.ts                      opens the DB (globalThis singleton), runs schema, auto-seeds; all/one/run helpers
    schema.ts                  SQL schema (shared with scripts/seed.ts)
    seed.ts                    demo users, ~44 listings, offers, conversations
    repo.ts                    read queries (listings with seller info, offers, conversations, counts)
    auth.ts                    sessions: createSession, currentUser, requireUser(next)
    types.ts                   row types (Listing, ListingWithSeller, Offer, User)
    format.ts                  EUR formatting, relative time, year ranges
    search/
      normalize.ts             fold, tokenize, Cyrillic→Latin, shlyokavitsa skeleton, stemmer, keyOf()
      synonyms.ts              BG↔EN concept dictionary (фар = headlight = headlamp …)
      parseQuery.ts            free text → {kind, make, model, gen, years, price, city, codes, content}
      score.ts                 filters, weighted fuzzy scoring, rank(), findMatches() (two-sided matching)
      category.ts              guess part category from text (used by the post form's smart fill)
      index.ts                 search(searchParams): orchestration used by /search
      search.test.ts           unit tests (normalizer, parser, ranking, matching)
      quality.test.ts          24 realistic queries against the seeded data
  test/empty.ts                stub that vitest aliases `server-only` to
scripts/seed.ts                `npm run seed`: deletes data/ DB + uploads and re-seeds
start.sh                       build-if-needed + `next start -H 0.0.0.0`
data/                          (git-ignored) tarsya.db, uploads/, session.key, server.log
```

## How the key parts work

### Data model (`src/lib/schema.ts`)
- `users`: email, password_hash, name, phone, city, is_business, company_name.
- `listings`:
  - `kind` is `WANTED` or `FOR_SALE`.
  - Vehicle fields: `vehicle_type`, `make`, `model`, `year_from`, `year_to`, `engine`, `fuel`.
  - Part fields: `part_category`, `oem_number`, `condition`.
  - Price: `price` is the asking price for FOR_SALE; `budget_max` is the budget for WANTED. Only one of the two is set.
  - Other: `city`, plus `delivery` and `images` stored as JSON text arrays, `status` (`ACTIVE`/`CLOSED`), and `views`.
- `offers`: one per (listing, seller); the seller can update it. Status is `PENDING`, `ACCEPTED` or `DECLINED`.
- `conversations`: unique per (listing, `other_id`). `owner_id` is always the listing owner.
- `messages`: unread means `read_at IS NULL` and the sender is not you.
- `favorites`.
- Cities are stored by their **Bulgarian name** (e.g. `София`); `cityLabel()` translates for display.
- Makes and models are stored by their canonical `name` from `data/vehicles.ts` (e.g. `Belarus (MTZ)`, `3 Series`).

### Search pipeline
1. **`normalize.keyOf(token)`** maps every word to a script-independent key. It lowercases, transliterates Cyrillic to Latin, folds shlyokavitsa spellings (`4`→ch, `q`→ya, `w`→v, `x`→ks, `c`→ts, `y`→i, doubled letters collapsed) and strips Bulgarian/English suffixes. The result is that `фаровете`, `farove` and `фар` all become `far`, and `алтернатор` equals `alternator`. If you change the stemmer, rerun all tests.
2. **`parseQuery`** extracts structure from the text. The order matters:
   1. multi-part part codes
   2. prices (`до/под/under 80 €`; `до 2006` is treated as a year, not a price)
   3. years
   4. kind words (`търся`, `wanted`, `продавам`)
   5. city
   6. make
   7. model (numeric models only right after the make; "distinctive" models alone imply the make)
   8. generation (e.g. `голф 5` gives Golf V, 2003–2009; standalone chassis codes like `e46` or `w211`)
   9. vehicle-type words
   10. part numbers

   Whatever is left becomes `content` keys. Aliases for this live in `data/vehicles.ts`.
3. **`search/index.ts`** combines explicit URL filters with the parsed detections. The user can dismiss detections via the chip × buttons, which add to the `ign=` URL param.
   - **Intent inversion:** a query saying "търся X" (I want X) filters to **FOR_SALE** results, and "продавам X" filters to **WANTED** ones.
   - The parsed make, model, kind, vehicle type and price become hard filters. Year and city only boost the score.
   - If there are zero results and no price was given, it retries in **strict** mode (every word must match) without the make/model guesses.
4. **`score.ts`**:
   - Field weights: title 3, make/model aliases 2, category label + engine 1.5, description 1.
   - Per query word, the best match counts: exact key 1, concept match 0.9, prefix 0.75, edit distance 1 → 0.6.
   - At least 50% of the query words must match (100% in strict mode).
   - An exact OEM-number match adds +25.
   - Boosts: model match, year overlap, city, recency. When the kind isn't fixed, FOR_SALE wins ties.
   - Search runs in memory over all active listings, which is fine at demo scale. A dedicated engine such as OpenSearch would be the next step for large data.
5. **`findMatches(listing, pool)`** powers the "Matching parts for sale" / "People looking for this" section on listing pages. It looks at the opposite kind, the same make (or a universal part with no make), the same model if both listings have one, and requires overlap in title words, concepts or part codes.

When you change search behaviour, add a case to `quality.test.ts`.

### Smart fill on the post form
`ListingForm.tsx` runs `parseQuery` and `guessCategory` **in the browser** on a free-text sentence. It fills in kind, title, vehicle, years, category, price, city and OEM number. `/post?q=…` prefills the form this way; the empty search state links there.

### i18n
- Every UI string lives in `src/i18n/dictionaries.ts`. The `en` object is typed as `Dict` (the shape of `bg`), so a missing key fails the typecheck.
- Server components call `getDict()`. Client components call `useI18n()`.
- The language toggle calls the `setLocale` server action, which sets the cookie and revalidates.
- `format(template, vars)` fills `{count}`-style placeholders.
- User-written content is not translated. Its language is stored in `listings.lang`, and search matches across languages through the synonyms.

### Theme (black)
The dark theme is done by **overriding Tailwind colour tokens** in `globals.css`. Read this before touching any colours:

- **The `slate` scale is inverted.** `text-slate-900` is near-white text, `bg-slate-100` a dark fill, and `border-slate-200` a dark border. Write classes as if the site were light and they come out dark.
- **`ink` is light (#f4f4f5).** Pair `bg-ink` with **`text-on-ink`** (near-black), never with `text-white`. `text-ink` and `border-ink` are light accents.
- **`surface` is the card/panel colour and `canvas` the page background.** Use `bg-surface` instead of `bg-white`. Real `bg-white` is only used on purpose, e.g. the hero's CTA button with `text-black`.
- **`want-*` (orange, "Търся") and `sell-*` (green, "Продавам"):** the 50/100/200 shades are dark tints for backgrounds, 500/600 are the solid brand colours, and 700 is a *bright* shade for text. Hover states on solid buttons use the 500 shade.
- `amber-*`, `red-*` and `sky-600` are overridden the same way.
- Shared component classes are Tailwind `@utility` blocks: `btn`, `btn-primary`, `btn-want`, `btn-sell`, `btn-ghost`, `input`, `label`, `card`, `chip`, `no-scrollbar`.

### Auth and permissions
- Server actions call `mustUser()`; pages call `requireUser(next)`. Both redirect to `/login?next=…`.
- Ownership is checked in SQL (`WHERE id = ? AND user_id = ?`).
- `startConversation` lets the listing owner message someone who made an offer (via `other_id`). Anyone else always talks to the owner.

## Next.js 16 gotchas (this is not the Next.js in most training data)
- **Read `node_modules/next/dist/docs/`** before using unfamiliar APIs (see `AGENTS.md`).
- `params`, `searchParams` and `cookies()` are **async**. Pages use the generated global `PageProps<"/route">` and `RouteContext<…>` types.
- `cacheComponents` / `partialPrefetching` are **deliberately disabled** in `next.config.ts`. Every page reads cookies (locale and session), so plain dynamic rendering is simpler. Enabling them would require Suspense boundaries everywhere.
- `experimental.serverActions.bodySizeLimit = "40mb"` allows photo uploads through server actions.
- Paths built from `DATA_DIR` use `path.join(/*turbopackIgnore: true*/ …)`. This stops Turbopack from tracing the whole project into the build, so keep the comment on new filesystem paths.
- Files in `data/uploads` are served by a route handler. `public/` is only read at build time in production.
- `node:sqlite` rows have a null prototype. `lib/db.ts` helpers (`all`, `one`) spread them into plain objects so they can be passed to client components; keep using those helpers.
- `server-only` is imported by DB, auth and search orchestration code. vitest aliases it to `src/test/empty.ts` (see `vitest.config.mts`). Tests use a temp `TARSYA_DATA_DIR`, so they never touch `data/`.

## Testing status
- `npm test` passes 40 tests: unit tests plus search quality on the seeded data. Typecheck, lint and the production build are clean.
- A Playwright end-to-end smoke test was run against the production build, using the system Chrome via `playwright-core` with `channel: "chrome"`, and passed 21/21 checks:
  1. demo login and smart-fill posting with a photo
  2. search in Cyrillic, Latin and English
  3. a second user registers, makes an offer and opens a chat
  4. the owner accepts the offer
  5. switching to EN and back
  6. closing a listing removes it from search
  7. an anonymous visit to `/post` redirects to login

  **That script was kept outside the repo and is gone.** `playwright-core` is still a devDependency, so re-creating it under `e2e/` would be a good first task.

## Known limitations / sensible next steps
- No email verification, password reset or rate limiting. The session secret is auto-generated per machine.
- Search is in memory; move to OpenSearch or Meilisearch (with a Bulgarian analyzer plus vectors) when the data grows.
- Images are stored as uploaded, with no resizing or EXIF stripping. Placeholder SVG illustrations are shown when a listing has no photos.
- Chat uses 5 s polling, not WebSockets.
- No payments or courier integration yet. Delivery options (Econt, Speedy, pickup) are only labels.
- The SEO basics are there (server rendering, `<title>`, description), but there are no locale URLs or `hreflang` tags. The locale is a cookie, so search engines only see Bulgarian.
- Not yet done: saved searches and alerts ("notify me when someone lists X"), a seller inventory CSV import, and a light/dark toggle.

## Git
- Remote: `git@github.com:imgeorgiev/tarsya.git`, branch `main`. Use **SSH**; HTTPS credentials are not set up on this machine.
- `data/` is git-ignored. Never commit it: it contains the DB, uploads and the session secret.
