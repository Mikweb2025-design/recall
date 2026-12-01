# Privacy and data protection (GDPR)

Recall is designed for schools. It stores the minimum needed to schedule reviews and to show a class
dashboard, and it never sends data to a third party.

## What is stored

| Table | Content | Personal data |
|---|---|---|
| `recall_decks` | title, description, language, colour, topic | the owner's `uid` |
| `recall_cards` | question and answer text, tags, optional image file id | none (content of the deck) |
| `recall_states` | FSRS state per user and card | `uid` |
| `recall_reviews` | rating, timestamps, intervals, idempotency key | `uid` |
| `recall_shares` | group id or user id and role | group/user ids |
| `recall_daily` | per-user daily aggregates (reviews, correct, minutes) | `uid` |
| `recall_imports` | filename, counters, status | `uid` |
| `recall_settings` | reminder time, theme, limits (JSON) | `uid` |

There is **no** name, email address, date of birth, grade, photo or free-text profile. Nextcloud already
knows the display name; Recall asks the server for it only when rendering a page, never stores it.

## What the class dashboard shows

Only aggregates and the single fact "reviewed / not reviewed in the last seven days". Teachers do not
see individual answers, ratings or card-level history of a student. The CSV export contains
`uid, role, reviews, correct, last_review` — no content of answers.

## Legal basis and retention

- Legal basis: performance of the contract with the school (Art. 6(1)(b) GDPR) and, for the optional
  reminder notification, consent that can be withdrawn in Settings at any time.
- Review history is kept for **3 years**, then compacted into `recall_daily` and deleted by a nightly job.
- Soft-deleted decks are purged after **30 days**.
- Imported files are deleted immediately after parsing; only derived cards and media ≤ 2 MB remain.

## Data subject rights

| Right | How |
|---|---|
| Access / portability | Settings → *Export my data* (JSON with owned decks, states, reviews, settings) |
| Erasure | Settings → *Delete my data*, or `occ recall:purge <uid>` by an administrator |
| Rectification | edit or delete cards; user settings are editable |
| Restriction | suspend cards, disable notifications |
| Objection | stop using the app; no data is processed elsewhere |

`occ recall:purge <uid>` deletes `recall_states`, `recall_reviews`, `recall_daily` and `recall_settings`
for that user. Decks owned by the user are transferred to the deletion workflow: their cards and shares
are removed with the deck. Decks shared with the user stay with their owners.

## AI-assisted import (1.1, off by default)

When an administrator enables it, PDF text is sent to the AI provider configured in Nextcloud
(`OCP\TaskProcessing`). No provider key is stored by Recall. Without an enabled provider the feature is
hidden, not broken. Generated cards are never written automatically: a human approves every card.

## Cookies and tracking

Recall sets no cookies of its own, uses no analytics, no fonts or scripts from a CDN, and works offline
with a service worker storage that contains only the app shell and the unsent review queue.

## Contact for the data protection officer

The school or organisation running the Nextcloud instance is the data controller. Recall's source is
public (AGPL-3.0-or-later); security reports go to the repository's issue tracker or the address in
`appinfo/info.xml`.
