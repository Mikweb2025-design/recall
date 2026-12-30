/**
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Recall — translations.
 * Flat keys, one row per key: [English, German, Italian].
 * Server-side overrides (l10n/<lang>.json) are merged on top at runtime.
 */
(function () {
	'use strict';

	/* Collect early script errors so the app can show them if the screen stays blank. */
	window.__rcErrors = window.__rcErrors || [];
	window.addEventListener('error', function (e) {
		window.__rcErrors.push(String(e.message || 'error') + ' @' + String(e.filename || '').split('/').pop().split('?')[0] + ':' + (e.lineno || 0));
	});
	window.addEventListener('unhandledrejection', function (e) {
		window.__rcErrors.push('promise: ' + String((e.reason && e.reason.message) || e.reason || ''));
	});

	var RC = (window.RC = window.RC || {});
	var LANGS = ['en', 'de', 'it'];

	/* prettier-ignore */
	var TABLE = {
		'app.name': ['Recall', 'Recall', 'Recall'],
		'app.tagline': ['Spaced repetition in your own cloud', 'Karteikarten im eigenen Cloud-Speicher', 'Ripetizione spaziata nel tuo cloud'],

		'nav.decks': ['Decks', 'Decks', 'Mazzi'],
		'nav.review': ['Review', 'Wiederholen', 'Ripassa'],
		'nav.stats': ['Statistics', 'Statistik', 'Statistiche'],
		'nav.exam': ['Exam Runway', 'Prüfungs-Rampe', 'Pista d’esame'],
		'nav.doctor': ['Deck Doctor', 'Deck-Arzt', 'Dottore del mazzo'],
		'nav.blank': ['Blank Page', 'Leeres Blatt', 'Foglio bianco'],
		'nav.twins': ['Twin Cards', 'Zwillingskarten', 'Carte gemelle'],
		'nav.lens': ['Reading Lens', 'Leselupe', 'Lente di lettura'],
		'nav.clock': ['Memory Clock', 'Gedächtnisuhr', 'Orologio della memoria'],
		'nav.garden': ['Memory Garden', 'Gedächtnisgarten', 'Giardino della memoria'],
		'nav.settings': ['Settings', 'Einstellungen', 'Impostazioni'],
		'nav.app': ['On your phone', 'Auf dem Handy', 'Sul telefono'],
		'titles.app': ['On your phone', 'Auf dem Handy', 'Sul telefono'],
		'nav.library': ['Library', 'Bibliothek', 'Biblioteca'],
		'nav.classes': ['Classes', 'Klassen', 'Classi'],
		'titles.library': ['Library', 'Bibliothek', 'Biblioteca'],
		'titles.classes': ['Classes', 'Klassen', 'Classi'],
		'titles.live': ['Live quiz', 'Live-Quiz', 'Quiz dal vivo'],
		'titles.search': ['Search', 'Suche', 'Cerca'],
		'nav.admin': ['Administration', 'Verwaltung', 'Amministrazione'],
		'titles.admin': ['Administration', 'Verwaltung', 'Amministrazione'],
		'nav.play': ['Play', 'Spielen', 'Gioca'],
		'titles.play': ['Play', 'Spielen', 'Gioca'],
		'titles.achievements': ['Achievements', 'Erfolge', 'Traguardi'],
		'nav.import': ['Import', 'Importieren', 'Importa'],
		'nav.primary': ['Main navigation', 'Hauptnavigation', 'Navigazione principale'],
		'nav.secondary': ['More', 'Mehr', 'Altro'],

		'skip.toContent': ['Skip to content', 'Zum Inhalt springen', 'Vai al contenuto'],

		'titles.decks': ['Decks', 'Decks', 'Mazzi'],
		'titles.deck': ['Deck', 'Deck', 'Mazzo'],
		'titles.deckNew': ['New deck', 'Neues Deck', 'Nuovo mazzo'],
		'titles.deckEdit': ['Deck details', 'Deck-Details', 'Dettagli mazzo'],
		'titles.cards': ['Card editor', 'Karteneditor', 'Editor carte'],
		'titles.settings': ['Settings', 'Einstellungen', 'Impostazioni'],
		'titles.review': ['Review', 'Wiederholen', 'Ripasso'],
		'titles.stats': ['Statistics', 'Statistik', 'Statistiche'],
		'titles.exam': ['Exam Runway', 'Prüfungs-Rampe', 'Pista d’esame'],
		'titles.blank': ['Blank Page', 'Leeres Blatt', 'Foglio bianco'],
		'titles.twins': ['Twin Cards', 'Zwillingskarten', 'Carte gemelle'],
		'titles.lens': ['Reading Lens', 'Leselupe', 'Lente di lettura'],
		'titles.clock': ['Memory Clock', 'Gedächtnisuhr', 'Orologio della memoria'],
		'titles.garden': ['Memory Garden', 'Gedächtnisgarten', 'Giardino della memoria'],
		'titles.doctor': ['Deck Doctor', 'Deck-Arzt', 'Dottore del mazzo'],
		'titles.import': ['Import', 'Importieren', 'Importa'],
		'titles.quiz': ['Printable quiz', 'Druckbares Quiz', 'Quiz stampabile'],
		'titles.class': ['Class dashboard', 'Klassenübersicht', 'Cruscotto classe'],
		'titles.notFound': ['Page not found', 'Seite nicht gefunden', 'Pagina non trovata'],

		'common.add': ['Add', 'Hinzufügen', 'Aggiungi'],
		'common.save': ['Save', 'Speichern', 'Salva'],
		'common.saving': ['Saving…', 'Speichern…', 'Salvataggio…'],
		'common.saved': ['Saved', 'Gespeichert', 'Salvato'],
		'common.cancel': ['Cancel', 'Abbrechen', 'Annulla'],
		'common.close': ['Close', 'Schließen', 'Chiudi'],
		'common.delete': ['Delete', 'Löschen', 'Elimina'],
		'common.edit': ['Edit', 'Bearbeiten', 'Modifica'],
		'common.remove': ['Remove', 'Entfernen', 'Rimuovi'],
		'common.retry': ['Try again', 'Erneut versuchen', 'Riprova'],
		'common.search': ['Search', 'Suchen', 'Cerca'],
		'common.loading': ['Loading…', 'Wird geladen…', 'Caricamento…'],
		'common.back': ['Back', 'Zurück', 'Indietro'],
		'common.confirm': ['Confirm', 'Bestätigen', 'Conferma'],
		'common.all': ['All', 'Alle', 'Tutti'],
		'common.none': ['None', 'Keine', 'Nessuno'],
		'common.optional': ['optional', 'optional', 'facoltativo'],
		'common.cards': ['Cards', 'Karten', 'Carte'],
		'common.card': ['Card', 'Karte', 'Carta'],
		'common.role': ['Role', 'Rolle', 'Ruolo'],
		'err.forbidden': ['You are not allowed to do this.', 'Dafür fehlt dir die Berechtigung.', 'Non hai il permesso per farlo.'],
		'err.forbidden_role': ['Your role does not allow this. Ask your administrator.', 'Deine Rolle erlaubt das nicht. Frag deine Administration.', 'Il tuo ruolo non lo permette. Chiedi all\u2019amministratore.'],
		'err.not_found': ['Not found, or not shared with you.', 'Nicht gefunden oder nicht mit dir geteilt.', 'Non trovato o non condiviso con te.'],
		'err.rate_limited': ['Too many wrong codes. Wait a few minutes and try again.', 'Zu viele falsche Codes. Warte ein paar Minuten und versuche es erneut.', 'Troppi codici errati. Attendi qualche minuto e riprova.'],
		'err.limit_reached': ['Limit reached (too many decks or cards).', 'Limit erreicht (zu viele Decks oder Karten).', 'Limite raggiunto (troppi mazzi o carte).'],
		'err.invalid_rating': ['Invalid rating.', 'Ungültige Bewertung.', 'Valutazione non valida.'],
		'err.invalid_share': ['This user or group does not exist.', 'Diese Person oder Gruppe gibt es nicht.', 'Questo utente o gruppo non esiste.'],
		'err.file_too_large': ['The file is too large.', 'Die Datei ist zu groß.', 'Il file è troppo grande.'],
		'err.too_large': ['The package is too large.', 'Das Paket ist zu groß.', 'Il pacchetto è troppo grande.'],
		'err.too_many_notes': ['Too many cards in this file.', 'Zu viele Karten in dieser Datei.', 'Troppe carte in questo file.'],
		'err.too_many_cards': ['Too many cards in this file.', 'Zu viele Karten in dieser Datei.', 'Troppe carte in questo file.'],
		'err.upload_missing': ['No file received.', 'Keine Datei empfangen.', 'Nessun file ricevuto.'],
		'err.not_zip': ['This is not an Anki package (.apkg).', 'Das ist kein Anki-Paket (.apkg).', 'Non è un pacchetto Anki (.apkg).'],
		'err.no_collection': ['No Anki collection found in this package.', 'Keine Anki-Sammlung in diesem Paket gefunden.', 'Nessuna raccolta Anki trovata nel pacchetto.'],
		'err.invalid_collection': ['The Anki collection could not be read.', 'Die Anki-Sammlung konnte nicht gelesen werden.', 'Impossibile leggere la raccolta Anki.'],
		'err.unsupported_collection': ['This Anki format is not supported.', 'Dieses Anki-Format wird nicht unterstützt.', 'Questo formato Anki non è supportato.'],
		'err.zstd_missing': ['This package is compressed with zstd, which this server cannot unpack. In Anki export again with "Support older Anki versions" ticked.', 'Dieses Paket ist mit zstd komprimiert, was dieser Server nicht entpacken kann. Exportiere in Anki erneut mit Haken bei „Ältere Anki-Versionen unterstützen“.', 'Il pacchetto usa zstd, che questo server non sa decomprimere. In Anki esporta di nuovo con \u201cSupporta versioni precedenti di Anki\u201d.'],
		'err.zstd_failed': ['The package could not be unpacked.', 'Das Paket konnte nicht entpackt werden.', 'Impossibile decomprimere il pacchetto.'],
		'err.zip_missing': ['The server lacks the PHP zip extension.', 'Dem Server fehlt die PHP-Zip-Erweiterung.', 'Al server manca l\u2019estensione PHP zip.'],
		'err.not_enough_cards': ['Not enough different answers for a quiz (at least 4 cards).', 'Zu wenige verschiedene Antworten für ein Quiz (mindestens 4 Karten).', 'Risposte diverse insufficienti per un quiz (almeno 4 carte).'],
		'err.empty_card': ['Both sides of the card need text.', 'Beide Kartenseiten brauchen Text.', 'Entrambi i lati della carta richiedono testo.'],
		'err.duplicate_card': ['This card already exists in the deck.', 'Diese Karte gibt es im Deck schon.', 'Questa carta esiste già nel mazzo.'],
		'err.closed': ['Time is up for this question.', 'Die Zeit für diese Frage ist abgelaufen.', 'Il tempo per questa domanda è scaduto.'],
		'err.already_answered': ['You already answered.', 'Du hast schon geantwortet.', 'Hai già risposto.'],
		'err.already_started': ['This quiz is already over.', 'Dieses Quiz ist schon vorbei.', 'Questo quiz è già finito.'],
		'err.internal': ['Something went wrong on the server.', 'Auf dem Server ist etwas schiefgelaufen.', 'Qualcosa è andato storto sul server.'],
		'import.file': ['File', 'Datei', 'File'],
		'onb.title': ['Start in three steps', 'In drei Schritten starten', 'Inizia in tre passi'],
		'onb.s1': ['Create a deck, or copy a ready-made one from the library.', 'Erstelle ein Deck oder kopiere ein fertiges aus der Bibliothek.', 'Crea un mazzo o copia uno pronto dalla biblioteca.'],
		'onb.s2': ['Review a few minutes a day: Recall decides what is due.', 'Wiederhole täglich ein paar Minuten: Recall entscheidet, was dran ist.', 'Ripassa pochi minuti al giorno: Recall decide cosa è in scadenza.'],
		'onb.s3': ['Collect XP, keep your streak and watch Reco grow.', 'Sammle XP, halte deine Serie und sieh Reco wachsen.', 'Raccogli XP, mantieni la serie e guarda crescere Reco.'],
		'onb.demo': ['Try it now with a demo deck', 'Jetzt mit einem Demo-Deck ausprobieren', 'Provalo ora con un mazzo demo'],
		'onb.creating': ['Creating your demo deck…', 'Dein Demo-Deck wird angelegt…', 'Creo il tuo mazzo demo…'],
		'err.wrong_type': ['This is a zip/Anki file: choose the Anki tab.', 'Das ist eine Zip-/Anki-Datei: wähle den Reiter Anki.', 'È un file zip/Anki: scegli la scheda Anki.'],
		'err.empty_import': ['No usable rows found. Expected: one card per line, question and answer separated by comma, semicolon or tab.', 'Keine verwertbaren Zeilen gefunden. Erwartet: eine Karte pro Zeile, Frage und Antwort getrennt durch Komma, Semikolon oder Tab.', 'Nessuna riga utilizzabile. Atteso: una carta per riga, domanda e risposta separate da virgola, punto e virgola o tabulazione.'],
		'common.error': ['Something went wrong', 'Etwas ist schiefgelaufen', 'Qualcosa è andato storto'],
		'common.notAvailable': ['Not available yet', 'Noch nicht verfügbar', 'Non ancora disponibile'],
		'common.offline': ['Offline', 'Offline', 'Offline'],
		'common.online': ['Online', 'Online', 'Online'],
		'common.show': ['Show', 'Anzeigen', 'Mostra'],
		'common.hide': ['Hide', 'Ausblenden', 'Nascondi'],
		'common.unsaved': ['Unsaved changes', 'Nicht gespeicherte Änderungen', 'Modifiche non salvate'],
		'common.dismiss': ['Dismiss', 'Schließen', 'Ignora'],

		'unit.second': ['{n} s', '{n} s', '{n} s'],
		'unit.min': ['{n} min', '{n} min', '{n} min'],
		'unit.hour': ['{n} h', '{n} h', '{n} h'],
		'unit.day': ['{n} d', '{n} d', '{n} g'],
		'unit.month': ['{n} mo', '{n} Mon.', '{n} mesi'],
		'unit.year': ['{n} y', '{n} J.', '{n} anni'],

		'decks.title': ['Your decks', 'Deine Decks', 'I tuoi mazzi'],
		'decks.subtitle': ['Everything you study, in one place.', 'Alles, was du lernst, an einem Ort.', 'Tutto ciò che studi, in un posto.'],
		'decks.dueToday_one': ['{n} card due today', '{n} Karte heute fällig', '{n} carta da ripassare oggi'],
		'decks.dueToday_other': ['{n} cards due today', '{n} Karten heute fällig', '{n} carte da ripassare oggi'],
		'decks.filter': ['Filter decks', 'Decks filtern', 'Filtra mazzi'],
		'decks.filter.all': ['All', 'Alle', 'Tutti'],
		'decks.filter.mine': ['Mine', 'Meine', 'Miei'],
		'decks.filter.shared': ['Shared with me', 'Mit mir geteilt', 'Condivisi con me'],
		'decks.create': ['Create deck', 'Deck erstellen', 'Crea mazzo'],
		'decks.empty.title': ['No decks yet', 'Noch keine Decks', 'Ancora nessun mazzo'],
		'decks.empty.text': ['Create your first deck and start your daily review.', 'Erstelle dein erstes Deck und starte die tägliche Wiederholung.', 'Crea il tuo primo mazzo e inizia il ripasso quotidiano.'],
		'decks.empty.cta': ['Create your first deck', 'Erstes Deck erstellen', 'Crea il tuo primo mazzo'],
		'decks.emptyFiltered.title': ['Nothing here', 'Hier ist nichts', 'Niente qui'],
		'decks.emptyFiltered.text': ['No deck matches this filter.', 'Kein Deck passt zu diesem Filter.', 'Nessun mazzo corrisponde a questo filtro.'],
		'decks.error': ['Decks could not be loaded.', 'Decks konnten nicht geladen werden.', 'Impossibile caricare i mazzi.'],
		'decks.count_one': ['{n} card', '{n} Karte', '{n} carta'],
		'decks.count_other': ['{n} cards', '{n} Karten', '{n} carte'],
		'decks.todayChip': ['{n} today', 'heute {n}', 'oggi {n}'],
		'decks.role.owner': ['Owner', 'Eigentümer', 'Proprietario'],
		'decks.role.editor': ['Editor', 'Bearbeiter', 'Editor'],
		'decks.role.learner': ['Learner', 'Lernender', 'Studente'],
		'decks.role.edit': ['Editor', 'Bearbeiter', 'Editor'],
		'decks.role.learn': ['Learner', 'Lernender', 'Studente'],
		'decks.updated': ['Updated {date}', 'Aktualisiert {date}', 'Aggiornato {date}'],
		'decks.sharedBadge': ['Shared', 'Geteilt', 'Condiviso'],

		'deck.back': ['All decks', 'Alle Decks', 'Tutti i mazzi'],
		'deck.counts.new': ['New', 'Neu', 'Nuove'],
		'deck.counts.learning': ['Learning', 'Am Lernen', 'In apprendimento'],
		'deck.counts.review': ['In review', 'In Wiederholung', 'In ripasso'],
		'deck.counts.mastered': ['Mastery', 'Beherrschung', 'Padronanza'],
		'deck.actions.review': ['Review', 'Wiederholen', 'Ripassa'],
		'deck.actions.cram': ['Cram', 'Alles üben', 'Ripasso libero'],
		'deck.actions.edit': ['Edit cards', 'Karten bearbeiten', 'Modifica carte'],
		'deck.actions.share': ['Share', 'Teilen', 'Condividi'],
		'deck.actions.stats': ['Statistics', 'Statistik', 'Statistiche'],
		'deck.actions.class': ['Class dashboard', 'Klassenübersicht', 'Cruscotto classe'],
		'deck.actions.quiz': ['Printable quiz', 'Druckbares Quiz', 'Quiz stampabile'],
		'deck.actions.garden': ['Memory Garden', 'Gedächtnisgarten', 'Giardino della memoria'],
		'deck.actions.blank': ['Blank Page', 'Leeres Blatt', 'Foglio bianco'],
		'deck.actions.twins': ['Twin Cards', 'Zwillinge', 'Gemelle'],
		'deck.actions.lens': ['Read a text', 'Text lesen', 'Leggi un testo'],
		'deck.actions.doctor': ['Deck Doctor', 'Deck-Arzt', 'Dottore del mazzo'],
		'deck.actions.details': ['Deck details', 'Deck-Details', 'Dettagli mazzo'],
		'deck.search.label': ['Search cards in this deck', 'Karten in diesem Deck suchen', 'Cerca carte in questo mazzo'],
		'deck.search.placeholder': ['Search cards', 'Karten suchen', 'Cerca carte'],
		'deck.cardsCount_one': ['{n} card', '{n} Karte', '{n} carta'],
		'deck.cardsCount_other': ['{n} cards', '{n} Karten', '{n} carte'],
		'deck.searchResults_one': ['{n} card found', '{n} Karte gefunden', '{n} carta trovata'],
		'deck.searchResults_other': ['{n} cards found', '{n} Karten gefunden', '{n} carte trovate'],
		'deck.empty.title': ['No cards yet', 'Noch keine Karten', 'Ancora nessuna carta'],
		'deck.empty.text': ['Add your first card to start reviewing this deck.', 'Füge die erste Karte hinzu, um dieses Deck zu wiederholen.', 'Aggiungi la prima carta per iniziare a ripassare questo mazzo.'],
		'deck.empty.cta': ['Add a card', 'Karte hinzufügen', 'Aggiungi una carta'],
		'deck.noResults.title': ['No matching cards', 'Keine Treffer', 'Nessuna carta trovata'],
		'deck.noResults.text': ['Try a different search term.', 'Versuche einen anderen Suchbegriff.', 'Prova un altro termine di ricerca.'],
		'deck.tags': ['Tags', 'Tags', 'Tag'],
		'deck.suspended': ['Suspended', 'Ausgesetzt', 'Sospesa'],
		'deck.moreTags': ['+{n}', '+{n}', '+{n}'],
		'deck.dueNow': ['Due', 'Fällig', 'Da ripassare'],
		'deck.newCard': ['New', 'Neu', 'Nuova'],
		'deck.readOnly': ['Read only — you can review this deck but not edit it.', 'Nur Lesen — du kannst dieses Deck wiederholen, aber nicht bearbeiten.', 'Sola lettura — puoi ripassare questo mazzo ma non modificarlo.'],
		'deck.loadError': ['This deck could not be loaded.', 'Dieses Deck konnte nicht geladen werden.', 'Impossibile caricare questo mazzo.'],
		'deck.notFound': ['Deck not found.', 'Deck nicht gefunden.', 'Mazzo non trovato.'],
		'deck.expand': ['Show answer', 'Antwort anzeigen', 'Mostra risposta'],
		'deck.collapse': ['Hide answer', 'Antwort ausblenden', 'Nascondi risposta'],

		'form.title': ['Title', 'Titel', 'Titolo'],
		'form.titlePlaceholder': ['e.g. French Revolution', 'z. B. Französische Revolution', 'es. Rivoluzione francese'],
		'form.description': ['Description', 'Beschreibung', 'Descrizione'],
		'form.descriptionPlaceholder': ['What is this deck about?', 'Worum geht es in diesem Deck?', 'Di cosa tratta questo mazzo?'],
		'form.lang': ['Card language', 'Sprache der Karten', 'Lingua delle carte'],
		'form.topic': ['Topic', 'Thema', 'Argomento'],
		'form.topicPlaceholder': ['e.g. History', 'z. B. Geschichte', 'es. Storia'],
		'form.color': ['Colour', 'Farbe', 'Colore'],
		'form.colorLabel': ['Deck colour: {name}', 'Deck-Farbe: {name}', 'Colore del mazzo: {name}'],
		'form.dailyLimit': ['Daily limit', 'Tageslimit', 'Limite giornaliero'],
		'form.dailyLimitHint': ['Maximum reviews per day (10–500).', 'Maximale Wiederholungen pro Tag (10–500).', 'Ripassi massimi al giorno (10–500).'],
		'form.create': ['Create deck', 'Deck erstellen', 'Crea mazzo'],
		'form.save': ['Save changes', 'Änderungen speichern', 'Salva modifiche'],
		'form.cancel': ['Cancel', 'Abbrechen', 'Annulla'],
		'form.titleRequired': ['Enter a title.', 'Bitte einen Titel eingeben.', 'Inserisci un titolo.'],
		'form.created': ['Deck created.', 'Deck erstellt.', 'Mazzo creato.'],
		'form.saved': ['Deck saved.', 'Deck gespeichert.', 'Mazzo salvato.'],
		'form.delete.title': ['Delete this deck?', 'Dieses Deck löschen?', 'Eliminare questo mazzo?'],
		'form.delete.text': ['The deck and its cards will be removed. Review statistics stay anonymous.', 'Das Deck und seine Karten werden entfernt. Die Statistik bleibt anonym.', 'Il mazzo e le sue carte verranno rimossi. Le statistiche restano anonime.'],
		'form.delete.confirm': ['Delete deck', 'Deck löschen', 'Elimina mazzo'],
		'form.deleted': ['Deck deleted.', 'Deck gelöscht.', 'Mazzo eliminato.'],
		'form.new.title': ['Create a deck', 'Neues Deck erstellen', 'Crea un mazzo'],
		'form.edit.title': ['Deck details', 'Deck-Details', 'Dettagli mazzo'],
		'form.danger': ['Danger zone', 'Gefahrenbereich', 'Zona a rischio'],

		'colors.teal': ['Teal', 'Petrol', 'Verde acqua'],
		'colors.blue': ['Blue', 'Blau', 'Blu'],
		'colors.violet': ['Violet', 'Violett', 'Viola'],
		'colors.rose': ['Rose', 'Rosé', 'Rosa'],
		'colors.amber': ['Amber', 'Bernstein', 'Ambra'],
		'colors.cyan': ['Cyan', 'Türkis', 'Ciano'],

		'editor.title': ['Cards', 'Karten', 'Carte'],
		'editor.newCard': ['New card', 'Neue Karte', 'Nuova carta'],
		'editor.editCard': ['Edit card', 'Karte bearbeiten', 'Modifica carta'],
		'editor.front': ['Front', 'Vorderseite', 'Fronte'],
		'editor.back': ['Back', 'Rückseite', 'Retro'],
		'editor.tags': ['Tags', 'Tags', 'Tag'],
		'editor.tagsHint': ['Comma separated, e.g. history, revolution', 'Komma-getrennt, z. B. geschichte, revolution', 'Separati da virgola, es. storia, rivoluzione'],
		'editor.preview': ['Live preview', 'Live-Vorschau', 'Anteprima live'],
		'editor.previewEmpty': ['Start typing to see the preview.', 'Tippe, um die Vorschau zu sehen.', 'Inizia a scrivere per vedere l’anteprima.'],
		'editor.add': ['Add card', 'Karte hinzufügen', 'Aggiungi carta'],
		'editor.addNext': ['Save and add next', 'Speichern und nächste', 'Salva e aggiungi la prossima'],
		'editor.save': ['Save card', 'Karte speichern', 'Salva carta'],
		'editor.savedAt': ['Saved at {time}', 'Gespeichert um {time}', 'Salvato alle {time}'],
		'editor.saving': ['Saving…', 'Speichern…', 'Salvataggio…'],
		'editor.autoSave': ['Changes save automatically.', 'Änderungen werden automatisch gespeichert.', 'Le modifiche vengono salvate automaticamente.'],
		'editor.saveError': ['The card was not saved.', 'Die Karte wurde nicht gespeichert.', 'La carta non è stata salvata.'],
		'editor.added': ['Card added.', 'Karte hinzugefügt.', 'Carta aggiunta.'],
		'editor.updated': ['Card saved.', 'Karte gespeichert.', 'Carta salvata.'],
		'editor.delete.title': ['Delete this card?', 'Diese Karte löschen?', 'Eliminare questa carta?'],
		'editor.delete.text': ['This cannot be undone. Review history stays anonymous.', 'Das lässt sich nicht rückgängig machen. Der Verlauf bleibt anonym.', 'Non è possibile annullare. Lo storico resta anonimo.'],
		'editor.delete.confirm': ['Delete card', 'Karte löschen', 'Elimina carta'],
		'editor.deleted': ['Card deleted.', 'Karte gelöscht.', 'Carta eliminata.'],
		'editor.frontRequired': ['Enter the front side.', 'Bitte die Vorderseite eingeben.', 'Inserisci il fronte.'],
		'editor.backRequired': ['Enter the back side.', 'Bitte die Rückseite eingeben.', 'Inserisci il retro.'],
		'editor.shortcut': ['Tip: Ctrl or Cmd + Enter saves and adds the next card.', 'Tipp: Strg oder Cmd + Enter speichert und fügt die nächste Karte hinzu.', 'Suggerimento: Ctrl o Cmd + Invio salva e aggiunge la carta successiva.'],
		'editor.search': ['Search cards', 'Karten suchen', 'Cerca carte'],
		'editor.list': ['Cards in this deck', 'Karten in diesem Deck', 'Carte in questo mazzo'],
		'editor.noCards': ['No cards yet. Use the form to add the first one.', 'Noch keine Karten. Füge mit dem Formular die erste hinzu.', 'Ancora nessuna carta. Usa il modulo per aggiungere la prima.'],
		'editor.noResults': ['No cards match your search.', 'Keine Karte passt zur Suche.', 'Nessuna carta corrisponde alla ricerca.'],
		'editor.discard.title': ['Discard this card?', 'Diese Karte verwerfen?', 'Scartare questa carta?'],
		'editor.discard.text': ['The new card has not been saved yet.', 'Die neue Karte wurde noch nicht gespeichert.', 'La nuova carta non è ancora stata salvata.'],
		'editor.discard.confirm': ['Discard', 'Verwerfen', 'Scarta'],
		'editor.deckDetails': ['Deck details', 'Deck-Details', 'Dettagli mazzo'],
		'editor.markdownHint': ['Markdown: **bold**, *italic*, `code`.', 'Markdown: **fett**, *kursiv*, `Code`.', 'Markdown: **grassetto**, *corsivo*, `codice`.'],
		'editor.unsaved': ['Unsaved', 'Nicht gespeichert', 'Non salvata'],
		'editor.newBadge': ['New', 'Neu', 'Nuova'],

		'share.title': ['Share deck', 'Deck teilen', 'Condividi mazzo'],
		'share.subtitle': ['Share with Nextcloud groups or single users.', 'Mit Nextcloud-Gruppen oder einzelnen Personen teilen.', 'Condividi con gruppi Nextcloud o singole persone.'],
		'share.add': ['Add', 'Hinzufügen', 'Aggiungi'],
		'share.search': ['Find people or groups', 'Personen oder Gruppen finden', 'Trova persone o gruppi'],
		'share.searchPlaceholder': ['Type a name or group', 'Name oder Gruppe eingeben', 'Scrivi un nome o un gruppo'],
		'share.groups': ['Groups', 'Gruppen', 'Gruppi'],
		'share.users': ['Users', 'Personen', 'Utenti'],
		'share.noResults': ['No matches.', 'Keine Treffer.', 'Nessun risultato.'],
		'share.searchHint': ['Type at least two characters.', 'Mindestens zwei Zeichen eingeben.', 'Digita almeno due caratteri.'],
		'share.searching': ['Searching…', 'Suche…', 'Ricerca…'],
		'share.empty': ['This deck is not shared yet.', 'Dieses Deck ist noch nicht geteilt.', 'Questo mazzo non è ancora condiviso.'],
		'share.roleLabel': ['Permission for {name}', 'Berechtigung für {name}', 'Permesso per {name}'],
		'share.role.learn': ['Can review', 'Kann wiederholen', 'Può ripassare'],
		'share.role.edit': ['Can edit', 'Kann bearbeiten', 'Può modificare'],
		'share.remove': ['Remove', 'Entfernen', 'Rimuovi'],
		'share.remove.title': ['Remove sharing?', 'Freigabe entfernen?', 'Rimuovere la condivisione?'],
		'share.remove.text': ['“{name}” will lose access to this deck.', '„{name}“ verliert den Zugriff auf dieses Deck.', '“{name}” perderà l’accesso a questo mazzo.'],
		'share.remove.confirm': ['Remove', 'Entfernen', 'Rimuovi'],
		'share.removed': ['Sharing removed.', 'Freigabe entfernt.', 'Condivisione rimossa.'],
		'share.added': ['Deck shared.', 'Deck geteilt.', 'Mazzo condiviso.'],
		'share.ownerNote': ['Only the deck owner can manage sharing.', 'Nur der Eigentümer des Decks kann Freigaben verwalten.', 'Solo il proprietario del mazzo può gestire le condivisioni.'],
		'share.roleChanged': ['Permission updated.', 'Berechtigung aktualisiert.', 'Permesso aggiornato.'],
		'share.kindGroup': ['Group', 'Gruppe', 'Gruppo'],
		'share.kindUser': ['User', 'Person', 'Utente'],
		'share.error': ['Sharing could not be loaded.', 'Freigaben konnten nicht geladen werden.', 'Impossibile caricare le condivisioni.'],

		'settings.title': ['Settings', 'Einstellungen', 'Impostazioni'],
		'settings.subtitle': ['Review, reminders and your data.', 'Wiederholung, Erinnerungen und deine Daten.', 'Ripasso, promemoria e i tuoi dati.'],
		'settings.study': ['Daily review', 'Tägliche Wiederholung', 'Ripasso quotidiano'],
		'settings.newPerDay': ['New cards per day', 'Neue Karten pro Tag', 'Nuove carte al giorno'],
		'settings.newPerDayHint': ['0–200. New cards are mixed with cards due for review.', '0–200. Neue Karten werden mit fälligen Karten gemischt.', '0–200. Le nuove carte si mescolano a quelle da ripassare.'],
		'settings.dailyLimit': ['Daily limit', 'Tageslimit', 'Limite giornaliero'],
		'settings.dailyLimitHint': ['Maximum reviews per day (10–500).', 'Maximale Wiederholungen pro Tag (10–500).', 'Ripassi massimi al giorno (10–500).'],
		'settings.dueRatio': ['Share of due cards', 'Anteil fälliger Karten', 'Quota di carte da ripassare'],
		'settings.dueRatioHint': ['How much of a session goes to cards already due.', 'Wie viel einer Sitzung auf fällige Karten entfällt.', 'Quanta parte di una sessione va alle carte già da ripassare.'],
		'settings.notifications': ['Notifications', 'Benachrichtigungen', 'Notifiche'],
		'settings.notificationsHint': ['One reminder per day, at the time you choose.', 'Eine Erinnerung pro Tag, zur gewählten Zeit.', 'Un promemoria al giorno, all’ora che scegli.'],
		'settings.reminderTime': ['Reminder time', 'Erinnerungszeit', 'Ora del promemoria'],
		'settings.reminderTimeHint': ['Local time on this device.', 'Lokale Zeit auf diesem Gerät.', 'Ora locale su questo dispositivo.'],
		'settings.appearance': ['Appearance', 'Darstellung', 'Aspetto'],
		'settings.theme': ['Theme', 'Design', 'Tema'],
		'settings.theme.auto': ['Auto', 'Automatisch', 'Automatico'],
		'settings.theme.light': ['Light', 'Hell', 'Chiaro'],
		'settings.theme.dark': ['Dark', 'Dunkel', 'Scuro'],
		'settings.language': ['Language', 'Sprache', 'Lingua'],
		'settings.languageHint': ['The page reloads and uses this language.', 'Die Seite wird neu geladen und nutzt diese Sprache.', 'La pagina si ricarica e usa questa lingua.'],
		'settings.save': ['Save settings', 'Einstellungen speichern', 'Salva impostazioni'],
		'settings.saved': ['Settings saved.', 'Einstellungen gespeichert.', 'Impostazioni salvate.'],
		'settings.saveError': ['Settings could not be saved.', 'Einstellungen konnten nicht gespeichert werden.', 'Impossibile salvare le impostazioni.'],
		'settings.data': ['Your data', 'Deine Daten', 'I tuoi dati'],
		'settings.export': ['Export my data', 'Meine Daten exportieren', 'Esporta i miei dati'],
		'settings.exportHint': ['Download decks, cards and review history as JSON.', 'Decks, Karten und Verlauf als JSON herunterladen.', 'Scarica mazzi, carte e storico in JSON.'],
		'settings.exportError': ['The export could not be created.', 'Der Export konnte nicht erstellt werden.', 'Impossibile creare l’esportazione.'],
		'settings.purge': ['Delete my study data', 'Meine Lerndaten löschen', 'Elimina i miei dati di studio'],
		'settings.purgeHint': ['Removes your review history and settings. Decks you own stay.', 'Entfernt Verlauf und Einstellungen. Deine eigenen Decks bleiben.', 'Rimuove storico e impostazioni. I mazzi che possiedi restano.'],
		'settings.purge.title': ['Delete all study data?', 'Alle Lerndaten löschen?', 'Eliminare tutti i dati di studio?'],
		'settings.purge.text': ['Your review history, card states and settings will be deleted. This cannot be undone.', 'Verlauf, Kartenstatus und Einstellungen werden gelöscht. Das lässt sich nicht rückgängig machen.', 'Storico, stati delle carte e impostazioni verranno eliminati. Non è possibile annullare.'],
		'settings.purge.confirm': ['Delete my data', 'Meine Daten löschen', 'Elimina i miei dati'],
		'settings.purge.done': ['Your study data was deleted.', 'Deine Lerndaten wurden gelöscht.', 'I tuoi dati di studio sono stati eliminati.'],
		'settings.storage': ['Storage and offline', 'Speicher und Offline', 'Spazio e offline'],
		'settings.storageUsed': ['Storage used', 'Belegter Speicher', 'Spazio usato'],
		'settings.storageUnknown': ['Not available', 'Nicht verfügbar', 'Non disponibile'],
		'settings.queue': ['Answers waiting to sync', 'Antworten warten auf Sync', 'Risposte in attesa di sincronizzazione'],
		'settings.queuePending_one': ['{n} answer waiting', '{n} Antwort wartet', '{n} risposta in attesa'],
		'settings.queuePending_other': ['{n} answers waiting', '{n} Antworten warten', '{n} risposte in attesa'],
		'settings.offlineReady': ['Offline ready', 'Offline bereit', 'Pronto offline'],
		'settings.offlineYes': ['The app is installed and can open offline.', 'Die App ist installiert und offline nutzbar.', 'L’app è installata e funziona offline.'],
		'settings.offlineNo': ['The app becomes available offline after the first visit.', 'Die App ist nach dem ersten Besuch offline verfügbar.', 'L’app sarà disponibile offline dopo la prima visita.'],
		'settings.reload': ['Reload', 'Neu laden', 'Ricarica'],

		'review.title': ['Review', 'Wiederholen', 'Ripasso'],
		'review.start': ['Start review', 'Wiederholung starten', 'Inizia il ripasso'],
		'review.again': ['Again', 'Nochmal', 'Ancora'],
		'review.hard': ['Hard', 'Schwer', 'Difficile'],
		'review.good': ['Good', 'Gut', 'Bene'],
		'review.easy': ['Easy', 'Leicht', 'Facile'],
		'review.againIn': ['Again · {interval}', 'Nochmal · {interval}', 'Ancora · {interval}'],
		'review.hardIn': ['Hard · {interval}', 'Schwer · {interval}', 'Difficile · {interval}'],
		'review.goodIn': ['Good · {interval}', 'Gut · {interval}', 'Bene · {interval}'],
		'review.easyIn': ['Easy · {interval}', 'Leicht · {interval}', 'Facile · {interval}'],
		'review.cardOf': ['{current} / {total}', '{current} / {total}', '{current} / {total}'],
		'review.showAnswer': ['Show answer', 'Antwort anzeigen', 'Mostra risposta'],
		'review.answer': ['Answer', 'Antwort', 'Risposta'],
		'review.question': ['Question', 'Frage', 'Domanda'],
		'review.empty.title': ['Nothing due', 'Nichts fällig', 'Niente da ripassare'],
		'review.empty.text': ['You are up to date. Come back later or cram a deck.', 'Du bist auf dem Stand. Komm später wieder oder übe ein Deck.', 'Sei in pari. Torna più tardi o ripassa un mazzo.'],
		'review.done.title': ['Session complete', 'Sitzung abgeschlossen', 'Sessione completata'],
		'review.done.text': ['Nice work — {n} cards reviewed.', 'Gute Arbeit — {n} Karten wiederholt.', 'Bel lavoro — {n} carte ripassate.'],
		'review.summary': ['Session summary', 'Zusammenfassung', 'Riepilogo sessione'],
		'review.correct': ['Correct', 'Richtig', 'Corrette'],
		'review.wrong': ['Again', 'Nochmal', 'Da rivedere'],
		'review.time': ['Time', 'Zeit', 'Tempo'],
		'review.avgInterval': ['Average interval', 'Durchschnittliches Intervall', 'Intervallo medio'],
		'review.streak': ['Streak', 'Serie', 'Serie'],
		'review.cram': ['Cram mode', 'Übungsmodus', 'Ripasso libero'],
		'review.cramHint': ['Review without changing the schedule.', 'Wiederholen, ohne den Plan zu ändern.', 'Ripassa senza modificare la pianificazione.'],
		'review.shortcuts': ['Keyboard: 1 Again, 2 Hard, 3 Good, 4 Easy, Space to reveal.', 'Tastatur: 1 Nochmal, 2 Schwer, 3 Gut, 4 Leicht, Leertaste zeigt die Antwort.', 'Tastiera: 1 Ancora, 2 Difficile, 3 Bene, 4 Facile, Spazio mostra la risposta.'],
		'review.offline': ['You are offline. Answers are queued and synced later.', 'Du bist offline. Antworten werden gespeichert und später synchronisiert.', 'Sei offline. Le risposte vengono messe in coda e sincronizzate dopo.'],
		'review.error': ['The review session could not be loaded.', 'Die Wiederholung konnte nicht geladen werden.', 'Impossibile caricare la sessione.'],
		'review.next': ['Next card', 'Nächste Karte', 'Carta successiva'],
		'review.pause': ['Pause', 'Pause', 'Pausa'],
		'review.resume': ['Resume', 'Fortsetzen', 'Riprendi'],
		'review.moduleMissing': ['The review module is not loaded.', 'Das Wiederholungsmodul ist nicht geladen.', 'Il modulo di ripasso non è caricato.'],

		'stats.title': ['Statistics', 'Statistik', 'Statistiche'],
		'stats.subtitle': ['Your year in reviews.', 'Dein Jahr in Wiederholungen.', 'Il tuo anno di ripassi.'],
		'stats.heatmap': ['Review heatmap', 'Wiederholungs-Heatmap', 'Mappa dei ripassi'],
		'stats.months': ['Monthly activity', 'Monatliche Aktivität', 'Attività mensile'],
		'stats.decks': ['Decks', 'Decks', 'Mazzi'],
		'stats.forecast': ['Next 30 days', 'Nächste 30 Tage', 'Prossimi 30 giorni'],
		'stats.retention': ['Retention', 'Behaltensrate', 'Ritenzione'],
		'stats.streak': ['Current streak', 'Aktuelle Serie', 'Serie attuale'],
		'stats.longestStreak': ['Longest streak', 'Längste Serie', 'Serie più lunga'],
		'stats.total': ['Reviews', 'Wiederholungen', 'Ripassi'],
		'stats.minutes': ['Minutes', 'Minuten', 'Minuti'],
		'stats.empty.title': ['No reviews yet', 'Noch keine Wiederholungen', 'Ancora nessun ripasso'],
		'stats.empty.text': ['Review a deck and your statistics appear here.', 'Wiederhole ein Deck, dann erscheint hier deine Statistik.', 'Ripassa un mazzo e qui appariranno le tue statistiche.'],
		'stats.error': ['Statistics could not be loaded.', 'Statistik konnte nicht geladen werden.', 'Impossibile caricare le statistiche.'],
		'stats.less': ['Less', 'Weniger', 'Meno'],
		'stats.more': ['More', 'Mehr', 'Più'],
		'stats.today': ['Today', 'Heute', 'Oggi'],
		'stats.moduleMissing': ['The statistics module is not loaded.', 'Das Statistikmodul ist nicht geladen.', 'Il modulo statistiche non è caricato.'],
		'stats.reviews': ['reviews', 'Wiederholungen', 'ripassi'],
		'stats.cardCount': ['{n} cards', '{n} Karten', '{n} carte'],
		'stats.ratings': ['Rating distribution', 'Bewertungsverteilung', 'Distribuzione delle valutazioni'],

		'import.title': ['Import', 'Importieren', 'Importa'],
		'import.subtitle': ['Bring cards from Anki, CSV or a spreadsheet.', 'Karten aus Anki, CSV oder einer Tabelle übernehmen.', 'Porta carte da Anki, CSV o un foglio di calcolo.'],
		'import.moduleMissing': ['The import module is not loaded.', 'Das Importmodul ist nicht geladen.', 'Il modulo di importazione non è caricato.'],
		'import.drop': ['Drop a file here or choose one', 'Datei hier ablegen oder auswählen', 'Trascina un file qui o scegli un file'],
		'import.csv': ['CSV / TSV', 'CSV / TSV', 'CSV / TSV'],
		'import.anki': ['Anki package (.apkg)', 'Anki-Paket (.apkg)', 'Pacchetto Anki (.apkg)'],
		'import.start': ['Start import', 'Import starten', 'Avvia importazione'],
		'import.result': ['Import result', 'Import-Ergebnis', 'Risultato importazione'],
		'import.added': ['Imported', 'Importiert', 'Importate'],
		'import.skipped': ['Skipped', 'Übersprungen', 'Saltate'],
		'import.errors': ['Errors', 'Fehler', 'Errori'],
		'import.error': ['The import failed.', 'Der Import ist fehlgeschlagen.', 'Importazione non riuscita.'],
		'import.target': ['Target deck', 'Ziel-Deck', 'Mazzo di destinazione'],
		'import.newDeck': ['Create a new deck', 'Neues Deck anlegen', 'Crea un nuovo mazzo'],
		'import.deckTitle': ['Deck title', 'Deck-Titel', 'Titolo del mazzo'],
		'import.lang': ['Language', 'Sprache', 'Lingua'],

		'className.title': ['Class dashboard', 'Klassenübersicht', 'Cruscotto classe'],
		'className.subtitle': ['Aggregates for {deck}.', 'Aggregate für {deck}.', 'Dati aggregati per {deck}.'],
		'className.learners': ['Learners', 'Lernende', 'Studenti'],
		'className.reviews': ['Reviews (30 days)', 'Wiederholungen (30 Tage)', 'Ripassi (30 giorni)'],
		'className.retention': ['Retention', 'Behaltensrate', 'Ritenzione'],
		'className.mastery': ['Mastery', 'Beherrschung', 'Padronanza'],
		'className.weak': ['Cards that need attention', 'Karten, die Aufmerksamkeit brauchen', 'Carte che richiedono attenzione'],
		'className.student': ['Student', 'Person', 'Studente'],
		'className.front': ['Card', 'Karte', 'Carta'],
		'className.againRate': ['Again', 'Nochmal', 'Ancora'],
		'className.csv': ['Export CSV', 'CSV exportieren', 'Esporta CSV'],
		'className.forbidden': ['Only the deck owner or an editor can see the class dashboard.', 'Nur Eigentümer oder Bearbeiter sehen die Klassenübersicht.', 'Solo il proprietario o un editor vedono il cruscotto classe.'],
		'className.empty': ['No class data yet.', 'Noch keine Klassendaten.', 'Ancora nessun dato di classe.'],
		'className.error': ['The class dashboard could not be loaded.', 'Die Klassenübersicht konnte nicht geladen werden.', 'Impossibile caricare il cruscotto classe.'],
		'className.reviewCount': ['reviews', 'Wiederholungen', 'ripassi'],
		'className.none': ['—', '—', '—'],
		'className.phases': ['Card states', 'Kartenstatus', 'Stati delle carte'],
		'className.phase.new': ['New', 'Neu', 'Nuove'],
		'className.phase.learning': ['Learning', 'Am Lernen', 'In apprendimento'],
		'className.phase.review': ['In review', 'In Wiederholung', 'In ripasso'],
		'className.phase.relearning': ['Relearning', 'Nachlernen', 'Recupero'],

		'quiz.title': ['Printable quiz', 'Druckbares Quiz', 'Quiz stampabile'],
		'quiz.subtitle': ['Pick the weakest cards and print them on A4.', 'Die schwächsten Karten auswählen und auf A4 drucken.', 'Scegli le carte più deboli e stampale su A4.'],
		'quiz.count': ['Number of questions', 'Anzahl der Fragen', 'Numero di domande'],
		'quiz.mode': ['Selection', 'Auswahl', 'Selezione'],
		'quiz.mode.weak': ['Weakest cards', 'Schwächste Karten', 'Carte più deboli'],
		'quiz.mode.random': ['Random cards', 'Zufällige Karten', 'Carte casuali'],
		'quiz.build': ['Download PDF', 'PDF herunterladen', 'Scarica PDF'],
		'quiz.hint': ['Answers are printed on a separate page at the end.', 'Die Antworten stehen am Ende auf einer eigenen Seite.', 'Le risposte sono stampate in fondo, su una pagina separata.'],
		'quiz.error': ['The quiz could not be created.', 'Das Quiz konnte nicht erstellt werden.', 'Impossibile creare il quiz.'],
		'quiz.columns': ['Columns', 'Spalten', 'Colonne'],
		'quiz.answers': ['Print answers', 'Antworten drucken', 'Stampa risposte'],
		'quiz.tags': ['Filter by tags', 'Nach Tags filtern', 'Filtra per tag'],
		'quiz.generated': ['{n} questions ready', '{n} Fragen bereit', '{n} domande pronte'],
		'quiz.open': ['Open PDF', 'PDF öffnen', 'Apri PDF'],

		'notFound.title': ['Page not found', 'Seite nicht gefunden', 'Pagina non trovata'],
		'notFound.text': ['This address does not exist in Recall.', 'Diese Adresse gibt es in Recall nicht.', 'Questo indirizzo non esiste in Recall.'],
		'notFound.cta': ['Go to decks', 'Zu den Decks', 'Vai ai mazzi'],

		'toast.network': ['Cannot reach the server. Check your connection.', 'Server nicht erreichbar. Prüfe die Verbindung.', 'Server non raggiungibile. Controlla la connessione.'],
		'toast.unauthorized': ['Your session expired. Reload the page and sign in again.', 'Deine Sitzung ist abgelaufen. Lade die Seite neu und melde dich an.', 'Sessione scaduta. Ricarica la pagina e accedi di nuovo.'],
		'toast.forbidden': ['You do not have permission for this action.', 'Du hast keine Berechtigung für diese Aktion.', 'Non hai i permessi per questa azione.'],
		'toast.notFound': ['This item no longer exists.', 'Dieses Element existiert nicht mehr.', 'Questo elemento non esiste più.'],
		'toast.server': ['The server reported an error. Try again.', 'Der Server meldet einen Fehler. Versuche es erneut.', 'Il server ha segnalato un errore. Riprova.'],
		'toast.copied': ['Copied.', 'Kopiert.', 'Copiato.'],
		'toast.offline': ['You are offline. Answers will sync later.', 'Du bist offline. Antworten werden später synchronisiert.', 'Sei offline. Le risposte verranno sincronizzate dopo.'],
		'toast.online': ['Back online.', 'Wieder online.', 'Di nuovo online.'],
		'toast.timeout': ['The request took too long.', 'Die Anfrage hat zu lange gedauert.', 'La richiesta ha impiegato troppo tempo.'],

		'a11y.loading': ['Loading…', 'Wird geladen…', 'Caricamento…'],
		'a11y.routeChanged': ['Loaded {page}', '{page} geladen', '{page} caricata'],
		'a11y.mastery': ['Mastery {percent} percent', 'Beherrschung {percent} Prozent', 'Padronanza {percent} per cento'],
		'a11y.required': ['required', 'erforderlich', 'obbligatorio'],
		'a11y.deckColor': ['Deck colour {name}', 'Deck-Farbe {name}', 'Colore del mazzo {name}'],
		'a11y.mainNav': ['Main', 'Haupt', 'Principale'],
		'a11y.dialog': ['Dialog', 'Dialog', 'Finestra'],
		'a11y.saved': ['Saved', 'Gespeichert', 'Salvato'],
		'a11y.error': ['Error', 'Fehler', 'Errore'],
		'a11y.found': ['{n} results', '{n} Ergebnisse', '{n} risultati'],

		/* Review screen — extra strings used by rc-review.js */
		'review.now': ['now', 'jetzt', 'ora'],
		'review.duration': ['{m} min {s} s', '{m} Min {s} s', '{m} min {s} s'],
		'review.sub': ['{due} due · {new} new', '{due} fällig · {new} neu', '{due} da fare · {new} nuove'],
		'review.pickDeck': ['Choose a deck to review.', 'Wähle ein Deck zum Wiederholen.', 'Scegli un mazzo da ripassare.'],
		'review.cramMode': ['Cram — scheduling paused', 'Üben — Zeitplan pausiert', 'Ripasso libero — pianificazione in pausa'],
		'review.cramShort': ['cram', 'üben', 'libero'],
		'review.offline': ['Offline', 'Offline', 'Offline'],
		'review.offlineQueued': ['Offline · {n} saved', 'Offline · {n} gespeichert', 'Offline · {n} salvate'],
		'review.offlineTitle': ['You are offline', 'Du bist offline', 'Sei offline'],
		'review.offlineBody': ['No card is available on this device. Reconnect to continue.', 'Keine Karte ist auf diesem Gerät verfügbar. Verbinde dich erneut, um fortzufahren.', 'Nessuna carta disponibile su questo dispositivo. Riconnetti per continuare.'],
		'review.offlineCard': ['Offline: intervals are calculated when the answer syncs.', 'Offline: Intervalle werden berechnet, wenn die Antwort synchronisiert wird.', 'Offline: gli intervalli vengono calcolati quando la risposta viene sincronizzata.'],
		'review.queueFull': ['The offline queue is full. Connect to sync.', 'Die Offline-Warteschlange ist voll. Verbinde dich zur Synchronisation.', 'La coda offline è piena. Connettiti per sincronizzare.'],
		'review.savedOffline': ['Saved offline. It will sync automatically.', 'Offline gespeichert. Wird automatisch synchronisiert.', 'Salvata offline. Si sincronizzerà automaticamente.'],
		'review.rateAria': ['{name}, {when}', '{name}, {when}', '{name}, {quando}'],
		'review.cardAria': ['Flashcard: {front}. Press Space to reveal the answer.', 'Karte: {front}. Leertaste drücken, um die Antwort zu zeigen.', 'Carta: {front}. Premi Spazio per rivelare la risposta.'],
		'review.cardAriaBack': ['Answer: {back}. Rate from 1 to 4.', 'Antwort: {back}. Bewerte von 1 bis 4.', 'Risposta: {back}. Valuta da 1 a 4.'],
		'review.flipHint': ['Tap the card or press Space to reveal', 'Karte antippen oder Leertaste drücken', 'Tocca la carta o premi Spazio per rivelare'],
		'review.ratedHint': ['Rate with 1–4 or tap a button', 'Mit 1–4 bewerten oder auf einen Button tippen', 'Valuta con 1–4 o tocca un pulsante'],
		'review.keys': ['Space flips · 1–4 rate · Esc pauses', 'Leertaste dreht · 1–4 bewertet · Esc pausiert', 'Spazio gira · 1–4 valuta · Esc mette in pausa'],
		'review.flashcard': ['flashcard', 'Karte', 'carta'],
		'review.answer': ['Answer', 'Antwort', 'Risposta'],
		'review.rateGroup': ['Rate your answer', 'Deine Antwort bewerten', 'Valuta la tua risposta'],
		'review.progress': ['Session progress', 'Fortschritt der Sitzung', 'Avanzamento sessione'],
		'review.live.card': ['Card {n} of {total}. Question: {front}', 'Karte {n} von {total}. Frage: {front}', 'Carta {n} di {total}. Domanda: {front}'],
		'review.live.answer': ['Answer: {back}', 'Antwort: {back}', 'Risposta: {back}'],
		'review.live.rated': ['{rating}. Next card.', '{rating}. Nächste Karte.', '{rating}. Carta successiva.'],
		'review.loading': ['Loading session', 'Sitzung wird geladen', 'Caricamento sessione'],
		'review.loadingSummary': ['Loading summary…', 'Zusammenfassung wird geladen…', 'Caricamento riepilogo…'],
		'review.empty.body': ['You are all caught up in this deck.', 'Du bist in diesem Deck auf dem Stand.', 'Sei in pari con questo mazzo.'],
		'review.pause': ['Pause session', 'Sitzung pausieren', 'Metti in pausa la sessione'],
		'review.pauseTitle': ['Session paused', 'Sitzung pausiert', 'Sessione in pausa'],
		'review.paused': ['Session paused', 'Sitzung pausiert', 'Sessione in pausa'],
		'review.pauseStats': ['{done} answered · {time}', '{done} beantwortet · {time}', '{done} risposte · {time}'],
		'review.pauseHint': ['Esc resumes. Progress is kept.', 'Esc setzt fort. Der Fortschritt bleibt erhalten.', 'Esc riprende. L’avanzamento è conservato.'],
		'review.resume': ['Resume', 'Fortsetzen', 'Riprendi'],
		'review.resumed': ['Session resumed', 'Sitzung fortgesetzt', 'Sessione ripresa'],
		'review.end': ['End session', 'Sitzung beenden', 'Termina sessione'],
		'review.retry': ['Retry', 'Erneut versuchen', 'Riprova'],
		'review.gone': ['This card is no longer available.', 'Diese Karte ist nicht mehr verfügbar.', 'Questa carta non è più disponibile.'],
		'review.slow': ['You have been reviewing for 30 minutes. A short break helps.', 'Du wiederholst seit 30 Minuten. Eine kurze Pause hilft.', 'Stai ripassando da 30 minuti. Una breve pausa aiuta.'],
		'review.backToGarden': ['Back to the garden', 'Zurück zum Garten', 'Torna al giardino'],
		'review.backToDeck': ['Back to deck', 'Zurück zum Deck', 'Torna al mazzo'],
		'review.backToDecks': ['All decks', 'Alle Decks', 'Tutti i mazzi'],
		'review.error.title': ['Could not load the session', 'Die Sitzung konnte nicht geladen werden', 'Impossibile caricare la sessione'],
		'review.error.body': ['Check your connection and try again.', 'Prüfe deine Verbindung und versuche es erneut.', 'Controlla la connessione e riprova.'],
		'review.error.deck': ['Deck not found.', 'Deck nicht gefunden.', 'Mazzo non trovato.'],
		'review.error.save': ['Could not save this answer. Try again.', 'Diese Antwort konnte nicht gespeichert werden. Versuche es erneut.', 'Impossibile salvare questa risposta. Riprova.'],
		'review.error.forbidden': ['You cannot review this deck.', 'Du kannst dieses Deck nicht wiederholen.', 'Non puoi ripassare questo mazzo.'],
		'review.error.gone': ['This deck is no longer available.', 'Dieses Deck ist nicht mehr verfügbar.', 'Questo mazzo non è più disponibile.'],
		'review.done.noData': ['Session data is not available.', 'Sitzungsdaten sind nicht verfügbar.', 'I dati della sessione non sono disponibili.'],
		'review.done.toReview': ['Cards to review again', 'Karten, die wiederholt werden müssen', 'Carte da ripassare'],
		'review.done.queued': ['{n} answers are saved offline and will sync automatically.', '{n} Antworten werden offline gespeichert und automatisch synchronisiert.', '{n} risposte sono salvate offline e si sincronizzeranno automaticamente.'],
		'review.done.todaySub': ['Today in this deck', 'Heute in diesem Deck', 'Oggi in questo mazzo'],
		'review.done.sub': ['You reviewed {n} cards in {time}', 'Du hast {n} Karten in {time} wiederholt', 'Hai ripassato {n} carte in {time}'],
		'review.done.cards': ['Cards', 'Karten', 'Carte'],
		'review.done.good': ['Correct', 'Richtig', 'Corrette'],
		'review.done.again': ['Again', 'Nochmal', 'Ancora'],
		'review.done.time': ['Time', 'Zeit', 'Tempo'],
		'review.done.avg': ['Avg. interval', 'Ø Intervall', 'Interv. medio'],
		'review.done.streak': ['Streak', 'Serie', 'Serie'],
		'review.done.againBtn': ['Review again', 'Erneut wiederholen', 'Ripassa di nuovo'],

		/* Rate button names (dynamic t('review.rate.' + key)) */
		'review.rate.again': ['Again', 'Nochmal', 'Ancora'],
		'review.rate.hard': ['Hard', 'Schwer', 'Difficile'],
		'review.rate.good': ['Good', 'Gut', 'Buono'],
		'review.rate.easy': ['Easy', 'Leicht', 'Facile'],

		/* Charts: flat labels shared across the UI */
		'again': ['Again', 'Nochmal', 'Ancora'],
		'hard': ['Hard', 'Schwer', 'Difficile'],
		'good': ['Good', 'Gut', 'Buono'],
		'easy': ['Easy', 'Leicht', 'Facile'],
		'heatmap': ['Review heatmap', 'Wiederholungs-Hitzekarte', 'Mappa dei ripassi'],
		'forecast': ['Forecast', 'Prognose', 'Previsione'],

		/* Cards / review counts */
		'reviews': ['reviews', 'Wiederholungen', 'ripassi'],
		'title': ['Title', 'Titel', 'Titolo'],
		'open': ['Open', 'Öffnen', 'Apri'],
		'close': ['Close', 'Schließen', 'Chiudi'],
		'cancel': ['Cancel', 'Abbrechen', 'Annulla'],
		'error': ['Error', 'Fehler', 'Errore'],

		/* CSV import modal */
		'import_csv': ['Import CSV', 'CSV importieren', 'Importa CSV'],
		'csv_file': ['CSV file', 'CSV-Datei', 'File CSV'],
		'csv_hint': ['One card per line: question, answer', 'Eine Karte pro Zeile: Frage, Antwort', 'Una carta per riga: domanda, risposta'],
		'nothing_here': ['No file selected', 'Keine Datei ausgewählt', 'Nessun file selezionato'],
		'title_placeholder': ['Untitled deck', 'Namenloses Deck', 'Mazzo senza titolo'],
		'importing': ['Importing…', 'Importiere…', 'Importazione…'],
		'import_done': ['Import complete', 'Import abgeschlossen', 'Importazione completata'],
		'imported_n': ['{n} imported', '{n} importiert', '{n} importate'],
		'skipped_n': ['{n} skipped', '{n} übersprungen', '{n} saltate'],
		'create_deck': ['Create deck', 'Deck anlegen', 'Crea mazzo'],

		/* Deck detail */
		'deck.dueOn': ['Due {date}', 'Fällig am {date}', 'Da fare il {date}'],

		'lang.de': ['Deutsch', 'Deutsch', 'Deutsch'],
		'lang.en': ['English', 'English', 'English'],
		'lang.it': ['Italiano', 'Italiano', 'Italiano']
	};

	function normalizeLang(lang) {
		var code = String(lang || '').toLowerCase().slice(0, 2);
		return LANGS.indexOf(code) >= 0 ? code : 'en';
	}

	function build(lang) {
		var idx = LANGS.indexOf(lang);
		var out = {};
		for (var key in TABLE) {
			if (Object.prototype.hasOwnProperty.call(TABLE, key)) {
				out[key] = TABLE[key][idx] || TABLE[key][0];
			}
		}
		return out;
	}

	var state = {
		lang: 'en',
		strings: build('en'),
		overrides: Object.create(null)
	};

	function interpolate(str, vars) {
		if (!vars) {
			return str;
		}
		return str.replace(/\{(\w+)\}/g, function (match, name) {
			var value = vars[name];
			return value === undefined || value === null ? match : String(value);
		});
	}

	function t(key, a, b) {
		if (!key) {
			return '';
		}
		/* polymorphic: t(key, vars)  |  t(key, enFallback, vars) */
		var enFallback, vars;
		if (typeof a === 'string') {
			enFallback = a;
			vars = b;
		} else {
			vars = a;
		}
		var strings = state.strings;
		var raw;
		if (vars && typeof vars.n === 'number' && strings[key + (vars.n === 1 ? '_one' : '_other')] !== undefined) {
			raw = strings[key + (vars.n === 1 ? '_one' : '_other')];
		} else if (strings[key] !== undefined) {
			raw = strings[key];
		} else if (enFallback !== undefined) {
			raw = enFallback;
		} else {
			var base = build('en');
			raw = base[key] !== undefined ? base[key] : key;
		}
		return interpolate(raw, vars);
	}

	function setLang(lang) {
		state.lang = normalizeLang(lang);
		state.strings = Object.assign(build(state.lang), state.overrides);
		publish();
		try {
			document.documentElement.setAttribute('lang', state.lang);
		} catch (e) {
			/* noop */
		}
		return state.lang;
	}

	/** Keeps window.RC_I18N (read by rc-core) in sync with the active table. */
	function publish() {
		window.RC_I18N = window.RC_I18N || { en: {}, de: {}, it: {} };
		window.RC_I18N[state.lang] = state.strings;
	}

	/** Merge server-side overrides; returns true when something changed. */
	function setStrings(extra) {
		if (!extra || typeof extra !== 'object') {
			return false;
		}
		/* Nextcloud l10n files wrap the map in {"translations": {...}}. */
		if (extra.translations && typeof extra.translations === 'object') {
			extra = extra.translations;
		}
		var changed = false;
		for (var key in extra) {
			if (!Object.prototype.hasOwnProperty.call(extra, key)) {
				continue;
			}
			var value = extra[key];
			if (value === undefined || value === null || typeof value !== 'string') {
				continue;
			}
			if (state.overrides[key] !== value || state.strings[key] !== value) {
				state.overrides[key] = value;
				changed = true;
			}
		}
		if (changed) {
			state.strings = Object.assign(build(state.lang), state.overrides);
			publish();
		}
		return changed;
	}

	/**
	 * Nextcloud writes l10n/<lang>.json next to the app. Missing files are normal
	 * during development: the defaults above are the fallback.
	 */
	function load(url) {
		if (!url || typeof fetch !== 'function') {
			return Promise.resolve(false);
		}
		return fetch(url, { credentials: 'same-origin', headers: { Accept: 'application/json' } })
			.then(function (res) {
				if (!res.ok) {
					return null;
				}
				return res.json();
			})
			.then(function (json) {
				return json ? setStrings(json) : false;
			})
			.catch(function () {
				return false;
			});
	}

	function init(opts) {
		opts = opts || {};
		var stored = null;
		try {
			stored = window.localStorage.getItem('rc.lang');
		} catch (e) {
			stored = null;
		}
		return setLang(stored || opts.lang || (navigator.language || 'en'));
	}

	function missingKeys(lang) {
		var idx = LANGS.indexOf(normalizeLang(lang));
		var out = [];
		for (var key in TABLE) {
			if (Object.prototype.hasOwnProperty.call(TABLE, key) && !TABLE[key][idx]) {
				out.push(key);
			}
		}
		return out;
	}

	RC.i18n = {
		langs: LANGS.slice(),
		init: init,
		setLang: setLang,
		setStrings: setStrings,
		load: load,
		lang: function () {
			return state.lang;
		},
		keys: function () {
			return Object.keys(TABLE);
		},
		missingKeys: missingKeys,
		t: t
	};
	RC.t = t;

	window.RC_I18N = {
		en: build('en'),
		de: build('de'),
		it: build('it')
	};
	publish();
})();
