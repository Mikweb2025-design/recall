# Recall — stato rispetto a DESIGN.md (01.12.2026)

## Fatto
- Backend Nextcloud completo: decks, cards, review (FSRS-6, cram, idempotenza client_id), quiz, import (CSV/Anki/PDF), condivisioni, statistiche, impostazioni, ReminderJob, cleanup utente, comando `occ recall:status`.
- Frontend vanilla JS (nessun build): shell, mazzi, carte, classe, quiz, review, stats, import, impostazioni, PWA/offline queue, i18n en/de/it (460 chiavi).
- Compatibile NC 35 (IURLGenerator, IAppManager). Test: 32 test / 101 assert. `bin/pack.sh` = lint + test + tarball.
- Deploy su live.mikweb.eu (NC 35.0.3 AIO): app abilitata, asset serviti (200), migrazione ok.

- Fix: route review, parsing `/api/decks`, checkbox CSS, `ReminderJob` nel fuso utente, `QuizPaper` rispetta `answers`. Verifica visiva con API finta (mazzi, mazzo, review, stats, impostazioni).

- Bug trovati col test su NC reale e corretti: pagina principale 500 (`$theme` riservato nei template), `PARAM_FLOAT` inesistente (review 500), `quoteColumnName` (stats mazzo 500), chip Offline sempre visibile.

- v0.2.0 "Fun": XP, 10 livelli con titoli, serie con fiamma, combo, 3 missioni giornaliere, 16 traguardi, coriandoli, suoni (WebAudio), mascotte Reco, hero in home, pagina Traguardi, mini-giochi Memory / Lampo / Boss Battle, restyling (gradienti, glass, animazioni, mobile). Testato su NC 35 locale.

- v0.3.0: sezione PWA, extra mobile (swipe, voce, digita risposta), catalogo scuole tedesche, Klassen insegnanti con piano di studio, Bibliothek con 15 modelli, profilo scuola nelle impostazioni. Testato su NC 35 locale (migrazione 0002 inclusa).

- v0.4.0: Live-Quiz di classe (codice a 6 cifre, podio), QR code offline (app e classe), mondi per livello (Grundschule/Sek I/Pro), Tageskiste + figurine, Fokus-Timer, obiettivo settimanale e classifica di classe, Lernpfad per studenti. Migrazione 0003.

- v0.5–0.6: pagina standalone (funziona su iPhone), CSP del service worker corretta, ripasso misto di tutti i mazzi, ricerca globale, carta del giorno, inserimento rapido, tema chiaro/scuro, scorciatoie, grafica aurora/vetro.

- v0.7.0: ruoli gestiti dall'admin (gruppi/utenti insegnanti, permessi studenti), controlli lato server, cockpit insegnante, statistiche di classe con carte difficili.

## Da fare
- Smoke test su live da loggato (stesso test già superato su NC 35 locale: pagina, mazzi, carte, review con idempotenza, cram, stats, quiz, condivisioni, impostazioni).
- Screenshot, pubblicazione App Store Nextcloud, release GitHub.
