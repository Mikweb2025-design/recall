# Recall — documento di progettazione

> Flashcard a ripetizione spaziata, native in Nextcloud. Per scuole, insegnanti e famiglie.
> Versione del documento: 1.0 · Data: 01.12.2026 · Autore: Daniele Michelin
> Stato: pronto per l'implementazione · Licenza prevista: AGPL-3.0-or-later

---

## 1. Sintesi

**Recall** è un'app Nextcloud che trasforma un mazzo di flashcard in un piano di ripasso giornaliero.
Lo studente apre l'app sul telefono (PWA installabile, funziona offline), risponde a una card alla volta e
l'algoritmo **FSRS** decide quando ripresentarla. L'insegnante condivide il mazzo con un gruppo Nextcloud,
importa materiale da Anki/CSV/PDF e vede quali concetti la classe sbaglia.

**Perché esiste**

| Alternativa | Limite |
|---|---|
| Anki | Motore ottimo, ma client datato, sincronizzazione su AnkiWeb (server di terzi), condivisione via file/link pubblici |
| Quizlet | A pagamento, pubblicità, contenuti su server di terzi, nessun controllo per la scuola |
| Carta e penna | Nessuna pianificazione, nessuna statistica, nessuna condivisione |
| Nextcloud App Store | **Nessuna app di flashcard** su 1.032 app pubblicate (verificato il 01.12.2026) |

**Proposta di valore in una riga:** *il mazzo della classe resta nella nuvola della scuola, lo studente ripassa
15 minuti al giorno invece di due ore la sera prima.*

---

## 2. Obiettivi e non-obiettivi

### Obiettivi (1.0)

1. Ripasso giornaliero corretto con FSRS, persistito lato server.
2. PWA offline installabile su iOS/Android, senza app store.
3. Mazzi condivisi con gruppi Nextcloud, con ruoli distinti.
4. Import da Anki (`.apkg`), CSV/TSV e generazione assistita da PDF.
5. Cruscotto insegnante: adesione, concetti critici, andamento classe.
6. Grafica curata (card 3D, heatmap, anelli animati), tema scuro, mobile 390 px, WCAG 2.2 AA.
7. Tedesco, inglese, italiano completi.
8. Pubblicazione su App Store Nextcloud + deploy su `live.mikweb.eu`, come le altre quattro app.

### Non-obiettivi (1.0)

- Chat, forum, video: si usano Talk/Collectives.
- Contenuti editoriali pronti (mazzi venduti): nessun marketplace nella 1.0.
- AI cloud: nessuna chiamata a servizi esterni; solo il provider AI configurato in Nextcloud, opt-in.
- App mobile nativa: la PWA copre il caso d'uso.
- Gamification sociale (classifiche tra studenti): rimandata, rischio privacy e pressione.

---

## 3. Utenti e ruoli

| Ruolo | Chi | Può |
|---|---|---|
| **Learner** | studente, figlio, chiunque | ripassare i mazzi condivisi con lui, vedere le proprie statistiche, segnalare una card errata |
| **Editor** | insegnante, genitore, tutor | creare/modificare card, importare, condividere con gruppi, vedere il cruscotto della classe |
| **Owner** | creatore del mazzo | tutto quanto sopra + eliminare il mazzo, cambiare i permessi, trasferire la proprietà |
| **Admin** | amministratore Nextcloud | impostazioni globali: AI on/off, limite card per mazzo, retention dei dati aggregati |

Un utente è Owner dei propri mazzi e Learner di quelli altrui: i ruoli sono **per mazzo**, non globali.
Nessun ruolo richiede un nuovo gruppo Nextcloud: si usano i gruppi esistenti.

---

## 4. Casi d'uso principali

### 4.1 Studente — il ripasso quotidiano

1. Notifica alle 16:00: "12 card ti aspettano · ~4 min".
2. Apre la PWA (anche offline in treno).
3. Vede il mazzo "Storia — Rivoluzione francese", preme **Ripassa**.
4. Card: *"In che anno inizia la Rivoluzione francese?"* → tocca → *"1789"*.
5. Valuta: **Ancora** (ha sbagliato). L'app mostra "tra 1 minuto" e abbassa la stabilità.
6. Prossima card, giusta, **Facile** → "tra 24 giorni".
7. Fine sessione: riepilogo (12 card, 9 giuste, 3 da rivedere), heatmap aggiornata, streak a 14 giorni.

### 4.2 Insegnante — preparare la classe al compito

1. Crea il mazzo "Impero romano".
2. Carica la dispensa PDF → l'AI locale propone 24 domande/risposte.
3. Corregge 3 card, ne scarta 2, salva 19.
4. Condivide il mazzo con il gruppo `10b` in modalità *Learner*.
5. Il giorno dopo apre il cruscotto: 21/24 studenti hanno ripassato; la card "Data di Teodosio" è sbagliata dal 68%.
6. Genera un quiz stampabile con le 10 card peggiori per la lezione in classe.

### 4.3 Genitore — il mazzo di famiglia

1. Crea il mazzo "Capitali d'Europa" (12 card a mano, in 5 minuti).
2. Lo condivide con l'utente del figlio (share diretto, non gruppo).
3. Riceve un promemoria solo se il figlio non ripassa da 3 giorni.

---

## 5. Schermate

Naming e struttura delle route:

| # | Schermata | Route | Contenuto | Stati |
|---|---|---|---|---|
| 1 | **Mazzi** | `/#/` | griglia di card-mazzo (titolo, card totali, anello di padronanza, "oggi: n"), filtro *tutti / miei / condivisi*, pulsante **Crea** | loading skeleton, vuoto con illustrazione "Crea il tuo primo mazzo", errore con retry |
| 2 | **Dettaglio mazzo** | `/#/deck/{id}` | elenco card con ricerca, anteprima, contatore per stato (nuovo/imparo/consolidato), pulsanti *Ripassa*, *Cram*, *Modifica*, *Condividi*, *Statistiche* | vuoto "ancora nessuna card", nessun permesso di modifica |
| 3 | **Ripasso** | `/#/review/{deckId}` | una card al centro, flip 3D, 4 pulsanti con anteprima intervallo, barra di avanzamento, contatore "7/12", scorciatoie 1–4 | pausa, sessione terminata, offline |
| 4 | **Riepilogo sessione** | `/#/review/{deckId}/done` | card totali, giuste/sbagliate, tempo, intervallo medio, streak, card da rivedere | — |
| 5 | **Statistiche** | `/#/stats` | heatmap 365 giorni, andamento per mese, distribuzione per mazzo, previsione dei prossimi 30 giorni | vuoto "ripassa per vedere i dati" |
| 6 | **Editor card** | `/#/deck/{id}/edit` | lista modificabile, editor fronte/retro (Markdown limitato), tag, immagine opzionale, anteprima live | salvataggio automatico, conflitto |
| 7 | **Crea / modifica mazzo** | `/#/deck/new` | titolo, descrizione, lingua, argomento, colore, condivisione | — |
| 8 | **Condivisione** | modale | gruppi Nextcloud con permesso Learner/Editor, utenti singoli, link di sola lettura opzionale (opt-in) | ricerca gruppi, nessun risultato |
| 9 | **Cruscotto classe** | `/#/deck/{id}/class` | adesione, card critiche (top 10), studenti inattivi, esportazione CSV | solo Owner/Editor |
| 10 | **Import** | `/#/import` | dropzone `.apkg`/`.csv`/`.pdf`, mappatura colonne, anteprima delle prime 5 card, rapporto finale (importate/scartate/errori) | upload, parsing, parziale |
| 11 | **Impostazioni** | `/#/settings` | ora del promemoria, notifiche on/off, limite giornaliero, tema, lingua, esporta i miei dati / cancella | — |
| 12 | **Quiz stampabile** | `/#/deck/{id}/quiz` | selezione card (critiche / casuali / per tag), foglio A4 con risposte in fondo | anteprima stampa |

Navigazione: barra inferiore a icone su mobile (Mazzi · Ripasso · Statistiche · Impostazioni), sidebar su desktop.
Ogni schermata ha titolo, `aria-live` per i cambi di stato e focus management dopo ogni transizione.

---

## 6. Funzionalità per versione

### 1.0 — MVP pubblicabile
- [x] Mazzi, card, tag, ricerca
- [x] Motore FSRS, sessione di ripasso, riepilogo
- [x] PWA offline con coda di sincronizzazione
- [x] Condivisione con gruppi/utenti, ruoli
- [x] Cruscotto classe (adesione + card critiche)
- [x] Import CSV/TSV e Anki `.apkg`
- [x] Promemoria giornaliero via notifica Nextcloud + job
- [x] Statistiche (heatmap, andamento, previsione)
- [x] i18n de/en/it, tema scuro, accessibilità AA
- [x] Quiz stampabile

### 1.1
- Generazione card da PDF con AI locale (approvazione obbligatoria)
- Import da Fogli/Excel via URL pubblica (opt-in admin)
- Mazzi condivisi tra istanze (federazione) — solo studio, no dati
- Editor Cloze (`{{c1::...}}`)

### 1.2
- Ottimizzazione FSRS per utente dai dati reali (21 parametri)
- Deck marketplace opzionale (solo se richiesto dalla community)
- Integrazione Deck/Tasks: card sbagliate → task
- Talk: sessione di ripasso condivisa in una stanza

---

## 7. Architettura tecnica

### 7.1 Stack

| Livello | Scelta | Motivo |
|---|---|---|
| Backend | PHP 8.1+, Nextcloud App Framework | obbligatorio nell'ecosistema, stesso stack delle altre app |
| DB | MySQL/MariaDB/PostgreSQL via `IDBConnection` + Migration | portabilità Nextcloud |
| Frontend | JS vanilla ES2020, CSS custom properties, SVG | zero build step, stesso approccio di Paperflow/TimeGuardian |
| Offline | Service Worker + IndexedDB | PWA senza dipendenze |
| Test | runner PHP custom (`tests/run.php`) + test frontend Node + Playwright e2e | coerente con gli altri repo |
| AI (1.1) | `OCP\TaskProcessing` / provider testo configurato | nessuna chiave esterna, opt-in |

Compatibilità: Nextcloud **31–35**, PHP **8.1+**, 64 bit.

### 7.2 Struttura del repository

```
recall/
├── appinfo/
│   ├── info.xml
│   ├── routes.php
│   └── icons/
├── lib/
│   ├── AppInfo/Application.php
│   ├── Controller/          PageController, DeckController, ReviewController,
│   │                        ImportController, ShareController, StatsController,
│   │                        SettingsController, QuizController
│   ├── Db/                  DeckMapper, CardMapper, ReviewMapper, ShareMapper,
│   │                        DailyStatMapper, ImportMapper
│   ├── Domain/              Fsrs.php, Scheduler.php, AnkiPackage.php, CsvImport.php,
│   │                        PdfCards.php, Mastery.php, Heatmap.php, QuizPaper.php,
│   │                        Validator.php, Text.php
│   ├── Migration/           Version0001…, Version0002…
│   ├── Service/             DeckService, ReviewService, ShareService, ImportService,
│   │                        StatsService, SettingsService, Notifier.php
│   ├── BackgroundJob/       ReminderJob.php, OptimizeJob.php (1.2)
│   ├── Notification/        Notifier.php
│   ├── Command/             RecallStatus.php, RecallOptimize.php (1.2)
│   └── Settings/            Admin.php, AdminSection.php, Personal.php
├── css/                     recall.css, rc-review.css, rc-charts.css
├── js/                      rc-core.js, rc-app.js, rc-review.js, rc-editor.js,
│                            rc-import.js, rc-charts.js, rc-i18n.js, rc-sw.js
├── img/                     icone PWA 180/192/512, illustrazioni SVG
├── l10n/                    de.json, en.json, it.json
├── templates/               index.php
├── docs/                    INSTALL.md, API.md, screenshots/
├── tests/
│   ├── run.php, bootstrap.php, TestCase.php
│   ├── Domain/              FsrsTest, SchedulerTest, AnkiPackageTest, CsvImportTest,
│   │                        MasteryTest, QuizPaperTest
│   ├── Service/             mock DB, ReviewServiceTest, ShareServiceTest
│   ├── frontend/            run.js, harness.html
│   └── e2e/                 playwright/
├── bin/                     pack.sh, deploy.sh, make-screenshots.sh, demo-deck.py
├── CHANGELOG.md
├── README.md
└── LICENSE
```

### 7.3 Registrazione

`appinfo/info.xml`:

```xml
<id>recall</id>
<name>Recall</name>
<namespace>Recall</namespace>
<category>education</category>
<category>organization</category>
<dependencies>
  <php min-version="8.1"/>
  <nextcloud min-version="31" max-version="35"/>
</dependencies>
<background-jobs>
  <job>OCA\Recall\BackgroundJob\ReminderJob</job>
</background-jobs>
<commands>
  <command>OCA\Recall\Command\RecallStatus</command>
</commands>
<settings>
  <admin>OCA\Recall\Settings\Admin</admin>
  <admin-section>OCA\Recall\Settings\AdminSection</admin-section>
  <personal>OCA\Recall\Settings\Personal</personal>
</settings>
<navigations>
  <navigation role="user">
    <name>Recall</name>
    <route>page#index</route>
    <icon>app.svg</icon>
  </navigation>
</navigations>
```

`appinfo/routes.php` (estratto):

```php
return [
	'routes' => [
		['name' => 'page#index',        'url' => '/',                 'verb' => 'GET'],
		['name' => 'page#asset',        'url' => '/asset/{file}',     'verb' => 'GET',
		 'requirements' => ['file' => 'manifest\.webmanifest|sw\.js|icon-(180|192|512)\.png']],

		['name' => 'deck#list',         'url' => '/api/decks',        'verb' => 'GET'],
		['name' => 'deck#create',       'url' => '/api/decks',        'verb' => 'POST'],
		['name' => 'deck#get',          'url' => '/api/decks/{id}',   'verb' => 'GET', 'requirements' => ['id' => '\d+']],
		['name' => 'deck#update',       'url' => '/api/decks/{id}',   'verb' => 'PUT', 'requirements' => ['id' => '\d+']],
		['name' => 'deck#delete',       'url' => '/api/decks/{id}',   'verb' => 'DELETE', 'requirements' => ['id' => '\d+']],

		['name' => 'card#list',         'url' => '/api/decks/{id}/cards',    'verb' => 'GET'],
		['name' => 'card#create',       'url' => '/api/decks/{id}/cards',    'verb' => 'POST'],
		['name' => 'card#update',       'url' => '/api/cards/{cardId}',      'verb' => 'PUT'],
		['name' => 'card#delete',       'url' => '/api/cards/{cardId}',      'verb' => 'DELETE'],

		['name' => 'review#next',       'url' => '/api/review/next',   'verb' => 'GET'],
		['name' => 'review#answer',     'url' => '/api/review',        'verb' => 'POST'],
		['name' => 'review#session',    'url' => '/api/review/session','verb' => 'POST'],
		['name' => 'review#summary',    'url' => '/api/review/{id}/summary', 'verb' => 'GET'],

		['name' => 'share#list',        'url' => '/api/decks/{id}/shares', 'verb' => 'GET'],
		['name' => 'share#create',      'url' => '/api/decks/{id}/shares', 'verb' => 'POST'],
		['name' => 'share#delete',      'url' => '/api/shares/{shareId}',  'verb' => 'DELETE'],

		['name' => 'stats#me',          'url' => '/api/stats',         'verb' => 'GET'],
		['name' => 'stats#classDeck',   'url' => '/api/decks/{id}/class', 'verb' => 'GET'],
		['name' => 'stats#classCsv',    'url' => '/api/decks/{id}/class.csv', 'verb' => 'GET'],

		['name' => 'import#anki',       'url' => '/api/import/anki',   'verb' => 'POST'],
		['name' => 'import#csv',        'url' => '/api/import/csv',    'verb' => 'POST'],
		['name' => 'import#pdf',        'url' => '/api/import/pdf',    'verb' => 'POST'],
		['name' => 'import#status',     'url' => '/api/import/{id}',   'verb' => 'GET'],

		['name' => 'quiz#build',        'url' => '/api/decks/{id}/quiz','verb' => 'POST'],
		['name' => 'quiz#print',        'url' => '/api/decks/{id}/quiz.pdf', 'verb' => 'GET'],

		['name' => 'settings#get',      'url' => '/api/settings',      'verb' => 'GET'],
		['name' => 'settings#save',     'url' => '/api/settings',      'verb' => 'POST'],
	],
];
```

### 7.4 Ciclo di vita di una richiesta

```
Browser (PWA) → Controller → Service → Mapper → DB
                    │            │
                    │            └─ Domain (FSRS, Scheduler): puro, senza I/O, testabile
                    └─ IL10N, IUserSession, IGroupManager, INotificationManager
```

Regole:
- **Domain** non importa `OCP\*` (solo PHP puro). Ogni funzione è deterministica e testabile senza DB.
- **Service** orchestra, verifica permessi, scrive `recall_reviews` e aggiorna le statistiche giornaliere.
- **Mapper** usa `IQueryBuilder` con query parametrizzate; niente SQL concatenato.
- **Controller** valida l'input, traduce gli errori in HTTP 400/403/404, non contiene logica.

---

## 8. Modello dati

Prefisso Nextcloud: `oc_` (gestito automaticamente). Nomi logici sotto.

### 8.1 Tabelle

```sql
-- Mazzi
CREATE TABLE recall_decks (
  id            BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  uid           VARCHAR(64) NOT NULL,              -- proprietario
  title         VARCHAR(200) NOT NULL,
  description   TEXT NULL,
  lang          VARCHAR(5) NOT NULL DEFAULT 'de',  -- lingua delle card
  color         VARCHAR(7) NOT NULL DEFAULT '#14b8a6',
  topic         VARCHAR(80) NULL,
  daily_limit   SMALLINT UNSIGNED NOT NULL DEFAULT 100,
  created_at    INT UNSIGNED NOT NULL,
  updated_at    INT UNSIGNED NOT NULL,
  deleted_at    INT UNSIGNED NULL,                 -- soft delete 30 giorni
  INDEX idx_recall_decks_uid (uid, deleted_at)
);

-- Card
CREATE TABLE recall_cards (
  id            BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  deck_id       BIGINT UNSIGNED NOT NULL,
  front         TEXT NOT NULL,
  back          TEXT NOT NULL,
  tags          VARCHAR(255) NULL,                 -- "geschichte,revolution"
  media         VARCHAR(255) NULL,                 -- fileid immagine opzionale
  source        VARCHAR(20) NOT NULL DEFAULT 'manual', -- manual|csv|anki|pdf|ai
  checksum      CHAR(40) NOT NULL,                 -- sha1(normalize(front))
  created_at    INT UNSIGNED NOT NULL,
  updated_at    INT UNSIGNED NOT NULL,
  INDEX idx_recall_cards_deck (deck_id),
  UNIQUE KEY uniq_recall_cards_checksum (deck_id, checksum),
  CONSTRAINT fk_recall_cards_deck FOREIGN KEY (deck_id) REFERENCES recall_decks(id) ON DELETE CASCADE
);

-- Stato di ripasso per utente e card (il cuore FSRS)
CREATE TABLE recall_states (
  id            BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  uid           VARCHAR(64) NOT NULL,
  card_id       BIGINT UNSIGNED NOT NULL,
  stability     DOUBLE NOT NULL DEFAULT 0,         -- giorni
  difficulty    DOUBLE NOT NULL DEFAULT 0,         -- 1..10
  reps          INT UNSIGNED NOT NULL DEFAULT 0,
  lapses        INT UNSIGNED NOT NULL DEFAULT 0,
  state         TINYINT UNSIGNED NOT NULL DEFAULT 0, -- 0 nuovo, 1 imparo, 2 ripasso, 3 reimparo
  due_at        INT UNSIGNED NOT NULL,
  last_review   INT UNSIGNED NULL,
  suspended     TINYINT(1) NOT NULL DEFAULT 0,
  UNIQUE KEY uniq_recall_states (uid, card_id),
  INDEX idx_recall_states_due (uid, due_at, suspended),
  CONSTRAINT fk_recall_states_card FOREIGN KEY (card_id) REFERENCES recall_cards(id) ON DELETE CASCADE
);

-- Storico risposte (append-only, base per statistiche e ottimizzazione FSRS)
CREATE TABLE recall_reviews (
  id            BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  uid           VARCHAR(64) NOT NULL,
  card_id       BIGINT UNSIGNED NOT NULL,
  deck_id       BIGINT UNSIGNED NOT NULL,
  rating        TINYINT UNSIGNED NOT NULL,          -- 1 ancora, 2 difficile, 3 bene, 4 facile
  elapsed_ms    INT UNSIGNED NOT NULL DEFAULT 0,
  prev_interval INT UNSIGNED NOT NULL DEFAULT 0,
  next_interval INT UNSIGNED NOT NULL DEFAULT 0,
  stability     DOUBLE NOT NULL DEFAULT 0,
  difficulty    DOUBLE NOT NULL DEFAULT 0,
  client_id     CHAR(36) NOT NULL,                  -- idempotenza offline
  reviewed_at   INT UNSIGNED NOT NULL,
  UNIQUE KEY uniq_recall_reviews_client (client_id),
  INDEX idx_recall_reviews_user (uid, reviewed_at),
  INDEX idx_recall_reviews_card (card_id, reviewed_at),
  INDEX idx_recall_reviews_deck (deck_id, reviewed_at)
);

-- Condivisione
CREATE TABLE recall_shares (
  id            BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  deck_id       BIGINT UNSIGNED NOT NULL,
  kind          VARCHAR(8) NOT NULL,                -- 'group' | 'user'
  target        VARCHAR(64) NOT NULL,               -- gid o uid
  role          VARCHAR(8) NOT NULL DEFAULT 'learn', -- 'learn' | 'edit'
  created_by    VARCHAR(64) NOT NULL,
  created_at    INT UNSIGNED NOT NULL,
  UNIQUE KEY uniq_recall_shares (deck_id, kind, target),
  INDEX idx_recall_shares_target (kind, target),
  CONSTRAINT fk_recall_shares_deck FOREIGN KEY (deck_id) REFERENCES recall_decks(id) ON DELETE CASCADE
);

-- Aggregati giornalieri per utente (statistiche veloci, nessun dato sensibile)
CREATE TABLE recall_daily (
  uid           VARCHAR(64) NOT NULL,
  day           CHAR(10) NOT NULL,                  -- YYYY-MM-DD
  reviews       SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  correct       SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  minutes       SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  new_cards     SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  PRIMARY KEY (uid, day)
);

-- Import
CREATE TABLE recall_imports (
  id            BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  uid           VARCHAR(64) NOT NULL,
  deck_id       BIGINT UNSIGNED NULL,
  kind          VARCHAR(8) NOT NULL,                -- anki|csv|pdf
  filename      VARCHAR(255) NOT NULL,
  status        VARCHAR(10) NOT NULL DEFAULT 'queued', -- queued|running|done|error
  total         INT UNSIGNED NOT NULL DEFAULT 0,
  imported      INT UNSIGNED NOT NULL DEFAULT 0,
  skipped       INT UNSIGNED NOT NULL DEFAULT 0,
  message       TEXT NULL,
  created_at    INT UNSIGNED NOT NULL,
  finished_at   INT UNSIGNED NULL,
  INDEX idx_recall_imports_uid (uid, created_at)
);

-- Impostazioni per utente (JSON), riusa la tabella core se possibile
CREATE TABLE recall_settings (
  uid           VARCHAR(64) NOT NULL PRIMARY KEY,
  data          TEXT NOT NULL DEFAULT '{}'
);
```

### 8.2 Regole

- **Nessun dato personale oltre l'uid**: niente email, nomi, voti.
- `recall_reviews` è **append-only**: nessun UPDATE/DELETE (tranne cancellazione account).
- Soft delete dei mazzi per 30 giorni, poi job di pulizia.
- Le card condivise non sono copiate: l'utente ha uno `state` per card, il contenuto resta dell'owner.
- Cancellazione mazzo → cascade su card e states, ma `recall_reviews` resta anonimizzato (`uid = 'deleted'`) per le statistiche aggregate.

### 8.3 Indici e volumi attesi

| Tabella | Righe attese (10k studenti) | Query critica |
|---|---|---|
| `recall_states` | 10–50 M | `WHERE uid=? AND due_at<=? AND suspended=0 ORDER BY due_at LIMIT 100` |
| `recall_reviews` | 100–500 M/anno | aggregati per giorno e per card (indici dedicati) |
| `recall_cards` | 1–5 M | join su deck |

Paginazione obbligatoria, `LIMIT` massimo 200, nessuna `SELECT *` su tabelle grandi.

---

## 9. Motore FSRS

### 9.1 Perché FSRS e non SM-2

SM-2 (Anki storico) usa un fattore di facilità grossolano e non modella la **dimenticanza**.
FSRS stima la probabilità di ricordo `R` a un tempo `t` e calcola l'intervallo successivo dalla stabilità `S`.
Risultato: meno ripassi inutili, stessa ritenzione. È il default di Anki dal 2023.

### 9.2 Modello (FSRS-6, 21 parametri)

Ritenzione alla revisione:

```
R(t, S) = (1 + FACTOR * t / S) ^ DECAY
DECAY = -0.5
FACTOR = 19/81  ≈ 0.2345679
```

Intervallo per una ritenzione target `r` (default 0.9):

```
I(r, S) = (S / FACTOR) * (r ^ (1 / DECAY) - 1)
```

Dopo una risposta con valutazione `g ∈ {1,2,3,4}`:

```
se g = 1 (Ancora):
  S' = w11 * D^(-w12) * ((S+1)^w13 - 1) * e^(w14 * (1 - R))
  D' = D - w6 * (g - 3)                       → clamp(1, 10)
  lapse++

se g ≥ 2:
  S' = S * (1 + e^w8 * (11 - D) * S^(-w9) * (e^(w10 * (1 - R)) - 1) * hardPenalty * easyBonus)
  hardPenalty = w15 se g = 2, altrimenti 1
  easyBonus   = w16 se g = 4, altrimenti 1
  D' = D - w6 * (g - 3)                       → clamp(1, 10)
```

Card nuova (prima risposta): `S = w[g-1]`, `D = w4 - e^(w5 * (g - 1)) + 1`, clamp 1..10.

Parametri iniziali: pesi di default FSRS-6 (21 valori), costanti in `Fsrs::DEFAULT_WEIGHTS`.
Nella 1.2 un job può ottimizzarli per utente con i dati di `recall_reviews` (discesa del gradiente,
fuori scope 1.0: usiamo i default e lo dichiariamo nella documentazione).

### 9.3 Stati e transizioni

| Stato | Significato | Transizione |
|---|---|---|
| 0 nuovo | mai visto | prima risposta → 1 o 2 |
| 1 imparo | intervallo < 1 giorno | 3 risposte corrette consecutive → 2 |
| 2 ripasso | intervallo ≥ 1 giorno | risposta 1 → 3 |
| 3 reimparo | dopo un errore | 2 risposte corrette → 2 |

### 9.4 Coda giornaliera

1. `due`: `state` ∈ {1,2,3} e `due_at <= now`, ordinate per `due_at`.
2. `new`: card senza `state`, fino a `min(daily_limit, nuovo_residuo)`.
3. Mix consigliato: 60% due, 40% new; l'utente può cambiare (solo due / solo nuovi).
4. Le card sospese non entrano mai.
5. Se la sessione supera 30 minuti, l'app propone di fermarsi (non blocca).

### 9.5 Anteprime degli intervalli

I quattro pulsanti mostrano il risultato *prima* di rispondere:

```
Ancora     → 10 min
Difficile  → 2 giorni
Bene       → 6 giorni
Facile     → 15 giorni
```

Calcolate con la stessa funzione `Fsrs::next()` applicata a `g` senza scrivere nulla.

### 9.6 Test del motore

| Test | Cosa verifica |
|---|---|
| `FsrsTest::testFirstReview` | prima risposta: S e D corrispondono ai pesi |
| `FsrsTest::testRetrievability` | R(0)=1, R(S)≈0.9, monotonia decrescente |
| `FsrsTest::testIntervalAtTarget` | I(0.9, S) ≈ S per S grandi |
| `FsrsTest::testLapse` | errore → S crolla, D sale, stato 3 |
| `FsrsTest::testClamp` | D sempre in [1,10] |
| `FsrsTest::testMonotonic` | g più alto ⇒ intervallo più lungo, a parità di resto |
| `SchedulerTest::testMix` | 60/40 due/new, limite giornaliero rispettato |
| `SchedulerTest::testSuspended` | card sospese mai in coda |

---

## 10. API

Tutte le risposte JSON, errori `{"error": "code", "message": "..."}`.
CSRF token obbligatorio su POST/PUT/DELETE (header `requesttoken`, come le altre app).

| Metodo | Endpoint | Ruolo | Descrizione |
|---|---|---|---|
| GET | `/api/decks` | user | mazzi posseduti + condivisi, con conteggi e padronanza |
| POST | `/api/decks` | user | crea mazzo |
| GET | `/api/decks/{id}` | learner | dettaglio + permessi effettivi |
| PUT | `/api/decks/{id}` | owner/editor | titolo, descrizione, colore, limite |
| DELETE | `/api/decks/{id}` | owner | soft delete |
| GET | `/api/decks/{id}/cards?q=&page=` | learner | card paginate (fronte/retro; retro solo se editor o dopo la risposta) |
| POST | `/api/decks/{id}/cards` | owner/editor | crea card |
| PUT | `/api/cards/{cardId}` | owner/editor | aggiorna card |
| DELETE | `/api/cards/{cardId}` | owner/editor | elimina card |
| GET | `/api/review/next?deck=` | learner | prossima card + anteprime intervalli |
| POST | `/api/review` | learner | `{cardId, rating, elapsedMs, clientId, reviewedAt}` → nuovo stato |
| POST | `/api/review/session` | learner | apre una sessione, restituisce id e conteggi |
| GET | `/api/review/{sessionId}/summary` | learner | riepilogo |
| GET | `/api/stats?days=365` | user | heatmap, andamento, previsione |
| GET | `/api/decks/{id}/class` | owner/editor | adesione, card critiche, inattivi |
| GET | `/api/decks/{id}/class.csv` | owner/editor | export |
| GET | `/api/decks/{id}/shares` | owner | elenco condivisioni |
| POST | `/api/decks/{id}/shares` | owner | `{kind:'group'|'user', target, role}` |
| DELETE | `/api/shares/{id}` | owner | rimuove condivisione |
| POST | `/api/import/anki` | owner/editor | upload `.apkg`, avvia job |
| POST | `/api/import/csv` | owner/editor | upload CSV + mappatura |
| POST | `/api/import/pdf` | owner/editor | genera proposte (1.1) |
| GET | `/api/import/{id}` | owner/editor | stato e rapporto |
| POST | `/api/decks/{id}/quiz` | owner/editor | crea quiz stampabile |
| GET | `/api/decks/{id}/quiz.pdf` | owner/editor | PDF |
| GET/POST | `/api/settings` | user | preferenze |

### 10.1 Idempotenza offline

Ogni risposta di ripasso porta un `clientId` (UUID v4 generato sul dispositivo).
Il server inserisce in `recall_reviews` con `UNIQUE(client_id)`: un retry dopo un timeout non duplica.
Se la card è già stata risposta con lo stesso `clientId`, risponde `200` con lo stato corrente.

### 10.2 Conflitti

- **Card modificata dall'editor mentre lo studente ripassa**: lo studente vede il contenuto nuovo alla prossima card; lo stato resta suo.
- **Due dispositivi offline**: vince il `reviewedAt` più recente; il server ricalcola lo stato applicando in ordine i review mancanti (non sovrascrive).
- **Mazzo eliminato**: `404`, l'app rimuove la card dalla coda locale.

---

## 11. Import

### 11.1 Anki `.apkg`

Un `.apkg` è uno ZIP:

```
collection.anki2       SQLite (Anki ≤ 2.1)
collection.anki21      SQLite compresso zstd (Anki 2.1 recente)
collection.anki21b     SQLite compresso zstd + protobuf (Anki 23.10+)
media                  JSON { "0": "immagine.jpg", ... }
0, 1, 2…               file media
```

Pipeline:

1. `ZipArchive` apre l'archivio; rifiuta > 200 MB o > 50.000 card.
2. Sceglie il DB: `collection.anki21b` → `collection.anki21` → `collection.anki2`.
3. Se compresso zstd: estrae con `zstd -d` se il binario è disponibile, altrimenti messaggio chiaro
   "esporta in formato compatibile" (nessuna dipendenza PHP obbligatoria).
4. Legge `notes` (`flds` separato da `\x1f`), `cards` (per `did`), `notetypes`/`models` (JSON) per capire i campi.
5. Mappa: campo 1 → fronte, campo 2 → retro. Per i note type Cloze, `{{c1::testo}}` → card fronte/retro
   (nella 1.0: una card con il testo e la soluzione; editor Cloze completo in 1.1).
6. Deduplica con `checksum = sha1(normalize(front))`; le card identiche vengono saltate e contate.
7. Media: solo immagini ≤ 2 MB, salvate in `/Recall/{deck}/media/` con nome hash; il resto ignorato.
8. Il job di import aggiorna `recall_imports` per il progresso (polling ogni 2 s).

Test: fixture `.apkg` generati con script Python in `tests/fixtures/anki/` (uno per ogni variante).

### 11.2 CSV / TSV

- Separatore auto-rilevato (`,`, `;`, `\t`), encoding UTF-8 con BOM tollerato.
- Mappatura colonne nell'interfaccia: fronte, retro, tag (opzionale).
- Anteprima delle prime 5 righe prima di confermare.
- Righe vuote o con fronte identico saltate; rapporto finale con numero di errori e riga.

### 11.3 PDF → card (1.1)

1. Upload del PDF in `/Recall/Imports/`.
2. Estrazione testo con `pdftotext` (già presente nel container live) o reader PHP di fallback.
3. Chunk da ~2.500 caratteri con overlap 200.
4. Prompt al provider AI configurato in Nextcloud (`TaskProcessing`, opt-in admin):

```
Sei un insegnante. Dal testo seguente crea al massimo N flashcard
in {lingua}, ognuna con una domanda precisa e una risposta breve.
Non inventare date o nomi non presenti nel testo. Restituisci JSON:
[{"front": "...", "back": "...", "tag": "..."}]
```

5. Validazione lato server: JSON valido, campi non vuoti, lunghezza massima, nessun duplicato.
6. **Revisione obbligatoria**: le proposte finiscono in una coda di approvazione; nulla entra nel mazzo senza OK.
7. Se l'AI non è configurata, la funzione è nascosta (non un errore).

---

## 12. PWA offline

### 12.1 Service worker

`js/rc-sw.js`, registrato solo sulle route dell'app.

| Risorsa | Strategia |
|---|---|
| shell (`/apps/recall/`, JS, CSS, icone) | cache-first con versione `rc-shell-v1`, aggiornamento in background |
| API GET (`/api/decks`, `/api/review/next`, `/api/stats`) | network-first, fallback cache (stale-while-revalidate) |
| API POST (`/api/review`) | **sempre** rete + coda IndexedDB se offline |
| navigazioni | network-first, mai una pagina "offline" mentre si è online |

### 12.2 Coda offline

```
IndexedDB: recall.queue
{ clientId, cardId, rating, elapsedMs, reviewedAt, synced }
```

- Al ritorno della connessione (`online`, `visibilitychange`, sync periodico) la coda viene svuotata in ordine.
- Il server, grazie a `clientId`, non duplica.
- Se una risposta arriva per una card non più in coda (mazzo eliminato), viene scartata e mostrata una sola notifica.
- Limite coda: 500 risposte; oltre, l'app chiede di sincronizzare.

### 12.3 Manifest

`name`, `short_name`, `id` (`/apps/recall/`), `start_url` (`/apps/recall/`), `scope`, `display: standalone`,
icone 180/192/512 + maskable, `theme_color` coerente col tema scuro, `background_color`.
Su iOS: `apple-touch-icon`, `apple-mobile-web-app-*`, `viewport-fit=cover`, safe-area.

---

## 13. Permessi e privacy

### 13.1 Regole di accesso

| Azione | Owner | Editor | Learner |
|---|---|---|---|
| leggere le card | ✅ | ✅ | ✅ (retro dopo la risposta, salvo modalità studio) |
| creare/modificare card | ✅ | ✅ | ❌ |
| condividere | ✅ | ❌ | ❌ |
| cruscotto classe | ✅ | ✅ | ❌ |
| eliminare mazzo | ✅ | ❌ | ❌ |
| esportare i propri dati | ✅ | ✅ | ✅ |

Verifica centralizzata in `ShareService::permission(uid, deckId)` → `none|learn|edit|owner`.
Nessun controller prende decisioni da solo.

### 13.2 Privacy (GDPR)

- Dati trattati: uid, contenuto dei mazzi, storico risposte. **Nessun** nome, email, voto.
- Il cruscotto classe mostra **aggregati** (percentuali, conteggi) e, per gli studenti, solo "ha ripassato / non ha ripassato".
- Diritto all'oblio: `occ recall:purge <uid>` elimina states, reviews e settings; i mazzi condivisi restano all'owner.
- Export: JSON con mazzi posseduti, stati e storico (portabile).
- Retention: review > 3 anni compattate in `recall_daily` e cancellate (job notturno, configurabile).
- Nessun dato inviato a terzi; l'AI è opt-in e usa solo il provider locale configurato.

---

## 14. Design dell'interfaccia

### 14.1 Direzione visiva

"**Carta e inchiostro, ma vivo**": superfici chiare, tipografia netta, un solo accento caldo.
Niente gradienti decorativi, niente ombre multiple, niente emoji nelle UI.

| Token | Valore |
|---|---|
| `--rc-ink` | `#0f172a` |
| `--rc-paper` | `#f8fafc` |
| `--rc-card` | `#ffffff` |
| `--rc-accent` | `#0d9488` (teal) |
| `--rc-warn` | `#d97706` |
| `--rc-danger` | `#dc2626` |
| `--rc-muted` | `#64748b` |
| `--rc-radius` | `14px` |
| `--rc-shadow` | `0 1px 2px rgb(15 23 42 / .06), 0 8px 24px rgb(15 23 42 / .06)` |
| Font | system-ui / -apple-system, titoli 600 |

Tema scuro: `#0b1220`, card `#111a2b`, testo `#e2e8f0`, accento `#2dd4bf`.

### 14.2 Motion

| Elemento | Durata | Curva |
|---|---|---|
| flip card | 420 ms | `cubic-bezier(.2,.8,.2,1)` |
| ingresso card successiva | 260 ms | ease-out, translateY 12px |
| anello padronanza | 700 ms | ease-out, `stroke-dashoffset` |
| heatmap | 40 ms per cella, stagger 8 ms | linear |
| skeleton | shimmer 1.4 s | linear |
| `prefers-reduced-motion` | tutto istantaneo | — |

### 14.3 Accessibilità (WCAG 2.2 AA)

- Contrasto ≥ 4.5:1 per testo, ≥ 3:1 per bordi e icone.
- Ogni card è un `article` con `aria-live="polite"` dopo il flip; i 4 pulsanti hanno label esplicite
  ("Ancora, tra 10 minuti").
- Tastiera: `Space`/`Enter` scopre, `1–4` valutano, `Esc` chiude la sessione, focus visibile sempre.
- Target touch ≥ 44×44 px.
- Nessun contenuto che lampeggia; nessun timeout che perde dati.
- Test con axe-core (0 violazioni serious/critical) + VoiceOver su iOS e NVDA su Windows.

### 14.4 Internazionalizzazione

- File `l10n/{de,en,it}.json`, chiavi piatte (`review.rate.again`).
- Nessuna stringa hardcoded in JS o PHP.
- Data e ora con `Intl.DateTimeFormat`, numeri con `Intl.NumberFormat`.
- Plurali con `_one`/`_other` (il runner frontend verifica che le tre lingue abbiano le stesse chiavi).

---

## 15. Test

### 15.1 Piramide

| Livello | Cosa | Strumento | Obiettivo |
|---|---|---|---|
| Unit domain | FSRS, scheduler, import, quiz | `tests/run.php` (runner custom) | 100% delle funzioni pure |
| Service | permessi, orchestrazione | mock DB | 90% dei rami |
| Frontend | DOM, i18n, stati | `tests/frontend/run.js` + `harness.html` | tutte le viste |
| e2e | flusso completo su Nextcloud | Playwright + Docker NC 31 e 35 | 0 errori console |
| Accessibilità | axe-core | Playwright | 0 violazioni gravi |
| Manuale | iPhone PWA, tema scuro, offline | checklist | — |

### 15.2 Casi e2e obbligatori

1. Crea mazzo → aggiungi 5 card → ripassa → riepilogo.
2. Condividi con gruppo → secondo utente vede il mazzo e ripassa.
3. Offline: rispondi a 3 card → torna online → nessun duplicato.
4. Import `.apkg` → card importate, duplicati saltati.
5. Editor modifica una card durante il ripasso → nessun errore, contenuto aggiornato.
6. Utente senza permesso → 403 su API e UI nascosta.
7. Elimina mazzo → 404 e rimozione dalla coda locale.

### 15.3 Definition of done (per feature)

- Test unitari verdi, nessuna regressione.
- i18n completo in 3 lingue.
- Tema chiaro e scuro verificati.
- Mobile 390×844 e desktop 1440×900.
- Nessun errore o warning in console.
- Documentazione API aggiornata (`docs/API.md`).
- Screenshot aggiornati se cambia la UI.

---

## 16. Deploy e release

### 16.1 Packaging

`bin/pack.sh` (modello Paperflow):

1. `php -l` su tutti i file, `node --check` su tutti i JS.
2. `php tests/run.php` e `node tests/frontend/run.js` devono passare.
3. Copia in staging solo: `appinfo lib js css img l10n templates LICENSE README.md CHANGELOG.md`.
4. Verifica "release hygiene": nessun nome personale, host, token o path locale.
5. `dist/recall-<versione>.tar.gz` con cartella top-level `recall`.
6. `make-screenshots.sh` genera gli screenshot da `tests/screenshots/harness.html`.

### 16.2 Pubblicazione (procedura identica alle altre quattro app)

1. `git push` + `git tag v0.1.0` + `git push origin v0.1.0`.
2. `gh release create v0.1.0 dist/recall-0.1.0.tar.gz`.
3. **Scaricare** l'asset da GitHub e firmare quel byte-exact:
   `openssl dgst -sha512 -sign ~/.nextcloud/certificates/recall.key -out x.raw <scaricato>`
4. `openssl base64 -A -in x.raw > ~/.nextcloud/release/recall-0.1.0.release.sig`.
5. Upload App Store: `POST https://apps.nextcloud.com/api/v1/apps/releases` con token.
6. Verifica la pagina pubblica `apps.nextcloud.com/apps/recall`.
7. Deploy live: `bin/deploy.sh root@live.mikweb.eu` (custom_apps, `occ upgrade`, `occ app:enable recall`).
8. Smoke test: crea un mazzo demo, ripassa 3 card, cancella il mazzo demo.

### 16.3 CI locale

Hook `pre-push`: test PHP + frontend + `php -l`. Nessuna pipeline esterna obbligatoria.

---

## 17. Piano di lavoro

Stima: **15–16 giorni-uomo** (una persona, a tempo pieno). Ordine pensato per avere sempre qualcosa di dimostrabile.

### M0 — Scheletro (0,5 g)
- `appinfo/info.xml`, rotte, `Application.php`, pagina vuota, i18n di base, `pack.sh`.
- **Done:** l'app si attiva su NC 35 e mostra "Recall".

### M1 — Dominio e DB (2 g)
- Migrazioni 0001 (decks, cards, states, shares) e 0002 (reviews, daily, settings).
- `Fsrs`, `Scheduler`, `Mastery`, `Validator` + test unitari.
- **Done:** 100% test dominio verdi; `Fsrs` produce intervalli monotoni; benchmark 10.000 calcoli < 50 ms.

### M2 — API e UI desktop (3 g)
- CRUD mazzi/card, sessione di ripasso, riepilogo.
- Schermate 1, 2, 3, 4, 6, 7 con grafica completa (card 3D, anelli).
- **Done:** flusso completo nel browser; nessun errore console; mobile 390 px usabile.

### M3 — PWA offline (2 g)
- `rc-sw.js`, manifest, IndexedDB, coda, sincronizzazione idempotente.
- **Done:** modalità aereo → 5 risposte → online → nessun duplicato, stato coerente.

### M4 — Condivisione e cruscotto classe (2 g)
- `ShareService`, ruoli, gruppo Nextcloud, schermate 8 e 9, export CSV.
- **Done:** due utenti in gruppi diversi vedono solo ciò che devono; 403 testati.

### M5 — Import (2 g)
- CSV/TSV completo; Anki `.apkg` (anki2, anki21, anki21b) con fixture reali.
- **Done:** import di 3 `.apkg` di test; duplicati e media gestiti; rapporto corretto.

### M6 — Statistiche, quiz, promemoria (2 g)
- Heatmap, andamento, previsione 30 giorni; quiz stampabile PDF; `ReminderJob` + notifica.
- **Done:** notifica all'ora scelta; PDF A4 corretto; nessun job duplicato.

### M7 — Rifinitura e accessibilità (1,5 g)
- i18n completa de/en/it, tema scuro, reduced-motion, axe-core, screenshot.
- **Done:** 0 violazioni gravi; contrasti verificati; screenshot pronti.

### M8 — Test e release (2 g)
- e2e su NC 31 e 35; correzioni; documentazione API e installazione.
- pack, GitHub, firma, App Store, deploy live, smoke test.
- **Done:** app pubblicata e installata su `live.mikweb.eu` con versione corretta.

### 1.1 — dopo la 1.0 (≈4 g)
- Generazione card da PDF (AI locale + revisione), Cloze, import Excel.

### 1.2 — dopo la 1.1 (≈5 g)
- Ottimizzazione FSRS per utente, integrazione Deck/Tasks, federazione.

---

## 18. Rischi e mitigazioni

| Rischio | Probabilità | Impatto | Mitigazione |
|---|---|---|---|
| Creare card è noioso → abbandono | Alta | Alto | Import Anki/CSV in 1.0, AI in 1.1, template di mazzo demo, "duplica mazzo" |
| Parser `.apkg` fragile tra versioni Anki | Media | Medio | Fixture per ogni variante, fallback con messaggio chiaro, test di regressione |
| PWA iOS: storage cancellato da Safari | Media | Medio | La verità è sul server; la coda offline è un extra, non l'unica copia |
| Notifiche percepite come spam | Media | Medio | Una al giorno, ora scelta, disattivabile, nessuna email |
| Concorrenza Anki (gratis) | Certa | Medio | Differenziatore: classe + Nextcloud + GDPR, non il motore |
| Carico DB con classi grandi | Bassa | Alto | Indici dedicati, paginazione, aggregati giornalieri, benchmark a 1 M righe |
| AI inventa contenuti | Media | Alto | Revisione umana obbligatoria, nessuna scrittura automatica, citazione del testo sorgente |
| GDPR nelle scuole | Bassa | Alto | Solo uid, aggregati, export/purge, documentazione per il DPO |

---

## 19. Metriche di successo

- **Attivazione:** ≥ 60% degli utenti con un mazzo ripassa almeno 3 giorni nella prima settimana.
- **Ritenzione:** ≥ 35% degli utenti attivi dopo 30 giorni.
- **Qualità:** ritenzione reale (risposte corrette su card in ripasso) tra 85% e 92%.
- **Classi:** ≥ 70% degli studenti di una classe ripassa entro 48 ore dalla condivisione.
- **Tecnica:** p95 delle API < 120 ms su 1 M card; 0 errori console.

---

## 20. Appendice A — Comandi utili

```bash
# attivare in un container di test
docker exec -u www-data nc-recall php occ app:enable recall
docker exec -u www-data nc-recall php occ upgrade

# test
php tests/run.php
node tests/frontend/run.js

# pacchetto
bin/pack.sh

# stato
docker exec -u www-data nc-recall php occ recall:status
```

## Appendice B — Formato risposta `/api/review/next`

```json
{
  "sessionId": 42,
  "card": {
    "id": 118,
    "front": "In che anno inizia la Rivoluzione francese?",
    "back": "1789",
    "tags": ["geschichte", "revolution"],
    "media": null
  },
  "state": { "state": 2, "reps": 4, "lapses": 1, "dueAt": "2026-11-28T16:00:00Z" },
  "preview": { "again": 600, "hard": 172800, "good": 518400, "easy": 1296000 },
  "counts": { "due": 9, "new": 3, "done": 12 }
}
```

## Appendice C — Formato risposta `/api/review`

```json
{
  "ok": true,
  "cardId": 118,
  "state": { "state": 2, "stability": 21.4, "difficulty": 4.8, "dueAt": "2026-12-16T16:00:00Z" },
  "next": { "due": 8, "new": 3 }
}
```

---

*Fine documento. Ogni scelta è motivata; se qualcosa va cambiato, si cambia qui prima che nel codice.*
