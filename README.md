# Recall

[![Donate with PayPal](https://img.shields.io/badge/Donate-PayPal-0070BA?style=for-the-badge&logo=paypal&logoColor=white)](https://www.paypal.com/donate/?business=info%40daniele-michelin.com&currency_code=EUR&no_recurring=1)

If this project helps you, you can support it with a **one-time donation** via PayPal (info@daniele-michelin.com). No subscription.

Spaced-repetition flashcards, natively inside Nextcloud. For schools, classes and self-learners.

![Recall](docs/screenshots/recall-1-home.png)

Recall turns a deck of flashcards into a daily review plan. Create a deck, add cards, open it on your
phone and the [FSRS-6](https://github.com/open-spaced-repetition/fsrs4anki) scheduler decides what to
review today and when to show it again — 15 focused minutes a day instead of two hours the night before.

## Features

- **Blank Page** *(new in 1.7)* — free recall: write everything you remember about a deck, your cards light up as you type; afterwards see your blind spots and rescue them.
- **Twin Cards** *(new in 1.6)* — finds the cards that look almost the same, shows them side by side with the differing letters lit, and lets you duel them until you can tell them apart.
- **Reading Lens** *(new in 1.5)* — paste any text: every term of your cards lights up by your chance of remembering it, fades as you move time ahead, and can be refreshed on the spot; unknown words become cards.
- **Memory Clock** *(new in 1.4)* — when does your memory work best? A 24-hour dial of your own answers, each compared with what FSRS expected, plus how many cards in a row you can learn before recall drops.
- **Memory Garden** *(new in 1.3)* — every deck is a garden, every card a plant grown from its real FSRS state. Move time up to 90 days ahead: what wilts if you stop, what blooms if you review daily, and how many cards you would still remember.
- **Exam Runway** *(new in 1.1)* — pick an exam date: Recall simulates every day in between with FSRS and tells you how much of the deck you would still remember that morning, the smallest daily pace of new cards that gets you there, total reviews/minutes and the busiest day — with the honest “stop now” decay next to it.
- **Deck Doctor** *(new in 1.2)* — a check-up of one deck: leeches, duplicates, giveaways, overlong questions, unseen cards and a 0–100 health score, each finding one click from the editor.
- **Daily review** — due and new cards mixed, four ratings (*Again / Hard / Good / Easy*) with the next
  interval previewed on every button.
- **Decks for classes** — share a deck with a Nextcloud group or a single user, read-only or editable.
- **Import** — CSV/TSV and Anki `.apkg` packages.
- **Progress** — mastery rings per deck, a year heatmap, streaks, forecast for the next 30 days.
- **Printable quiz** — pick the weakest cards, print an A4 sheet with answers at the end.
- **Teachers and students** — the admin names the teachers; classes, study plan, dashboard, printable quiz and a **Live-Quiz** with a 6-digit code.
- **Library and games** — 183 ready-made decks (generated and curated: review them before classroom use) and seven mini-games.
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

## Documentation

[`docs/INSTALL.md`](docs/INSTALL.md) · [`docs/PRIVACY.md`](docs/PRIVACY.md) (schools, GDPR) · [`docs/SECURITY.md`](docs/SECURITY.md) · [`docs/LICENSES.md`](docs/LICENSES.md) · [`library/README.md`](library/README.md)

## Development

```bash
php tests/run.php            # unit tests (no dependencies)
bin/pack.sh                  # build dist/recall-<version>.tar.gz
```

See [`DESIGN.md`](DESIGN.md) for the full design document and [`docs/`](docs/) for installation,
API and privacy notes.

## License

AGPL-3.0-or-later. See [LICENSE](LICENSE).
