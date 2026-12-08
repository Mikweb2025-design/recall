# Security review (1.0.0)

Recall is used by schools, so by children. This file records what was checked before the first App Store
release (2026-12-08), what was fixed, and what remains. Report problems through the issue tracker of the
repository, or privately to the maintainers.

Method: reading of every controller and service, a route-by-route authorization matrix run against real
Nextcloud 35 and 32 servers with four accounts (admin, teacher, two students, an outsider; see
`tests/e2e/python/authz.py`, 100 checks), injection payloads rendered in every view with a real browser, hostile
import files, and unit tests for the permission rules (`tests/Service/AuthorizationTest.php`,
`tests/Domain/AnkiPackageTest.php`). It is not an external penetration test.

## What was checked

| Area | Result |
|---|---|
| Authorization on every route | All 60 routes either use `Access` (deck role owner / edit / learn / none), `Roles` (teacher or student permission, enforced on the server) or the owner check of the class / Live-Quiz session. Admin routes have no `#[NoAdminRequired]`, so only Nextcloud admins reach them. A user cannot read, change, delete, share, review, print, export statistics of or host a quiz on a deck they have no role on (`not_found`/403). |
| CSRF | Nextcloud's default CSRF protection stays on for every route; only the printable quiz page (`GET`, no state change) and the static assets are `#[NoCSRFRequired]`. The client sends the request token and refreshes it once on a 412. |
| SQL | Doctrine query builder with bound parameters only; no string-built SQL anywhere in `lib/`. |
| XSS | Card text, deck names, class names, nicknames, tags and import data are escaped with `RC.esc()` or set via `textContent`. The only HTML sink for card text is the Markdown-lite renderer, which escapes first. Tested with `<img onerror>` and `"><svg onload>` payloads in deck titles, descriptions, cards, Live-Quiz nicknames: nothing executes. The standalone page also sends a strict CSP (`script-src 'self'`, no inline script, `frame-ancestors 'none'`), so an escaping mistake could not run inline handlers. The printable quiz page escapes all text and is served with `default-src 'none'`. |
| Imports | CSV: 20 MB, cards capped. Anki: 200 MB file, 512 MB after decompression (checked on the declared size and again while streaming), 50,000 notes, 2 MB per media file. Only the collection and media entries named by the importer are read; entry names are never used as paths, so `../` entries are ignored (unit tests: path traversal, zip bomb, not a zip, not SQLite). Imported text is validated like typed text. |
| Service worker and CSP | The worker is served with a CSP that allows `connect-src 'self'` only. It handles GET requests of the same origin only and never intercepts API calls while online. |
| Network | No external request at all: no CDN, fonts, analytics, avatars or update checks (static scan of `js/`, `css/`, `templates/`, `lib/` for URLs and `fetch`/`XMLHttpRequest`). |
| Secrets | None in the repository or in the tarball (`bin/pack.sh` refuses `.key`/`.csr`, personal names, host names and local paths). |
| Live-Quiz | The server decides time, correctness and score; the right answer is only sent in the reveal phase. One answer per player and question (unique index). Only the host can advance or end a session. Class sessions are limited to members of the class group. |

## Fixed during the review

| Finding | Severity | Fix |
|---|---|---|
| The 6-digit Live-Quiz join code could be guessed by any logged-in account (1,000,000 codes, no throttling) and a session that was merely found leaked its question text. | High | Wrong lookups are rate limited per account (12 per 10 minutes, HTTP 429); correct lookups and polling are not counted. People who only know the code now get the lobby state only: question, options and names are for the host and for joined players. |
| Students could enumerate all Nextcloud users and groups with the share dialog endpoint. | Medium | `/api/share-targets` needs the `share` permission (teachers by default). |
| Shares could point at users or groups that do not exist. | Low | Validated (400). |
| Co-editors of a deck could download the per-learner CSV with names and review counts. | Medium | Owner (teacher) only, also for the "class statistics" flag. CSV cells starting with `= + - @` are neutralised. |
| `GET /api/review/summary?deck=` answered 200 for decks the user cannot read. | Low | 403 like the other review routes. |
| An answer with `rating` 9 was silently clamped; the idempotency key was global, so one account could swallow another account's answer by sending the same id, and a race could return HTTP 500. | Low | Invalid ratings are rejected (400); the key is stored per user (`sha1(uid|clientId)`); the unique-key race is handled. |
| Anki import returned HTTP 500 for every package (wrong call into `AnkiPackage`) and left an empty deck behind on errors. | Bug | Fixed and covered by tests; a broken file no longer creates a deck. |
| No limits on cards per deck / decks per user. | Low | 20,000 cards per deck, 1,000 decks per user. |
| Deleted decks that stayed visible through the "readable decks" list of other users; soft-deleted decks were never removed. | Low | Filtered; a daily job removes decks deleted more than 30 days ago (cards, states, reviews, shares). |
| Erasing a user left Live-Quiz nicknames/answers, shares to that user and sessions they hosted. | Medium (privacy) | `purgeUser` now removes them. |
| On a shared computer a second account could see cached decks of the first one while offline, inherit local XP, and the first one's unsent offline answers could be sent under the second account. | Medium | When another account opens Recall in the browser, the offline caches, the unsent queue and local progress are deleted first. |
| The standalone page sent both `Feature-Policy` and `Permissions-Policy` (console warning in Chrome). | Cosmetic | Only `Permissions-Policy`. |
| Raw error codes (`forbidden_role`, `zstd_missing`...) were shown to users. | UX | Translated messages. |

## What remains / limits

- **No server-side rate limiting beyond the Live-Quiz code lookup.** Nextcloud's own brute-force protection covers
  logins. A logged-in user can still create many decks or cards up to the limits above.
- **Anki packages compressed with zstd** (newest Anki exports) need the `zstd` binary on the server; it is invoked
  with fixed arguments and file paths created by the app, never with user input. Without it the import says so and
  asks for an export with "Support older Anki versions".
- **Offline data on a device**: when a user opts into offline decks, the deck contents are cached in the browser
  until they are cleared (Recall → *On your phone* → clear, or browser settings). The cache is wiped when another
  account signs in, but not when the same account logs out. Do not use the offline option on a device you do not own.
- **Open role mode**: when an administrator switches roles to *open*, every user can declare themselves a teacher.
  The default is *managed*; the setting is explained in the admin page.
- **Teachers see individual learners.** The class dashboard shows names, weekly XP, review counts and accuracy
  per student, and the CSV export the same per user id (see `PRIVACY.md`). Individual answers are never shown.
- **Content** of the library is generated and curated: it can contain mistakes, not security risks (plain text).
- Not covered: a formal penetration test, load testing with thousands of concurrent Live-Quiz players
  (polling-based; every poll is one indexed query), and MySQL/PostgreSQL runs (the QA used the default SQLite of the
  official images; the code uses only the portable query builder).
