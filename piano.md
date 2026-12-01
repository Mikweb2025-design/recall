# Recall — stato rispetto a DESIGN.md (01.12.2026)

## Fatto
- Backend Nextcloud completo: decks, cards, review (FSRS-6, cram, idempotenza client_id), quiz, import (CSV/Anki/PDF), condivisioni, statistiche, impostazioni, ReminderJob, cleanup utente, comando `occ recall:status`.
- Frontend vanilla JS (nessun build): shell, mazzi, carte, classe, quiz, review, stats, import, impostazioni, PWA/offline queue, i18n en/de/it (460 chiavi).
- Compatibile NC 35 (IURLGenerator, IAppManager). Test: 32 test / 101 assert. `bin/pack.sh` = lint + test + tarball.
- Deploy su live.mikweb.eu (NC 35.0.3 AIO): app abilitata, asset serviti (200), migrazione ok.

## Da fare
- Smoke test autenticato in browser (login utente): liste, review, stats, import, impostazioni.
- Fix minori dell'audit: race `viewDeck`, 409 su `purge`/`duplicate_card`, `ReminderJob` fuso orario, paginazione `Store::cards`, `QuizPaper` rispetta `answers`.
- Verifica visiva CSS (alcune classi BEM nuove potrebbero non avere stile).
- Screenshot, pubblicazione App Store Nextcloud, release GitHub.
