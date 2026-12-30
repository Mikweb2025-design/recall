# Changelog

All notable changes to this project will be documented in this file.
Format based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), versioning follows
[Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.7.0] - 2026-12-30

### Added
- **Blank Page** (Leeres Blatt / Foglio bianco): free recall, the "blurting" method. Write everything you remember about
  a deck with nothing in front of you: every card is a dot, and it lights up the moment its term or short answer is on
  the page, with a thread joining them in the order you remembered them. "Give me a spark" shows a first letter. When
  you are done: how many came from memory, how many FSRS expected you to answer if asked, your blind spots (90 % or
  more when asked, but not written), the difference to your last page, and a rescue round for up to 10 forgotten cards
  (saved as normal reviews). Reachable from the navigation and from every deck.
- Honest by design: matching is by spelling (umlauts and accents are forgiven, common endings and one typo in a long
  word too), cards with only long sentences cannot be found and are ticked by hand, and what you tick yourself is said.
  Cards written after a spark do not count as from memory.
- `GET /api/blank?deck=ID`: a readable deck and your own review states only, at most 1,200 cards. The matching runs in
  the browser, so what you write never reaches the server; only the list of remembered card ids is kept in this
  browser for the comparison. No database change.

## [1.6.0] - 2026-12-26

### Added
- **Twin Cards** (Zwillingskarten / Carte gemelle): finds the cards you are likely to mix up, because their questions
  or answers look almost the same (affect / effect, pero / perro, 476 / 467). Families of two to four are shown side by
  side with the differing letters lit, your chance of remembering each one today and how often you forgot it; families
  that already tripped you come first. A duel asks which answer belongs to which question and shows at once what you
  mixed up. Reachable from the navigation and from every deck.
- Honest by design: found by spelling inside one deck only (words that most cards share are ignored), similar meanings
  are not detected, and the duel is multiple choice, so it never changes the review schedule.
- `GET /api/twins?deck=ID`: readable decks and your own review states only, at most 8,000 cards and 40 families.
  Nothing is stored and there is no database change.

## [1.5.0] - 2026-12-23

### Added
- **Reading Lens** (Leselupe / Lente di lettura): paste any text and every short term of your cards (and every cloze
  answer) lights up by the chance FSRS gives for remembering it today. A slider and a time-lapse show how the page fades
  over 90 days without reviews. A warm-up refreshes the weak terms on the spot (saved as normal reviews) and the page
  brightens with each answer. Words without a card can be turned into cards, with their sentence as an example.
- Honest by design: the percentage is about your card terms only, never about the whole text; other word forms are
  matched by common endings and said so; words without a card are listed as unknown to Recall, not to you.
- `POST /api/lens` (CSRF protected, rate limited): readable decks and your own review states only, at most 20,000
  characters and 20,000 cards. The text is analysed in memory and never stored. No database change.

## [1.4.0] - 2026-12-23

### Added
- **Memory Clock** (Gedächtnisuhr / Orologio della memoria): a 24-hour dial of your own memory. Every answer given
  after a pause of at least half a day is compared with the chance FSRS had predicted for that card, so easy and hard
  cards count fairly. It names your strongest and weakest hours, shows the latest answers behind each hour, and tells
  after how many cards in a row your recall drops. One tap sets the daily reminder to the strongest hour.
- Honest by design: no verdict below 60 memory tests, "no measurable difference" when that is the result, and answers
  uploaded later from offline use are left out because their real time is unknown.
- `GET /api/clock?deck=ID&tz=ZONE`, only your own reviews of decks you can still read, last 365 days. Nothing is stored
  and there is no database change.

## [1.3.0] - 2026-12-22

### Added
- **Memory Garden** (Gedächtnisgarten / Giardino della memoria): every deck is a garden and every card a plant drawn
  from its real FSRS state. Stability decides the stage (seed, sprout, flower, bush, tree), today's chance of
  remembering decides how fresh it looks, and a stake with ties marks cards that were forgotten before. A plant keeps
  its look, because it is derived from the card id.
- A time slider and a time-lapse show the next 90 days, either without any further review or with daily reviews, each
  with the expected number of remembered cards and the reviews it takes. The model is the one of Exam Runway.
- Tap a plant for its card, its chance today, its next review and a button to review just that card. "Water the
  garden" reviews the due cards, the most forgotten first. A list view shows the same information as a table.
- `GET /api/garden?deck=ID`; `GET /api/review/next` accepts `card` and `focus=wilted`. Only your own review states are
  used, also in shared decks. Nothing is stored and there is no database change.
- `tests/frontend/run.js`: first unit tests for browser code, run by `bin/pack.sh`.

### Fixed
- Deck Doctor: tapping a card now opens that card in its deck (the link used the card id as the deck id).
- Session complete: numbers and labels in the tiles no longer run together.

## [1.2.0] - 2026-12-20

### Added
- **Deck Doctor** (Deck-Arzt / Dottore del mazzo): a check-up of one deck. Finds leeches (cards that keep
  coming back), duplicate questions, giveaways (the answer repeats the question), overlong fronts and
  unseen cards, condenses them into a 0–100 health score with a grade, and links every finding to the
  card editor. New `GET /api/doctor?deck=ID`, `lib/Domain/DeckDoctor.php`, `js/rc-doctor.js`,
  `css/doctor.css`, `tests/Domain/DeckDoctorTest.php`.

## [1.1.1] - 2026-12-20

### Changed
- New headline picture for the Nextcloud App Store ("Remember it. Pass it.": flashcards, memory curve to the exam date and
  the exam-runway, due-today, pace and class cards) and a fresh screenshot order. No code changes. Source in
  `docs/screenshots/src/store-hero.html`.

## [1.1.0] - 2026-12-20

### Added
- **Exam Runway** (Exam Runway / Prüfungs-Rampe / Pista d'esame): pick a deck and an exam date, and Recall
  plays the days forwards with the real FSRS-6 model — new cards introduced each morning, everything due
  reviewed as "Good". It reports how much of the deck you would still remember on the exam morning, the
  smallest daily pace of new cards that reaches your target retention (80/90/95%), the total reviews and
  focused minutes, the busiest day, and a memory curve next to the "stop now" decay. Verdicts are honest:
  ready, tight, or not realistic. Nothing is stored; the plan is computed on request (`GET /api/exam`).

### Changed
- Home hero redesigned: the due count is now one big number, the accuracy ring sits on the right, the daily
  quests became a foot strip, and an Exam Runway chip shows the days left to your exam date. All store
  screenshots regenerated in the same style, plus a new Exam Runway shot.

## [1.0.0] - 2026-12-08

First App Store release. Full QA on Nextcloud 35 and 32, security review (`docs/SECURITY.md`), content and
licence audit (`docs/LICENSES.md`, `library/README.md`).

### Fixed
- The year heatmap and the 30-day forecast never drew anything (SVG elements were created in the HTML namespace).
- Anki `.apkg` import failed with an error for every package; a failed import no longer leaves an empty deck.
- Deck page: stat numbers were tiny and the card phase dot was invisible.
- Level-up and chest dialogs close with Escape; toasts no longer cover the bottom bar on phones; audio no longer
  logs a browser warning before the first tap; file input has a label; no more duplicate Permissions/Feature-Policy header.
- Default language is the server language (English) instead of German for users without a language setting.
- Invalid app category in `info.xml` replaced (the store would have rejected `education`).

### Security and privacy
- Live-Quiz join codes: throttled lookups (429), question text only for joined players.
- Share target search needs the share permission; shares validate user/group; class CSV is owner-only (formula-safe).
- Strict rating validation, per-user idempotency key, race-safe review insert; deck and card limits.
- Account deletion also removes Live-Quiz traces and shares; daily cleanup job (30-day purge of deleted decks).
- Shared computers: offline caches, queue and local progress are wiped when another account signs in.
- Tests: 52 unit/permission tests (Anki zip bomb and path traversal included).

### Added
- First-run onboarding with a one-tap demo deck; "review before classroom use" note in the library.
- Friendly translated error messages (de/en/it).
- Documentation: `docs/SECURITY.md`, `docs/LICENSES.md`, `library/README.md`, rewritten `docs/PRIVACY.md`.

## [0.9.0]

### Added
- Four new games built from any deck, made for younger learners: Balloon Pop (pop the balloon with the right answer before it flies away), Rocket Race (beat the UFO to the moon), Letter Jumble (build the answer from shuffled letter tiles, with hints) and Whack-a-Mole (bonk the mole holding the right answer).
- Hearts, particle bursts, stars and XP for every new game; reduced-motion friendly.

## [0.8.3]

### Added
- Live quiz: the host can "play along" in a second tab (answering like a student) while the first tab stays the board; hint on the host screen that students answer on their own device.

### Fixed
- Live quiz starts without players, students can join late, identical toasts no longer stack.

## [0.8.1]

### Added
- Live quiz builder (`#/live/new`): combine cards from several of your decks and from the library, tick or untick single cards, add your own questions (one per line), choose number of questions, seconds, order and class. Wrong answer options come from all selected sources.

## [0.8.0]

### Added
- Library covers every school type, grade and subject: 183 decks with 3,039 cards (Grundschule 1–4, Sekundarstufe I 5–10, Oberstufe 11–13, Berufsschule, Hochschule, Weiterbildung). Math decks are generated per grade with computed answers.
- A deck fits all school types of its stage (e.g. Sek I decks for Haupt-, Real-, Gesamtschule, Gymnasium and Förderschule); university, vocational and adult decks fit every semester / year.
- `bin/build-library.js`: builds `js/rc-library.js` from `library/*.json`, validates every deck and reports coverage gaps.

## [0.7.1]

### Added
- Library: 34 ready-made decks with 545 cards (was 15 / 165). New: Der/die/das, Plus und Minus bis 100, Tiere und Pflanzen, Englisch Grundschule, Bundesländer, Irregular verbs, Flächen und Körper, Organe, Säuren und Basen, Das antike Rom, Grundgesetz, Spanisch A1, Ableitungsregeln, Genetik, Stylistic devices, Literaturepochen, Buchführung, Psychologie, Statistik. Einmaleins, Hauptstädte Europas, Elemente, Englisch 5 and Latein extended.

## [0.7.0]

### Added
- Roles managed by the Nextcloud admin (Recall → Verwaltung): teacher groups, individual teachers, admins as teachers, student groups, and student permissions (create decks, import, share, mini-games, host live quiz, print quiz). Optional "open" mode where users pick their role.
- Server-side enforcement of all permissions (403 for forbidden actions); menus and buttons follow the role.
- Teacher cockpit on the home screen (classes, students, active this week, reviews, goal per class, quick actions).
- Class statistics for teachers: every student with weekly XP, reviews and accuracy, plus the hardest cards of the last 14 days.
- Link from the Nextcloud admin settings to the Recall administration page.

## [0.6.1]

### Fixed
- "CSRF check failed" on phones after logging in again: the app fetches a fresh token from Nextcloud at start and retries once.

## [0.6.0]

### Added
- Review all due cards from every deck in one mixed session (home button and banner).
- Global search over all cards (questions, answers, tags), `/` shortcut, highlighted matches.
- Card of the day on the home screen (flip card, shuffle).
- Quick entry: paste many cards at once (question ; answer per line).
- Light/dark toggle, keyboard shortcut sheet (`?`, `g d`, `g r`, `g p`, `g s`).
- Visual polish: animated aurora backdrop, glass sidebar and top bar, floating tab bar on phones, 3D tilt and shine on cards.

### Fixed
- Service worker CSP allowed no network access (blank pages / "offline" on iPhone).

## [0.5.0]

### Changed
- Recall is now a standalone page, independent of the Nextcloud 35 layout: runs on iPhones where Nextcloud itself reports "unsupported browser", strict CSP, own colour tokens (light/dark), safe areas, link back to Nextcloud.

## [0.4.1]

### Fixed
- Blank screen / stuck offline page on some phones: service worker no longer intercepts online navigation, updates immediately; new rescue screen with error details and "clear cache and reload".

## [0.4.0]

### Added
- Live quiz for classes: the teacher starts a timed multiple-choice quiz, students join with a 6-digit code or link, live ranking and podium.
- QR codes (offline generator): app link on the phone page, class link for the whiteboard, download and print.
- Play worlds by school level: Adventure (Grundschule), Arena (Sek I), Focus (Oberstufe, Beruf, Uni) with their own colours, titles and tone; override in the settings.
- Daily chest with a collectible sticker album, focus timer (pro world), cheers during reviews (10/25/50/100 cards).
- Class weekly goal with milestone rewards, class ranking with animal aliases or names (teacher decides), nicknames.
- Student class page with a learning path (Lernpfad) and "My classes" on the home screen.

## [0.3.0]

### Added
- PWA section "Auf dem Handy": install guide (iOS/Android), install banner, offline decks, update notice, hardened service worker, manifest with shortcuts.
- Review on phones: swipe gestures, read-aloud (speech synthesis), type-your-answer mode.
- German school catalogue: 16 Bundesländer, Schulformen from Grundschule to Universität, Klassenstufen/Semester, 28 Fächer, curriculum topic suggestions.
- Deck metadata (Schulform, Klasse, Fach) with filters and badges; more card languages (fr, es, la, tr, ru, pl, ...).
- Klassen for teachers: study plan (topics with due dates and linked decks), pace and goals per class, student group sharing, exam countdown.
- Template library (Bibliothek) with 15 ready-made decks, one-click copy into a class.
- School profile in the settings (student/teacher, Bundesland, Schulform, Klasse); "For your class" suggestions on the home screen.

## [0.2.0]

### Added
- Fun layer: XP, levels, streak flame, daily quests, 16 achievements, combo, confetti, sounds, mascot "Reco".
- Mini-games: Memory, Lightning (true/false), Boss Battle.
- New hero on the home screen, achievements page, livelier visual design.

### Fixed
- Main page 500, review/deck stats 500, review route, hidden chips.

## [Unreleased]

### Added
- App skeleton: `info.xml`, routes, `Application`, page controller, base i18n.
- FSRS-6 scheduling engine and daily queue (in progress).
- Deck and card management, review session, session summary.
- Sharing with Nextcloud users and groups (learner / editor roles).
- CSV and Anki `.apkg` import.
- Statistics: heatmap, monthly trend, 30-day forecast.
- Printable quiz (A4).
- Offline PWA with IndexedDB sync queue.
- German, English and Italian translations.

[Unreleased]: https://github.com/Mikweb2025-design/recall/commits/main
