# Testing Recall

No composer, no npm install required. The test runners are plain PHP and Node.

## Unit tests (domain)

```bash
php tests/run.php              # all tests
php tests/run.php Fsrs         # only classes matching "Fsrs"
```

- `tests/bootstrap.php` autoloads `lib/` and `tests/` and never loads Nextcloud, so domain classes must
  stay free of `OCP\*` imports.
- Every test extends `tests/TestCase.php` with PHPUnit-like assertions.
- The runner exits non-zero on failure, which is what `bin/pack.sh` relies on.

The suite has two parts: `tests/Domain` (pure logic: FSRS, scheduling, validation, Live-Quiz scoring, Anki
packages including hostile archives) and `tests/Service` (the permission rules of decks, shares, reviews,
statistics and roles, run against an in-memory store and tiny OCP stubs in `tests/stubs`).

## Frontend

`bin/pack.sh` runs `node --check` on every script and `node tests/frontend/run.js`, which covers the pure half of the
Memory Garden (forgetting curve, growth stages, layout, look per card id, complete translations). The rest of the browser
code is covered by the end-to-end scripts below.

## End-to-end (Playwright for Python)

`tests/e2e/python/` holds the scripts used for the 1.0.0 QA (Python 3 with `playwright`, one Nextcloud in Docker):

```bash
docker run -d --name nc-recall -p 8135:80 nextcloud:35
docker exec -u www-data nc-recall php occ maintenance:install --admin-user admin --admin-pass Admin-pass-123
# unpack dist/recall-<version>.tar.gz into custom_apps/, occ app:enable recall,
# create users alice (teacher), bob, carol (group klasse7a) and dave with the password Test-pass-12345
NCPORT=8135 python3 tests/e2e/python/authz.py   # route-by-route authorization matrix, Live-Quiz code throttling
NCPORT=8135 python3 tests/e2e/python/ui1.py     # deck/card/review/cram/stats/CSV/Anki import, XSS payloads
NCPORT=8135 python3 tests/e2e/python/live.py    # Live-Quiz: host + two phone-sized students
NCPORT=8135 python3 tests/e2e/python/offline.py # offline queue and sync without duplicates
NCPORT=8135 python3 tests/e2e/python/resp.py    # 3 widths x light/dark, overflow and unnamed controls
```

`seed.py`, `shots.py`, `shots2.py` and `bin/finish-screenshots.py` rebuild the store screenshots from synthetic data.

## Accessibility

```bash
# automated checks: tests/e2e/python/resp.py (unnamed controls, overflow, target size)
```

Manual checks: VoiceOver
on iOS, NVDA on Windows, keyboard only (Space/Enter flips, 1–4 rate, Esc pauses), 200 % zoom, dark theme.

## Performance

```bash
php tests/run.php Fsrs          # includes a 10 000-calculation benchmark (< 50 ms)
```

Database checks at scale are documented in DESIGN §8.3; the critical query is

```sql
SELECT * FROM oc_recall_states
WHERE uid = ? AND due_at <= ? AND suspended = 0
ORDER BY due_at LIMIT 100;
```

## Definition of done checklist

- [ ] `php tests/run.php` green
- [ ] `php -l` on every PHP file, `node --check` on every JS file
- [ ] German, English, Italian complete
- [ ] light and dark theme checked at 390×844 and 1440×900
- [ ] no console warnings
- [ ] `docs/API.md` updated
- [ ] `bin/pack.sh` produces a clean archive
