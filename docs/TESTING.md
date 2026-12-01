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

## Frontend tests

```bash
node tests/frontend/run.js
```

The runner parses the JavaScript files with `node --check`, verifies that the German, English and Italian
translation maps have identical keys and no empty values, and checks the critical DOM structure of
`templates/main.php`.

## End-to-end

Playwright specs live in `tests/e2e/playwright/`. They expect a Nextcloud instance with the app enabled:

```bash
docker run -d --name nc-recall -p 8080:80 nextcloud:35
docker exec -u www-data nc-recall php occ maintenance:install --admin-user admin --admin-pass admin
bin/deploy.sh local
cd tests/e2e/playwright && npx playwright test
```

Mandatory scenarios (see DESIGN §15.2): create deck → 5 cards → review → summary; share with a group and
review as a second user; offline answers without duplicates; `.apkg` import; card edited during review;
403 for a missing permission; deleted deck yields 404 and leaves the local queue.

## Accessibility

```bash
npx playwright test tests/e2e/playwright/a11y.spec.ts
```

Uses axe-core; the build is rejected on any `serious` or `critical` violation. Manual checks: VoiceOver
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
- [ ] `node tests/frontend/run.js` green
- [ ] `php -l` on every PHP file, `node --check` on every JS file
- [ ] German, English, Italian complete
- [ ] light and dark theme checked at 390×844 and 1440×900
- [ ] no console warnings
- [ ] `docs/API.md` updated
- [ ] `bin/pack.sh` produces a clean archive
