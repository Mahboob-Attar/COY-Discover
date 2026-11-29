# Coy Discover

A swipe-based discovery tab, built as a standalone app for the Coy SDE Intern assignment (Part B).

You see one profile at a time. Swipe right to like, left to pass. If the other person has already liked you, it is a match. If they have not, **nobody ever finds out**. That privacy rule is the point of the product, so it is enforced on the server, not just hidden in the UI.

![Stack](https://img.shields.io/badge/Next.js-16-black) ![TypeScript](https://img.shields.io/badge/TypeScript-6-blue) ![Tests](https://img.shields.io/badge/tests-vitest-green)

---

## What is in here

- **Discover tab** with a draggable swipe card, Like and Pass buttons, keyboard arrows, and "Like" / "Pass" stamps that fade in as you drag.
- **"It’s a match!" screen** when a like is mutual.
- **Matches view** (inside Discover, next to the Swipe toggle) listing every mutual match, newest first.
- **Home tab**, a deliberate blank placeholder, as the brief asks.
- **Three API endpoints**: `GET /api/feed`, `POST /api/swipe`, `GET /api/matches`.
- **SQLite database** through Prisma. Swipes and matches survive reloads and restarts.
- **35 seeded profiles** with local illustrated avatars (no external image URLs). Ten of them have already liked the demo user, three have passed on them.
- **98 automated tests** covering business logic, the API, and the UI.

## Tech stack

| Area       | Choice                                                |
| ---------- | ----------------------------------------------------- |
| Framework  | Next.js 16 (App Router, route handlers), React 19     |
| Language   | TypeScript 6 (strict, `noUncheckedIndexedAccess`)     |
| Styling    | Tailwind CSS 4, Fraunces + DM Sans (bundled locally)  |
| Motion     | Framer Motion                                         |
| Icons      | Lucide React                                          |
| Database   | SQLite via Prisma 7 (`better-sqlite3` driver adapter) |
| Validation | Zod                                                   |
| Tests      | Vitest, React Testing Library                         |
| Quality    | ESLint, Prettier                                      |

TypeScript is pinned to 6.0.3 on purpose: `typescript-eslint` does not support TypeScript 7 yet, so ESLint cannot run on it.

## Getting started

You need **Node.js 22** (that is what I built and tested with; Next.js 16 itself needs 20.9 or newer) and npm.

```bash
git clone <your-repo-url> coy-discover
cd coy-discover

npm install                    # also runs `prisma generate`
cp .env.example .env           # DATABASE_URL="file:./dev.db"
npm run db:deploy              # create the SQLite database from the migrations
npm run db:seed                # add the demo user and 35 profiles

npm run dev                    # http://localhost:3000
```

`npm run setup` runs the generate, deploy and seed steps in one go.

Open the app on a phone-sized viewport (or use your browser's device toolbar) to see it as designed. On a desktop it renders as a centred phone-width column.

### Environment variables

| Name           | Required | Default         | Purpose                                   |
| -------------- | -------- | --------------- | ----------------------------------------- |
| `DATABASE_URL` | No       | `file:./dev.db` | SQLite file, relative to the project root |

There are no secrets and no external services.

### Scripts

| Command                 | What it does                                                                         |
| ----------------------- | ------------------------------------------------------------------------------------ |
| `npm run dev`           | Start the dev server                                                                 |
| `npm run build`         | Production build                                                                     |
| `npm start`             | Serve the production build                                                           |
| `npm test`              | Run every test once                                                                  |
| `npm run test:watch`    | Tests in watch mode                                                                  |
| `npm run lint`          | ESLint                                                                               |
| `npm run typecheck`     | `tsc --noEmit`                                                                       |
| `npm run format`        | Prettier (`format:check` to verify only)                                             |
| `npm run db:migrate`    | Create and apply a new migration while developing                                    |
| `npm run db:deploy`     | Apply existing migrations (use this on a fresh clone)                                |
| `npm run db:seed`       | Seed data. Safe to run repeatedly                                                    |
| `npm run db:reset-demo` | Clear the demo user’s swipes and matches, then reseed. Restarts the demo in a second |
| `npm run db:reset`      | Drop the whole database, re-migrate and reseed                                       |
| `npm run avatars`       | Regenerate the SVG avatars (only needed if seed data changes)                        |

Production run: `npm run build && npm start`.

## Demo walkthrough

Start from a clean state with `npm run db:reset-demo`, then open the app.

1. **Pass** on the first card (Aanya). She disappears and does not come back, even after a refresh.
2. **Like** the second card (Kabir). Nothing visible happens beyond the next card. Kabir had passed on you, and you will never be told.
3. **Like** the third card (Meera). She liked you first, so you get the **"It’s a match!"** screen. Choose "See your matches" to find her in the Matches view.
4. Try **dragging** a card past the halfway point to the right, then a short drag that snaps back, then the **arrow keys**.
5. **Refresh.** Previous swipes stay gone and your match is still listed.
6. Switch off the network (or stop the server) and swipe: the card springs back with an error message and nothing is saved.

**Demo cheat sheet.** These profiles liked the demo user in the seed data, so liking them produces a match: Meera, Zoya, Naina, Dev, Vikram, Imran, Ananya, Riya, Siddharth, Elena. Kabir, Ishita and Aditya passed on the demo user, so liking them never matches. This list exists only here and in `prisma/seed-data.ts`; the API never exposes it, and the likers are scattered through the feed so the order gives nothing away.

## API

Every response uses the same envelope:

```jsonc
{ "success": true,  "data": /* ... */, "meta": { /* optional */ } }
{ "success": false, "error": { "code": "VALIDATION_ERROR", "message": "..." } }
```

The logged-in user is fixed to `demo_user` (see `src/lib/constants.ts`); there is no authentication, as the brief allows. Responses are sent with `Cache-Control: no-store`.

### `GET /api/feed`

Profiles the user has not swiped on, excluding themselves, in stable id order.

Query: `limit` (1-50, default 20), `cursor` (the `nextCursor` from the previous page).

```jsonc
{
  "success": true,
  "data": [
    {
      "id": "user_001",
      "name": "Aanya",
      "age": 24,
      "photo": "/images/profiles/user_001.svg",
      "bio": "Product designer by day...",
      "location": "Bengaluru",
      "interests": ["Pottery", "Filter coffee"],
    },
  ],
  "meta": { "nextCursor": "user_020" }, // null on the last page
}
```

### `POST /api/swipe`

```jsonc
// request
{ "targetUserId": "user_003", "action": "LIKE" }   // or "PASS"

// 201: new swipe, mutual like
{
  "success": true,
  "data": {
    "swiped": true, "alreadySwiped": false, "action": "LIKE",
    "isMatch": true,
    "match": { "id": "...", "createdAt": "...", "profile": { "id": "user_003", "name": "Meera", /* public fields */ } }
  }
}
// 201: new swipe, not mutual  ->  "isMatch": false, "match": null
```

| Status | Code               | When                                                                           |
| ------ | ------------------ | ------------------------------------------------------------------------------ |
| 201    | -                  | New swipe stored                                                               |
| 200    | -                  | Identical swipe repeated: returns the original outcome (`alreadySwiped: true`) |
| 400    | `VALIDATION_ERROR` | Bad JSON, missing or unknown fields, action not `LIKE` or `PASS`               |
| 400    | `SELF_SWIPE`       | Target is the logged-in user                                                   |
| 404    | `USER_NOT_FOUND`   | Target does not exist                                                          |
| 409    | `ALREADY_SWIPED`   | A _different_ action was already recorded. Swipes are final                    |
| 500    | `INTERNAL_ERROR`   | Unexpected failure. Details are logged server-side, never returned             |

### `GET /api/matches`

Mutual matches only, newest first. `data` is an array of `{ id, createdAt, profile }`; `meta.count` is its length. An empty array when there are none.

## Architecture

Requests flow one way, and each layer has one job:

```
route handler  ->  service  ->  repository  ->  Prisma / SQLite
 (HTTP, Zod)     (business     (queries and
                   rules)       row -> DTO)
```

```
src/
  app/                 page + API route handlers (thin: parse, call a service, map errors)
    api/feed|swipe|matches/route.ts
  components/
    navigation/        AppShell, BottomNav
    discover/          DiscoverScreen, SwipeDeck, SwipeCard, ActionButtons, MatchModal, ...
    matches/           MatchesList
    profile/           ProfileCardFace (pure presentation)
    common/            ProfilePhoto (with fallback), shared state/empty/error layout
    home/              HomeScreen placeholder
  hooks/               useDiscover (queue, swipe lock, refill), useMatches
  services/            feed.service, swipe.service, match.service   <- all business rules
  repositories/        profile / swipe / match repositories          <- all Prisma queries
  lib/                 prisma client, zod schemas, errors, api helpers, api-client, constants
  types/               shared TypeScript types
prisma/                schema.prisma, migrations/, seed.ts, seed-data.ts
tests/                 unit/, integration/, components/, helpers/
```

Why this shape: the matching rules live in exactly one place (`swipe.service.ts`), so there is nothing to keep in sync with the frontend. The UI never decides whether something is a match; it just displays what the server returned. Repositories take a `Db` argument that is either the normal client or a transaction client, which is what lets the swipe service run several queries atomically.

## Database

```
User  (id PK, name, age, photo, bio, location, interests[JSON], createdAt)
Swipe (id PK, swiperId FK, targetUserId FK, action LIKE|PASS, createdAt)
        UNIQUE(swiperId, targetUserId)    INDEX(targetUserId, action)
Match (id PK, userAId FK, userBId FK, createdAt)
        UNIQUE(userAId, userBId)          INDEX(userBId)  INDEX(createdAt)
```

- **One swipe per ordered pair**, enforced by a unique index. The API treats a repeat as a no-op, and the database refuses it even if the API had a bug.
- **One match per pair.** Ids are always stored in sorted order (`userAId < userBId`), so (A, B) and (B, A) are the same row and the unique index covers both.
- **Foreign keys cascade** on delete, so no orphan swipes or matches.
- **`interests` is a JSON string** because SQLite has no array type. It is parsed and validated in one place (`profile.repository.ts`); corrupt data becomes an empty list instead of crashing the feed. A separate `Interest` table would be over-engineering at this scale.
- **`action` is a string, not an enum.** Prisma enum support on SQLite depends on the version, so it is validated by Zod at the edge and typed in the service layer.
- The `(targetUserId, action)` index serves the reciprocal-like lookup; the unique index serves the feed's "not yet swiped" filter.

## How the important parts work

### Privacy

- **Public profile allowlist.** `toPublicProfile()` copies seven fields one by one. A database row is never passed through, so a new column can never leak by accident. A unit test asserts the exact key set.
- **The feed ignores likes entirely.** It excludes yourself and anyone you swiped on, and sorts by id. Nothing about who liked you affects what or in what order you see. A test seeds likes and checks the order is identical.
- **A swipe response says nothing about the other person's swipe**, except `match`, which only exists when the like is mutual. A pass on someone who liked you looks identical to a pass on anyone else (also tested).
- **`/api/matches` reads the `Match` table only.** It never touches `Swipe`.
- **Errors** never include internal details or the other user's state.

### Matching and concurrency

`recordSwipe` runs in one database transaction:

1. Look for an existing swipe on this pair. If found, replay it (same action) or reject it (different action).
2. Insert the swipe.
3. If it is a LIKE, check whether the target has already liked the swiper.
4. If so, upsert the match for the sorted pair and return it.

Three layers protect against races: the transaction, the unique indexes, and a retry path. If two identical requests slip past the existence check and one hits the unique index (`P2002`), the service re-runs and takes the idempotent-replay route.

On replay of a LIKE that already made a match, the response still says `isMatch: true`. That matters: if the first response is lost to a timeout, a retry still shows the match screen.

> **Honest note on testing concurrency.** SQLite serialises writers, so the concurrency tests prove that the transaction logic, unique constraints and replay path are correct, and that bursts of identical or reciprocal requests give exactly one swipe and one match. They do not prove the logic is race-free on a database with parallel writers. On Postgres you would raise the transaction isolation level (or take an advisory lock per user pair), because two transactions that each insert a swipe and then read the other's can both miss each other under READ COMMITTED.

### Frontend swipe behaviour

- A swipe is submitted **once**: a synchronous lock in the card and another in the hook make double-clicks and fast key presses harmless, and the server is idempotent anyway.
- The card **flies out while the request runs**, and is removed only after the server confirms. If the request fails or times out (8 s), the card springs back and an error message appears. Nothing is lost.
- If the server says the profile was already handled (409/404, for example from another tab), the card is dropped quietly.
- The queue **refills in the background** when four cards remain, and anything already swiped this session is filtered out.
- Refresh and tab changes simply refetch: **the server is the only source of truth**, and there is no localStorage.
- `prefers-reduced-motion` is respected through Framer Motion's `MotionConfig`.
- Images are local SVGs with an `onError` fallback to a gradient and initial.

## Testing

```bash
npm test
```

| Suite               | What it covers                                                                                                                                                                                                                    |
| ------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `tests/unit`        | Validation, public-profile allowlist, swipe/match/feed services against a real temporary SQLite database: likes, passes, mutual matches, duplicates, self-swipe, privacy, ordering, pagination, concurrency, database constraints |
| `tests/integration` | The real route handlers end to end: status codes, payloads, privacy of the raw JSON, duplicates, a burst of simultaneous requests, persistence across a simulated server restart, and generic 500s                                |
| `tests/components`  | React Testing Library: card content, photo fallback, buttons, match modal, and the whole Discover screen with a mocked API (loading, swipe, match, rapid clicks, failure, stale card, empty, error and retry, Matches view)       |

The seven scenarios in the brief are each covered explicitly. Service tests create a fresh SQLite file per test by applying the real `prisma/migrations/*/migration.sql`, so they exercise the actual schema and constraints rather than mocks.

## Notes and limitations

- **Single user.** The logged-in user is hard-coded to `demo_user`, per the brief.
- **Migration file.** `prisma/migrations/20260101000000_init/migration.sql` is written to match what Prisma generates for `schema.prisma`. If you change the schema, create new migrations with `npm run db:migrate` rather than editing it. After your first `npm run db:migrate` you can run `npx prisma migrate status` to confirm there is no drift.
- **Swipes are final.** There is no undo, which keeps the "a swiped profile never reappears" rule simple.
- **Not built, on purpose:** auth, chat, profile editing, image upload, real-time updates. They are outside the brief.
- **Avatars are illustrations**, generated by `scripts/generate-avatars.ts`. To use real photos, drop files into `public/images/profiles/` and change `photoPath()` in `prisma/seed-data.ts`.

## Troubleshooting

- **`no such table: User`**: run `npm run db:deploy` first.
- **`postinstall` fails at `prisma generate`**: Prisma downloads an engine binary from `binaries.prisma.sh` on install. Check that your network or proxy allows it, then re-run `npm install`.
- **Database file in the wrong place**: `DATABASE_URL` is relative to the project root. Keep it as `file:./dev.db` and run commands from the repository root.
- **Start the demo over**: `npm run db:reset-demo`.

## Suggested Git history

Small, reviewable commits read better than one large one:

1. `chore: scaffold Next.js, TypeScript, Tailwind, ESLint, Prettier, Vitest`
2. `feat(db): Prisma schema, initial migration, seed data and avatars`
3. `feat(api): repositories, services and validation`
4. `feat(api): feed, swipe and matches route handlers`
5. `test: unit and integration tests for matching, privacy and persistence`
6. `feat(ui): app shell, bottom navigation, home placeholder`
7. `feat(ui): swipe deck, swipe card, match modal, matches view`
8. `test(ui): component tests`
9. `docs: README`
# COY-Discover-Assignment
