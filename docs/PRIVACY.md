# Privacy and data protection (GDPR / DSGVO)

Recall runs inside your own Nextcloud and sends nothing to anybody else: no analytics, no CDN, no fonts or
scripts from outside, no AI service, no cookies of its own (it uses Nextcloud's session). This page says what is
stored, who can see it, and what a school has to decide. It is technical documentation, not legal advice.

## What is stored on the server

| Table | Content | Personal data |
|---|---|---|
| `recall_decks` | title, description, language, colour, school type/grade/subject | owner's user id |
| `recall_cards` | question and answer text, tags | none (content) |
| `recall_states` | FSRS state per user and card | user id |
| `recall_reviews` | rating, time, intervals, an idempotency key | user id |
| `recall_daily` | per-day counters (reviews, correct, minutes) | user id |
| `recall_shares` | deck shared with a user id or group id, role | user/group ids |
| `recall_classes` | a teacher's class: name, school type, grade, group id, study plan, settings | teacher's user id |
| `recall_live*` | Live-Quiz session, players (nickname), answers | user ids, nickname |
| `recall_imports` | file name and counters of an import | user id |
| `recall_settings` | reminder time, theme, language, optional nickname, optional school type / grade / federal state | user id |

There is no name, email address, birth date, photo or address. Nextcloud knows the display name; Recall asks for
it only when it has to show it (see below) and does not store it, except when a Live-Quiz nickname is taken from it.

**In the browser only** (never sent to the server): XP, level, streak, stickers and daily missions
(`localStorage`), the unsent offline answers (IndexedDB) and the offline copy of the decks the user chose to keep
on the device (service-worker cache). They are removed when another account signs in on the same browser.

**Reading Lens:** a pasted text is sent to your own Nextcloud, analysed in memory and not stored (no table, no log
entry by the app). Only the signed-in learner's review states are used.

## Who sees what

| Person | Sees |
|---|---|
| The learner | their own decks, schedule, statistics and history |
| The teacher (owner of a deck / class) | per learner of the class: **display name, weekly XP, number of reviews, accuracy**, and the CSV export per user id with review counts and retention for a deck; "hardest cards" as aggregates. Never the individual answers, ratings or timings. |
| Other students of a class | the weekly class board: ranking with a **nickname or an animal alias** (default: aliases; the teacher can show names; the board can be switched off) |
| Live-Quiz | players see nicknames (anonymous generated ones if the host chose "anonymous") |
| The Nextcloud administrator | the database, like everything else on the server |

## Responsibility and legal basis

The **school (or the organisation running the Nextcloud) is the controller**; Recall is software, the
maintainers receive no data. The legal basis is therefore the school's own: typically a task in the public
interest / the school's educational mandate or, for private use, the contract with the user (Art. 6(1)(e) or (b)
GDPR; in Germany the school laws of the Land). Parental consent for minors may be required under local law for
some uses (for example optional reminder notifications). Decide this with your data protection officer; Recall
helps by keeping the data small and local:

- no profiling, no advertising, no sharing with third parties, no automated decisions;
- class statistics are for the teacher only; students can opt out of names on the board through the teacher's setting;
- the optional reminders use Nextcloud notifications (no email) and can be switched off per user.

Please also run a short data protection impact assessment if you use it with children across a whole school, and
list Recall in your record of processing activities (Art. 30). A starting point: purpose "spaced-repetition
learning and class progress overview", categories "user id, learning progress counters, optional nickname", recipients
"the teacher of the class", retention "until the account or the data is deleted", technical measures "see
`SECURITY.md`".

## Retention and deletion

- Reviews and learning states are kept **until the user, a teacher-admin or the administrator deletes them**;
  there is no automatic expiry of history (it is what the schedule is built on).
- Decks deleted by their owner disappear at once and are removed for good after **30 days** (daily background job).
- Live-Quiz sessions are removed automatically a few hours after their last activity.
- Deleting a Nextcloud account removes its decks, cards, states, reviews, daily counters, classes, settings,
  imports, Live-Quiz traces and shares to that account (`UserDeletedEvent`).
- On request: `occ recall:status --purge <uid>` does the same for one user; users can erase their own learning
  data in *Settings → Delete my data*.

## Data subject rights

| Right | How |
|---|---|
| Access / portability | *Settings → Export my data*: JSON with the user's decks, states, reviews and settings |
| Erasure | *Settings → Delete my data*, account deletion, or `occ recall:status --purge <uid>` |
| Rectification | edit cards and settings; nicknames can be changed any time |
| Restriction / objection | suspend cards, switch off reminders, ask the teacher to hide names; stop using the app |

## Children

Recall asks children for nothing: no registration, no email, no free-text profile; the nickname is optional and
limited to 20 letters/digits. The playful parts (XP, levels, mascot, games) have no purchases, no chat, no
messages between users, no external links and no time pressure beyond the game timers; confetti and animations
respect the system "reduce motion" setting. The Live-Quiz can run with generated anonymous nicknames.

## Contact

The school or organisation running the Nextcloud is the contact for data subjects. Security reports go to the
issue tracker of the repository (`appinfo/info.xml`).
