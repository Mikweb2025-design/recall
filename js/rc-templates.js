/**
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Recall — ready-made deck templates (Vorlagen) for German schools and universities.
 * Teachers and students copy a template into their own account and edit it freely.
 */
(function () {
	'use strict';
	var RC = window.RC;
	if (!RC || RC.templates) { return; }

	/* [id, subject, schoolType, [grades], lang, title, description, [[front, back], ...]] */
	var T = [
		['einmaleins', 'mathe', 'grundschule', ['2', '3'], 'de', 'Das kleine Einmaleins', 'Mal-Aufgaben sicher im Kopf.',
			[['3 × 4', '12'], ['4 × 6', '24'], ['5 × 7', '35'], ['6 × 6', '36'], ['7 × 8', '56'], ['8 × 8', '64'], ['9 × 6', '54'], ['6 × 7', '42'], ['4 × 9', '36'], ['8 × 9', '72'], ['7 × 9', '63'], ['9 × 9', '81']]],
		['wortarten', 'deutsch', 'grundschule', ['3', '4'], 'de', 'Wortarten', 'Nomen, Verben, Adjektive und Co.',
			[['Was ist ein Nomen?', 'Ein Namenwort. Es wird großgeschrieben: der Baum, die Freude.'], ['Was ist ein Verb?', 'Ein Tuwort. Es sagt, was jemand tut: laufen, lachen.'], ['Was ist ein Adjektiv?', 'Ein Wiewort. Es beschreibt: groß, rot, schnell.'], ['Nenne die bestimmten Artikel.', 'der, die, das'], ['Nenne die unbestimmten Artikel.', 'ein, eine'], ['Was ist ein Pronomen?', 'Ein Fürwort, das ein Nomen ersetzt: er, sie, es.'], ['Welche Satzzeichen beenden Sätze?', 'Punkt (Aussage), Fragezeichen (Frage), Ausrufezeichen (Aufforderung).'], ['Was ist der Plural von „das Kind“?', 'die Kinder'], ['Was ist der Wortstamm von „spielen“?', 'spiel']]],
		['bruchrechnung', 'mathe', 'gymnasium', ['5', '6'], 'de', 'Bruchrechnung', 'Kürzen, erweitern, addieren, multiplizieren.',
			[['Wie kürzt man einen Bruch?', 'Zähler und Nenner durch dieselbe Zahl teilen.'], ['Wie erweitert man einen Bruch?', 'Zähler und Nenner mit derselben Zahl multiplizieren.'], ['Brüche mit gleichem Nenner addieren', 'Zähler addieren, Nenner behalten: 2/7 + 3/7 = 5/7'], ['Brüche mit ungleichem Nenner addieren', 'Erst auf den Hauptnenner bringen, dann Zähler addieren.'], ['Brüche multiplizieren', 'Zähler mal Zähler, Nenner mal Nenner.'], ['Brüche dividieren', 'Mit dem Kehrwert des zweiten Bruchs multiplizieren.'], ['1/2 in Prozent', '50 %'], ['1/4 in Prozent', '25 %'], ['3/4 in Prozent', '75 %'], ['1/5 in Prozent', '20 %'], ['1/10 in Prozent', '10 %']]],
		['englisch5', 'englisch', 'gymnasium', ['5'], 'en', 'Englisch Klasse 5 – Basiswortschatz', 'Deutsch → Englisch.',
			[['die Schule', 'school'], ['der Lehrer', 'teacher'], ['die Hausaufgaben', 'homework'], ['der Freund', 'friend'], ['die Familie', 'family'], ['das Haus', 'house'], ['die Katze', 'cat'], ['das Buch', 'book'], ['der Tisch', 'table'], ['das Fenster', 'window'], ['das Frühstück', 'breakfast'], ['das Wetter', 'weather']]],
		['franz7', 'franzoesisch', 'gymnasium', ['7'], 'fr', 'Französisch Klasse 7 – Premiers mots', 'Deutsch → Französisch.',
			[['Guten Tag', 'bonjour'], ['Danke', 'merci'], ['Bitte (höflich)', 's’il vous plaît'], ['Entschuldigung', 'excusez-moi'], ['die Schule', 'l’école (f.)'], ['der Freund', 'un ami'], ['das Haus', 'la maison'], ['das Wasser', 'l’eau (f.)'], ['das Brot', 'le pain'], ['die Katze', 'le chat / la chatte'], ['der Hund', 'le chien'], ['Auf Wiedersehen', 'au revoir']]],
		['latein', 'latein', 'gymnasium', ['6', '7'], 'la', 'Latein – Grundwortschatz', 'Lateinisch → Deutsch.',
			[['amicus', 'der Freund'], ['aqua', 'das Wasser'], ['terra', 'die Erde, das Land'], ['puella', 'das Mädchen'], ['puer', 'der Junge'], ['domus', 'das Haus'], ['bellum', 'der Krieg'], ['pax', 'der Frieden'], ['rex', 'der König'], ['vita', 'das Leben'], ['laborare', 'arbeiten'], ['videre', 'sehen']]],
		['hauptstaedte', 'erdkunde', 'gymnasium', ['5', '6', '7'], 'de', 'Hauptstädte Europas', 'Land → Hauptstadt.',
			[['Frankreich', 'Paris'], ['Italien', 'Rom'], ['Spanien', 'Madrid'], ['Polen', 'Warschau'], ['Österreich', 'Wien'], ['Schweiz', 'Bern'], ['Niederlande', 'Amsterdam'], ['Belgien', 'Brüssel'], ['Griechenland', 'Athen'], ['Schweden', 'Stockholm'], ['Portugal', 'Lissabon'], ['Norwegen', 'Oslo']]],
		['periodensystem', 'chemie', 'gymnasium', ['8', '9', '10'], 'de', 'Elemente und Symbole', 'Symbol → Element.',
			[['H', 'Wasserstoff'], ['He', 'Helium'], ['C', 'Kohlenstoff'], ['N', 'Stickstoff'], ['O', 'Sauerstoff'], ['Na', 'Natrium'], ['Mg', 'Magnesium'], ['Cl', 'Chlor'], ['Ca', 'Calcium'], ['Fe', 'Eisen (lat. Ferrum)'], ['Cu', 'Kupfer (lat. Cuprum)'], ['Au', 'Gold (lat. Aurum)']]],
		['zelle', 'biologie', 'gymnasium', ['7', '8', '9'], 'de', 'Die Zelle', 'Zellbestandteile und ihre Aufgaben.',
			[['Zellkern', 'Enthält die DNA und steuert die Zelle.'], ['Mitochondrien', 'Kraftwerke der Zelle: Zellatmung, ATP.'], ['Chloroplasten', 'Fotosynthese – nur in Pflanzenzellen.'], ['Zellwand', 'Stabilität – bei Pflanzen, Pilzen, Bakterien.'], ['Zellmembran', 'Begrenzt die Zelle, kontrolliert den Stoffaustausch.'], ['Vakuole', 'Speicher für Wasser und Stoffe (groß bei Pflanzen).'], ['Ribosomen', 'Bauen Proteine zusammen.'], ['Endoplasmatisches Retikulum', 'Transport- und Membransystem der Zelle.'], ['Golgi-Apparat', 'Verpackt und verschickt Stoffe.'], ['Lysosomen', 'Abbau von Stoffen (Verdauung der Zelle).']]],
		['weimar_ns', 'geschichte', 'gymnasium', ['9', '10'], 'de', 'Deutsche Geschichte 1918–1990', 'Wichtige Daten.',
			[['1918', 'Novemberrevolution, Ende des Kaiserreichs, Ausrufung der Republik'], ['1919', 'Versailler Vertrag und Weimarer Verfassung'], ['1923', 'Hyperinflation, Hitlerputsch'], ['1929', 'Weltwirtschaftskrise'], ['30. Januar 1933', 'Hitler wird Reichskanzler'], ['1935', 'Nürnberger Gesetze'], ['9. November 1938', 'Reichspogromnacht'], ['1. September 1939', 'Überfall auf Polen – Beginn des Zweiten Weltkriegs'], ['8. Mai 1945', 'Bedingungslose Kapitulation Deutschlands'], ['23. Mai 1949', 'Grundgesetz tritt in Kraft'], ['13. August 1961', 'Bau der Berliner Mauer'], ['9. November 1989', 'Fall der Berliner Mauer'], ['3. Oktober 1990', 'Wiedervereinigung']]],
		['physik_formeln', 'physik', 'realschule', ['8', '9', '10'], 'de', 'Physik – Formeln und Einheiten', 'Wichtige Formeln der Mittelstufe.',
			[['Geschwindigkeit', 'v = s / t (m/s)'], ['Kraft', 'F = m · a (Newton)'], ['Gewichtskraft', 'F = m · g (g ≈ 9,81 N/kg)'], ['Druck', 'p = F / A (Pascal)'], ['Dichte', 'ρ = m / V'], ['Arbeit', 'W = F · s (Joule)'], ['Leistung', 'P = W / t (Watt)'], ['Ohmsches Gesetz', 'U = R · I'], ['Elektrische Leistung', 'P = U · I'], ['Kinetische Energie', 'E = ½ · m · v²'], ['Lageenergie', 'E = m · g · h'], ['Wirkungsgrad', 'η = Nutzenergie / aufgewendete Energie']]],
		['informatik', 'informatik', 'gymnasium', ['8', '9', '10', '11'], 'de', 'Informatik Grundlagen', 'Begriffe, die jeder kennen sollte.',
			[['Was ist ein Algorithmus?', 'Eine eindeutige Schritt-für-Schritt-Anleitung zur Lösung eines Problems.'], ['1 Byte besteht aus …', '8 Bit'], ['Dezimal 10 in Binär', '1010'], ['Was ist eine Variable?', 'Ein benannter Speicherplatz für einen Wert.'], ['Was macht eine Schleife?', 'Wiederholt Anweisungen, solange eine Bedingung gilt.'], ['Was ist eine IP-Adresse?', 'Die Adresse eines Geräts im Netzwerk.'], ['Unterschied HTTP / HTTPS', 'HTTPS verschlüsselt die Verbindung.'], ['Wofür steht SQL?', 'Structured Query Language – Abfragesprache für Datenbanken.'], ['RAM vs. Festplatte', 'RAM: schneller, flüchtiger Arbeitsspeicher; Festplatte: dauerhafter Speicher.'], ['Was ist Phishing?', 'Betrug mit gefälschten Nachrichten, um Zugangsdaten zu stehlen.']]],
		['bwl_kennzahlen', 'wirtschaft', 'uni', ['S1', 'S2', 'S3'], 'de', 'BWL – Kennzahlen', 'Wichtige Kennzahlen für die Klausur.',
			[['Eigenkapitalquote', 'Eigenkapital / Gesamtkapital × 100'], ['Umsatzrentabilität', 'Gewinn / Umsatz × 100'], ['Gesamtkapitalrentabilität', '(Gewinn + Fremdkapitalzinsen) / Gesamtkapital × 100'], ['Liquidität 2. Grades', '(Zahlungsmittel + kurzfristige Forderungen) / kurzfristige Verbindlichkeiten'], ['Deckungsbeitrag', 'Erlöse − variable Kosten'], ['Break-even-Menge', 'Fixkosten / Stückdeckungsbeitrag'], ['EBIT', 'Ergebnis vor Zinsen und Steuern'], ['Cashflow', 'Zahlungsmittelüberschuss einer Periode'], ['Skonto', 'Preisnachlass bei schneller Zahlung'], ['Anlage- vs. Umlaufvermögen', 'Anlage: dauerhaft genutzt; Umlauf: kurzfristig gehalten (Vorräte, Forderungen).']]],
		['bgb', 'recht', 'uni', ['S1', 'S2'], 'de', 'BGB – Grundbegriffe', 'Allgemeiner Teil und Kaufrecht.',
			[['Rechtsfähigkeit (§ 1 BGB)', 'Beginnt mit Vollendung der Geburt.'], ['Geschäftsunfähig', 'Unter 7 Jahren (§ 104 BGB).'], ['Beschränkt geschäftsfähig', '7 bis 17 Jahre (§ 106 BGB).'], ['Vertrag', 'Zwei übereinstimmende Willenserklärungen: Angebot und Annahme.'], ['Regelmäßige Verjährungsfrist', '3 Jahre (§ 195 BGB).'], ['Eigentum vs. Besitz', 'Eigentum: rechtliche Herrschaft; Besitz: tatsächliche Sachherrschaft.'], ['Abstraktionsprinzip', 'Verpflichtungs- und Verfügungsgeschäft sind getrennt zu beurteilen.'], ['Kaufvertrag', '§ 433 BGB: Übergabe und Eigentum vs. Kaufpreis und Abnahme.'], ['Gewährleistung beim Kauf', 'Regelmäßig 2 Jahre (§ 438 BGB).'], ['Widerrufsrecht bei Fernabsatz', '14 Tage.']]],
		['arbeitsrecht', 'recht', 'berufsschule', ['L1', 'L2', 'L3'], 'de', 'Arbeitsrecht in der Ausbildung', 'Rechte und Pflichten im Betrieb.',
			[['Probezeit in der Ausbildung', 'Mindestens 1, höchstens 4 Monate.'], ['Jugendliche: Höchstarbeitszeit', '8 Stunden täglich, 40 Stunden pro Woche (JArbSchG).'], ['Grundkündigungsfrist (§ 622 BGB)', '4 Wochen zum 15. oder zum Monatsende.'], ['Fünf Zweige der Sozialversicherung', 'Kranken-, Pflege-, Renten-, Arbeitslosen- und Unfallversicherung.'], ['Wann wird ein Betriebsrat gewählt?', 'In Betrieben ab 5 ständigen wahlberechtigten Arbeitnehmern.'], ['Kündigungsschutzgesetz gilt …', 'Nach 6 Monaten Betriebszugehörigkeit in Betrieben mit mehr als 10 Beschäftigten.'], ['Wer vertritt Auszubildende im Betrieb?', 'Die Jugend- und Auszubildendenvertretung (JAV).'], ['Ausbildungsnachweis', 'Berichtsheft – wird regelmäßig geführt und gegengezeichnet.']]]
	];

	var list = T.map(function (r) {
		return { id: r[0], subject: r[1], schoolType: r[2], grades: r[3], lang: r[4], title: r[5], description: r[6], cards: r[7].map(function (c) { return { front: c[0], back: c[1] }; }) };
	});

	RC.templates = {
		list: list,
		get: function (id) { return list.filter(function (x) { return x.id === id; })[0] || null; },
		/** Creates a deck from a template, returns the new deck. */
		install: function (id, extra) {
			var tpl = RC.templates.get(id);
			if (!tpl) { return Promise.reject(new Error('unknown template')); }
			extra = extra || {};
			var sch = RC.school;
			var color = sch ? sch.subjectColor(tpl.subject) : '#0d9488';
			return RC.api.post('/api/decks', {
				title: tpl.title, description: tpl.description, lang: tpl.lang, topic: extra.topic || '', color: color,
				schoolType: tpl.schoolType, grade: (extra.grade || tpl.grades[0] || ''), subject: tpl.subject, dailyLimit: extra.dailyLimit || 50
			}).then(function (deck) {
				var id2 = deck.id;
				var chain = Promise.resolve();
				tpl.cards.forEach(function (c) { chain = chain.then(function () { return RC.api.post('/api/decks/' + id2 + '/cards', { front: c.front, back: c.back, tags: tpl.subject }); }); });
				return chain.then(function () { return deck; });
			});
		}
	};
})();
