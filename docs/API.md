# Recall API

All endpoints live under `/apps/recall/api/`. Responses are JSON (`application/json`), errors are
`{"error": "code", "message": "human readable"}` with the matching HTTP status (400, 403, 404, 409, 429).
Every state-changing request needs the CSRF token in the `requesttoken` header, as usual in Nextcloud.

Permissions are evaluated per deck: `owner > edit > learn`. A user without access gets `403`, a missing
or soft-deleted deck `404`.

## Decks

### `GET /api/decks`

Returns the decks the current user owns or that are shared with them.

```json
{
  "decks": [{
    "id": 3,
    "title": "Geschichte — Französische Revolution",
    "description": "",
    "lang": "de",
    "color": "#0d9488",
    "topic": "Geschichte",
    "role": "owner",
    "cards": 42,
    "due": 9,
    "new": 3,
    "mastery": 0.64,
    "updatedAt": "2026-12-01T20:10:00Z"
  }]
}
```

`role` is one of `owner`, `edit`, `learn`. `mastery` is the share of cards whose stability is at least
21 days.

### `POST /api/decks`

```json
{ "title": "Impero romano", "description": "", "lang": "it", "topic": "Storia", "color": "#0d9488", "dailyLimit": 100 }
```

Returns `201` with the created deck.

### `GET /api/decks/{id}`

Deck detail with the effective role and counts.

### `PUT /api/decks/{id}` — owner/editor

Accepts the same fields as create. Editors cannot change the owner or the shares.

### `DELETE /api/decks/{id}` — owner

Soft delete: the deck disappears immediately and is purged after 30 days. `POST /api/decks/{id}/restore`
undoes it within that window.

## Cards

### `GET /api/decks/{id}/cards?q=&page=&perPage=`

Paginated list (max 200 per page). `back` is omitted (`null`) while the user has not answered the card,
unless they are owner/editor or the deck is in study mode.

```json
{
  "cards": [{ "id": 118, "front": "In che anno…", "back": null, "tags": ["storia"], "state": 2, "dueAt": "2026-12-16T16:00:00Z" }],
  "total": 42, "page": 1, "perPage": 50
}
```

### `POST /api/decks/{id}/cards` — owner/editor

`{"front": "...", "back": "...", "tags": "storia,rivoluzione", "media": null}`

Duplicates are rejected with `409` when `sha1(normalize(front))` already exists in the deck.

### `PUT /api/cards/{cardId}` — owner/editor

Changes front/back/tags/media. The checksum is recalculated.

### `DELETE /api/cards/{cardId}` — owner/editor

Deletes the card and its review states. Reviews stay for aggregate statistics.

### `POST /api/cards/{cardId}/suspend` — learner

`{"suspended": true}` — a suspended card never enters the daily queue.

## Review

### `GET /api/review/next?deck={id}&cram=0`

Returns the next card, its state, the four interval previews (seconds) and the remaining counts.
`cram=1` ignores due dates and limits (study mode, still records reviews).

```json
{
  "card": { "id": 118, "front": "In che anno inizia…", "back": "1789", "tags": ["storia"], "media": null },
  "state": { "state": 2, "reps": 4, "lapses": 1, "dueAt": "2026-11-28T16:00:00Z" },
  "preview": { "again": 600, "hard": 172800, "good": 518400, "easy": 1296000 },
  "counts": { "due": 9, "new": 3, "done": 12 },
  "deck": { "id": 3, "title": "…" }
}
```

When nothing is left: `{"done": true, "counts": {...}}` and HTTP `200`.

### `POST /api/review`

```json
{ "cardId": 118, "rating": 3, "elapsedMs": 4200, "clientId": "3f0c…-uuid", "reviewedAt": "2026-12-01T16:00:00Z" }
```

Applies FSRS-6, writes the append-only review row and updates the daily aggregate.

- `rating`: `1` again, `2` hard, `3` good, `4` easy.
- `clientId`: UUID v4 generated on the device. `UNIQUE(client_id)` makes retries idempotent; a repeated
  id returns `200` with the stored state instead of applying the answer twice.

```json
{
  "ok": true,
  "cardId": 118,
  "state": { "state": 2, "stability": 21.4, "difficulty": 4.8, "dueAt": "2026-12-16T16:00:00Z" },
  "next": { "due": 8, "new": 3 }
}
```

### `GET /api/review/summary?deck={id}&since={iso}`

Aggregates the reviews since `since` (default: today) for the session summary: total, correct, again,
average interval, time spent, per-deck breakdown, current streak.

## Exam Runway

### `GET /api/exam?deck={id}&date={YYYY-MM-DD}&retention={0.80|0.90|0.95}`
Simulates the days until the morning of `date` (08:00 UTC) for one deck with FSRS-6 and returns numbers only:
the recommended new-cards-per-day pace, predicted retention at the target, coverage, total reviews, focused
minutes, peak day, the per-day curve, what pure decay ("do nothing") would leave, and a verdict
(`ready` / `tight` / `unrealistic`). `status` is `nodata` for an empty deck and `invalid` for a past date or
more than 366 days ahead. Computed on request, never stored.

## Memory Garden

### `GET /api/garden?deck={id}`
The signed-in learner's own FSRS states for one deck (also when the deck is shared), as numbers for the garden: per card
`stability`, `age` (days since the last review), `dueAt`, `lapses`, `reps`, `seed` (never reviewed) and `plan`, the
reviews of the next 90 days if every due card is answered "Good" on time and new cards start at the learner's daily pace,
as `[slider day, moment in days from now, stability, reviews]`. `outlook.stop` / `outlook.tend` hold the expected number
of remembered cards for day 0 to 90, `outlook.reviews` the reviews behind the second one, `curve` the constants of the
forgetting curve. At most 3,000 cards in deck order (`totalCards` has the real size); answers are never included;
`status` is `nodata` for an empty deck. `403` without access. Computed on request, never stored.

Two options narrow a normal review: `GET /api/review/next?deck={id}&card={cardId}` offers one chosen card, and
`&focus=wilted` only due cards with the lowest retrievability first. Send the same `focus` (`card` / `wilted`) with
`POST /api/review` to get a matching `next`.

## Shares

### `GET /api/decks/{id}/shares` — owner

```json
{ "shares": [{ "id": 7, "kind": "group", "target": "10b", "displayName": "Klasse 10b", "role": "learn" }] }
```

### `POST /api/decks/{id}/shares` — owner

`{"kind": "group" | "user", "target": "10b", "role": "learn" | "edit"}`

### `DELETE /api/shares/{shareId}` — owner

### `GET /api/share-targets?q=klasse` — owner

Searches Nextcloud groups and users (`/cloud/groups`, `/cloud/users`) and returns max 20 results per kind.

## Statistics

### `GET /api/stats?days=365`

```json
{
  "heatmap": [{ "day": "2026-12-01", "reviews": 12 }],
  "months": [{ "month": "2026-12", "reviews": 120, "correct": 108 }],
  "decks": [{ "id": 3, "title": "…", "reviews": 80, "mastery": 0.64 }],
  "forecast": [{ "day": "2026-12-02", "due": 9 }],
  "streak": { "current": 14, "longest": 21 },
  "totals": { "reviews": 1200, "correct": 1080, "minutes": 310 }
}
```

### `GET /api/decks/{id}/stats` — owner/editor

Class dashboard: participation (students who reviewed in the last 7 days), weakest cards (top 10 by
error rate), inactive students, per-day activity.

### `GET /api/decks/{id}/class.csv` — owner/editor

CSV export (deck owner only) with `user,reviews,correct,retention,last_review`: one row per learner, user ids only, no names or emails, no answers.

## Import

### `POST /api/import/csv` — owner/editor

Multipart: `file` (max 20 MB), `deckId` (or `title` to create a deck), `mapping` JSON
`{"front": 0, "back": 1, "tags": 2}`, `separator` optional.

Returns `202` with `{"importId": 12}`; poll the status endpoint.

### `POST /api/import/anki` — owner/editor

Multipart `.apkg` (max 200 MB, 50 000 cards). Same async status contract.

### `GET /api/import/{id}` — owner/editor

```json
{ "status": "done", "total": 120, "imported": 118, "skipped": 2, "errors": [], "finishedAt": "…" }
```

`status`: `queued`, `running`, `done`, `error`.

## Settings

### `GET /api/settings`

```json
{ "reminderTime": "16:00", "notifications": true, "dailyLimit": 100, "theme": "auto", "lang": "de", "mix": "mixed" }
```

### `POST /api/settings`

Accepts any subset of the fields above.

## Offline behaviour

- `GET` requests are network-first with a cache fallback (`/api/decks`, `/api/review/next`, `/api/stats`).
- `POST /api/review` is never served from cache. Offline answers go to IndexedDB `recall.queue` and are
  replayed in order when the connection returns.
- Idempotency is guaranteed by `clientId`; the client may retry indefinitely.
- `404` on a queued answer means the deck or card was deleted: the answer is dropped and the user is told
  once, not on every retry.

## Memory Clock

### `GET /api/clock?deck=&tz=`

The signed-in learner's own review log of the last 365 days (newest 20 000 answers), for one readable deck or, without
`deck`, all readable decks. `tz` is an IANA time zone, otherwise UTC. Returns `status` (`nodata`, `thin`, `ok`),
`tests`, `recalled`, `expected`, 24 `hours` (`n`, `all`, `recalled`, `expected`, `lift` in points against the learner's
own usual, `recent` answers), `best` and `worst` three-hour windows with `level` (`clear`, `tendency`, `none`),
`stretches` of a sitting and `fade`. `403` for a deck you cannot read.

## Reading Lens

### `POST /api/lens`

Body: `text` (at most 20 000 characters are read), optional `deck`. Needs the CSRF token. Analyses the text against the
cards of one readable deck or all readable decks (at most 20 000 cards) with the signed-in learner's own states; nothing
is stored. Returns `status` (`ok`, `nomatch`, `nocards`), `now`, `curve`, `parts` (the text as strings and marked words
`{t, i}` for a term or `{t, u}` for a word without a card), `terms`, `unknown`, `decks`, `words`, `textCut`, `cardsCut`.
`403` for a deck you cannot read, `400` for an empty text.

## Twin Cards

### `GET /api/twins?deck=`

Look-alike cards of one readable deck or, without `deck`, of all readable decks (at most 8 000 cards), with the
signed-in learner's own states; read only. Returns `status` (`ok`, `none`, `nocards`), `searched`, `found`, `tripping`,
at most 40 `groups` (`deck`, `title`, `edit`, `side` = `a` or `q`, `status` = `tripping`, `studied` or `ahead`,
2 to 4 `cards` with `id`, `q`, `a`, `word`, `recall`, `lapses`), `cardsCut`, `pairsCut`. `403` for a deck you cannot read.

## Blank Page

### `GET /api/blank?deck=`

Cards of one readable deck (at most 1 200, suspended ones left out) with their short terms and your own chance of
remembering each today. The written text is matched in the browser and is never sent to the server.
