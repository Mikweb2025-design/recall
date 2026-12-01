# Recall

Spaced-repetition flashcards, natively inside Nextcloud.

Recall turns a deck of flashcards into a daily review plan. Create a deck, add cards, open it on your
phone and the [FSRS-6](https://github.com/open-spaced-repetition/fsrs4anki) scheduler decides what to
review today and when to show it again — 15 focused minutes a day instead of two hours the night before.

## Features (1.0)

- **Daily review** — due and new cards mixed, four ratings (*Again / Hard / Good / Easy*) with the next
  interval previewed on every button.
- **Decks for classes** — share a deck with a Nextcloud group or a single user, read-only or editable.
- **Import** — CSV/TSV and Anki `.apkg` packages.
- **Progress** — mastery rings per deck, a year heatmap, streaks, forecast for the next 30 days.
- **Printable quiz** — pick the weakest cards, print an A4 sheet with answers at the end.
- **Offline PWA** — installable, answers queued in IndexedDB and synced without duplicates.
- **Private by design** — only the user id is stored next to a review, class statistics are aggregates,
  no external service, no AI unless you configure one in Nextcloud.
- German, English and Italian; light and dark theme.

## Requirements

- Nextcloud 31–35
- PHP 8.1+

## Install (development)

```bash
git clone https://github.com/Mikweb2025-design/recall.git
ln -s "$PWD/recall" /path/to/nextcloud/custom_apps/recall
php occ app:enable recall
php occ upgrade
```

Then open **Recall** in the Nextcloud app menu.

## Development

```bash
php tests/run.php            # unit tests (no dependencies)
node tests/frontend/run.js   # frontend tests
bin/pack.sh                  # build dist/recall-<version>.tar.gz
```

See [`DESIGN.md`](DESIGN.md) for the full design document and [`docs/`](docs/) for installation,
API and privacy notes.

## License

AGPL-3.0-or-later. See [LICENSE](LICENSE).
