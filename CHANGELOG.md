# Changelog

All notable changes to this project will be documented in this file.
Format based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), versioning follows
[Semantic Versioning](https://semver.org/spec/v2.0.0.html).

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
- Library covers every school type, grade and subject: 217 decks with 3,584 cards (Grundschule 1–4, Sekundarstufe I 5–10, Oberstufe 11–13, Berufsschule, Hochschule, Weiterbildung). Math decks are generated per grade with computed answers.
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
