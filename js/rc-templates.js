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
		['einmaleins', 'mathe', 'grundschule', ['2', '3', '4'], 'de', 'Das kleine Einmaleins', 'Alle Mal-Aufgaben von 2 bis 10.',
			[['2 × 2', '4'], ['2 × 3', '6'], ['2 × 4', '8'], ['2 × 5', '10'], ['2 × 6', '12'], ['2 × 7', '14'], ['2 × 8', '16'], ['2 × 9', '18'], ['2 × 10', '20'], ['3 × 3', '9'], ['3 × 4', '12'], ['3 × 5', '15'], ['3 × 6', '18'], ['3 × 7', '21'], ['3 × 8', '24'], ['3 × 9', '27'], ['3 × 10', '30'], ['4 × 4', '16'], ['4 × 5', '20'], ['4 × 6', '24'], ['4 × 7', '28'], ['4 × 8', '32'], ['4 × 9', '36'], ['4 × 10', '40'], ['5 × 5', '25'], ['5 × 6', '30'], ['5 × 7', '35'], ['5 × 8', '40'], ['5 × 9', '45'], ['5 × 10', '50'], ['6 × 6', '36'], ['6 × 7', '42'], ['6 × 8', '48'], ['6 × 9', '54'], ['6 × 10', '60'], ['7 × 7', '49'], ['7 × 8', '56'], ['7 × 9', '63'], ['7 × 10', '70'], ['8 × 8', '64'], ['8 × 9', '72'], ['8 × 10', '80'], ['9 × 9', '81'], ['9 × 10', '90'], ['10 × 10', '100']]],
		['wortarten', 'deutsch', 'grundschule', ['3', '4'], 'de', 'Wortarten', 'Nomen, Verben, Adjektive und Co.',
			[['Was ist ein Nomen?', 'Ein Namenwort. Es wird großgeschrieben: der Baum, die Freude.'], ['Was ist ein Verb?', 'Ein Tuwort. Es sagt, was jemand tut: laufen, lachen.'], ['Was ist ein Adjektiv?', 'Ein Wiewort. Es beschreibt: groß, rot, schnell.'], ['Nenne die bestimmten Artikel.', 'der, die, das'], ['Nenne die unbestimmten Artikel.', 'ein, eine'], ['Was ist ein Pronomen?', 'Ein Fürwort, das ein Nomen ersetzt: er, sie, es.'], ['Welche Satzzeichen beenden Sätze?', 'Punkt (Aussage), Fragezeichen (Frage), Ausrufezeichen (Aufforderung).'], ['Was ist der Plural von „das Kind“?', 'die Kinder'], ['Was ist der Wortstamm von „spielen“?', 'spiel']]],
		['bruchrechnung', 'mathe', 'gymnasium', ['5', '6'], 'de', 'Bruchrechnung', 'Kürzen, erweitern, addieren, multiplizieren.',
			[['Wie kürzt man einen Bruch?', 'Zähler und Nenner durch dieselbe Zahl teilen.'], ['Wie erweitert man einen Bruch?', 'Zähler und Nenner mit derselben Zahl multiplizieren.'], ['Brüche mit gleichem Nenner addieren', 'Zähler addieren, Nenner behalten: 2/7 + 3/7 = 5/7'], ['Brüche mit ungleichem Nenner addieren', 'Erst auf den Hauptnenner bringen, dann Zähler addieren.'], ['Brüche multiplizieren', 'Zähler mal Zähler, Nenner mal Nenner.'], ['Brüche dividieren', 'Mit dem Kehrwert des zweiten Bruchs multiplizieren.'], ['1/2 in Prozent', '50 %'], ['1/4 in Prozent', '25 %'], ['3/4 in Prozent', '75 %'], ['1/5 in Prozent', '20 %'], ['1/10 in Prozent', '10 %']]],
		['englisch5', 'englisch', 'gymnasium', ['5'], 'en', 'Englisch Klasse 5 – Basiswortschatz', 'Deutsch → Englisch.',
			[['die Schule', 'school'], ['der Lehrer', 'teacher'], ['die Hausaufgaben', 'homework'], ['der Freund', 'friend'], ['die Familie', 'family'], ['das Haus', 'house'], ['die Katze', 'cat'], ['das Buch', 'book'], ['der Tisch', 'table'], ['das Fenster', 'window'], ['das Frühstück', 'breakfast'], ['das Wetter', 'weather'], ['der Bruder', 'brother'], ['die Schwester', 'sister'], ['die Mutter', 'mother'], ['der Vater', 'father'], ['der Apfel', 'apple'], ['das Wasser', 'water'], ['der Stift', 'pen'], ['das Heft', 'exercise book'], ['der Garten', 'garden'], ['die Stadt', 'town / city'], ['der Bus', 'bus'], ['das Fahrrad', 'bike / bicycle'], ['heute', 'today'], ['morgen', 'tomorrow'], ['gestern', 'yesterday'], ['Montag', 'Monday'], ['Freitag', 'Friday'], ['rot', 'red'], ['blau', 'blue'], ['grün', 'green']]],
		['franz7', 'franzoesisch', 'gymnasium', ['7'], 'fr', 'Französisch Klasse 7 – Premiers mots', 'Deutsch → Französisch.',
			[['Guten Tag', 'bonjour'], ['Danke', 'merci'], ['Bitte (höflich)', 's’il vous plaît'], ['Entschuldigung', 'excusez-moi'], ['die Schule', 'l’école (f.)'], ['der Freund', 'un ami'], ['das Haus', 'la maison'], ['das Wasser', 'l’eau (f.)'], ['das Brot', 'le pain'], ['die Katze', 'le chat / la chatte'], ['der Hund', 'le chien'], ['Auf Wiedersehen', 'au revoir']]],
		['latein', 'latein', 'gymnasium', ['6', '7'], 'la', 'Latein – Grundwortschatz', 'Lateinisch → Deutsch.',
			[['amicus', 'der Freund'], ['aqua', 'das Wasser'], ['terra', 'die Erde, das Land'], ['puella', 'das Mädchen'], ['puer', 'der Junge'], ['domus', 'das Haus'], ['bellum', 'der Krieg'], ['pax', 'der Frieden'], ['rex', 'der König'], ['vita', 'das Leben'], ['laborare', 'arbeiten'], ['videre', 'sehen'], ['audire', 'hören'], ['venire', 'kommen'], ['dicere', 'sagen'], ['scribere', 'schreiben'], ['legere', 'lesen'], ['esse', 'sein'], ['posse', 'können'], ['dominus', 'der Herr'], ['servus', 'der Sklave, der Diener'], ['urbs', 'die Stadt'], ['via', 'der Weg, die Straße'], ['populus', 'das Volk'], ['deus', 'der Gott'], ['magnus', 'groß'], ['bonus', 'gut'], ['et', 'und'], ['sed', 'aber'], ['non', 'nicht']]],
		['hauptstaedte', 'erdkunde', 'gymnasium', ['5', '6', '7'], 'de', 'Hauptstädte Europas', 'Land → Hauptstadt.',
			[['Frankreich', 'Paris'], ['Italien', 'Rom'], ['Spanien', 'Madrid'], ['Polen', 'Warschau'], ['Österreich', 'Wien'], ['Schweiz', 'Bern'], ['Niederlande', 'Amsterdam'], ['Belgien', 'Brüssel'], ['Griechenland', 'Athen'], ['Schweden', 'Stockholm'], ['Portugal', 'Lissabon'], ['Norwegen', 'Oslo'], ['Dänemark', 'Kopenhagen'], ['Finnland', 'Helsinki'], ['Irland', 'Dublin'], ['Großbritannien', 'London'], ['Island', 'Reykjavík'], ['Luxemburg', 'Luxemburg'], ['Tschechien', 'Prag'], ['Slowakei', 'Bratislava'], ['Ungarn', 'Budapest'], ['Slowenien', 'Ljubljana'], ['Kroatien', 'Zagreb'], ['Serbien', 'Belgrad'], ['Rumänien', 'Bukarest'], ['Bulgarien', 'Sofia'], ['Estland', 'Tallinn'], ['Lettland', 'Riga'], ['Litauen', 'Vilnius'], ['Ukraine', 'Kyjiw (Kiew)']]],
		['periodensystem', 'chemie', 'gymnasium', ['8', '9', '10'], 'de', 'Elemente und Symbole', 'Symbol → Element.',
			[['H', 'Wasserstoff'], ['He', 'Helium'], ['C', 'Kohlenstoff'], ['N', 'Stickstoff'], ['O', 'Sauerstoff'], ['Na', 'Natrium'], ['Mg', 'Magnesium'], ['Cl', 'Chlor'], ['Ca', 'Calcium'], ['Fe', 'Eisen (lat. Ferrum)'], ['Cu', 'Kupfer (lat. Cuprum)'], ['Au', 'Gold (lat. Aurum)'], ['Li', 'Lithium'], ['B', 'Bor'], ['F', 'Fluor'], ['Ne', 'Neon'], ['Al', 'Aluminium'], ['Si', 'Silicium'], ['P', 'Phosphor'], ['S', 'Schwefel'], ['Ar', 'Argon'], ['K', 'Kalium'], ['Zn', 'Zink'], ['Ag', 'Silber (lat. Argentum)'], ['Sn', 'Zinn (lat. Stannum)'], ['Pb', 'Blei (lat. Plumbum)'], ['Hg', 'Quecksilber (lat. Hydrargyrum)'], ['I', 'Iod'], ['U', 'Uran']]],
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
			[['Probezeit in der Ausbildung', 'Mindestens 1, höchstens 4 Monate.'], ['Jugendliche: Höchstarbeitszeit', '8 Stunden täglich, 40 Stunden pro Woche (JArbSchG).'], ['Grundkündigungsfrist (§ 622 BGB)', '4 Wochen zum 15. oder zum Monatsende.'], ['Fünf Zweige der Sozialversicherung', 'Kranken-, Pflege-, Renten-, Arbeitslosen- und Unfallversicherung.'], ['Wann wird ein Betriebsrat gewählt?', 'In Betrieben ab 5 ständigen wahlberechtigten Arbeitnehmern.'], ['Kündigungsschutzgesetz gilt …', 'Nach 6 Monaten Betriebszugehörigkeit in Betrieben mit mehr als 10 Beschäftigten.'], ['Wer vertritt Auszubildende im Betrieb?', 'Die Jugend- und Auszubildendenvertretung (JAV).'], ['Ausbildungsnachweis', 'Berichtsheft – wird regelmäßig geführt und gegengezeichnet.']]],
		['artikel', 'deutsch', 'grundschule', ['1', '2', '3'], 'de', 'Der, die oder das?', 'Den richtigen Artikel finden.',
			[['Tisch', 'der Tisch'], ['Lampe', 'die Lampe'], ['Haus', 'das Haus'], ['Sonne', 'die Sonne'], ['Mond', 'der Mond'], ['Auto', 'das Auto'], ['Baum', 'der Baum'], ['Blume', 'die Blume'], ['Kind', 'das Kind'], ['Schule', 'die Schule'], ['Buch', 'das Buch'], ['Stuhl', 'der Stuhl'], ['Fenster', 'das Fenster'], ['Katze', 'die Katze'], ['Hund', 'der Hund'], ['Apfel', 'der Apfel'], ['Banane', 'die Banane'], ['Brot', 'das Brot'], ['Tür', 'die Tür'], ['Bett', 'das Bett']]],
		['plusminus', 'mathe', 'grundschule', ['1', '2'], 'de', 'Plus und Minus bis 100', 'Kopfrechnen im Hunderterraum.',
			[['7 + 8', '15'], ['13 + 9', '22'], ['25 + 17', '42'], ['36 + 48', '84'], ['50 + 45', '95'], ['64 + 29', '93'], ['15 − 7', '8'], ['22 − 9', '13'], ['40 − 18', '22'], ['63 − 27', '36'], ['81 − 45', '36'], ['100 − 37', '63'], ['19 + 19', '38'], ['72 − 50', '22'], ['47 + 53', '100'], ['90 − 66', '24']]],
		['tiere', 'sachunterricht', 'grundschule', ['3', '4'], 'de', 'Tiere und Pflanzen', 'Sachunterricht: Natur entdecken.',
			[['Wie viele Beine hat ein Insekt?', '6 Beine'], ['Wie viele Beine hat eine Spinne?', '8 Beine – Spinnen sind keine Insekten.'], ['Ist ein Wal ein Fisch?', 'Nein, ein Säugetier: Er atmet mit Lungen und säugt seine Jungen.'], ['Woran erkennt man ein Säugetier?', 'Die Jungen trinken Milch bei der Mutter.'], ['Wie heißt der Nachwuchs eines Frosches?', 'Kaulquappe'], ['Zu welcher Tiergruppe gehört der Frosch?', 'Amphibien (Lurche)'], ['Was macht der Igel im Winter?', 'Winterschlaf'], ['Kann eine Fledermaus fliegen?', 'Ja – sie ist das einzige Säugetier, das wirklich fliegen kann.'], ['Was wird aus einer Raupe?', 'Ein Schmetterling (über die Puppe).'], ['Warum sind Bienen wichtig?', 'Sie bestäuben Blüten, so entstehen Früchte.'], ['Was brauchen Pflanzen zum Wachsen?', 'Licht, Wasser, Luft und Nährstoffe.'], ['Wie nennt man Tiere, die nur Pflanzen fressen?', 'Pflanzenfresser']]],
		['englisch_gs', 'englisch', 'grundschule', ['3', '4'], 'en', 'Englisch Grundschule – Farben und Zahlen', 'Deutsch → Englisch.',
			[['rot', 'red'], ['blau', 'blue'], ['gelb', 'yellow'], ['grün', 'green'], ['schwarz', 'black'], ['weiß', 'white'], ['eins', 'one'], ['zwei', 'two'], ['drei', 'three'], ['vier', 'four'], ['fünf', 'five'], ['zehn', 'ten'], ['zwölf', 'twelve'], ['zwanzig', 'twenty'], ['der Hund', 'dog'], ['die Katze', 'cat'], ['der Vogel', 'bird'], ['das Pferd', 'horse']]],
		['bundeslaender', 'erdkunde', 'gymnasium', ['5', '6'], 'de', 'Bundesländer und Hauptstädte', 'Alle 16 Länder der Bundesrepublik.',
			[['Baden-Württemberg', 'Stuttgart'], ['Bayern', 'München'], ['Berlin', 'Berlin'], ['Brandenburg', 'Potsdam'], ['Bremen', 'Bremen'], ['Hamburg', 'Hamburg'], ['Hessen', 'Wiesbaden'], ['Mecklenburg-Vorpommern', 'Schwerin'], ['Niedersachsen', 'Hannover'], ['Nordrhein-Westfalen', 'Düsseldorf'], ['Rheinland-Pfalz', 'Mainz'], ['Saarland', 'Saarbrücken'], ['Sachsen', 'Dresden'], ['Sachsen-Anhalt', 'Magdeburg'], ['Schleswig-Holstein', 'Kiel'], ['Thüringen', 'Erfurt']]],
		['irregular', 'englisch', 'gymnasium', ['6', '7', '8'], 'en', 'Irregular verbs', 'Infinitive → simple past → past participle.',
			[['be', 'was/were – been'], ['go', 'went – gone'], ['see', 'saw – seen'], ['take', 'took – taken'], ['write', 'wrote – written'], ['eat', 'ate – eaten'], ['drink', 'drank – drunk'], ['buy', 'bought – bought'], ['think', 'thought – thought'], ['bring', 'brought – brought'], ['find', 'found – found'], ['give', 'gave – given'], ['know', 'knew – known'], ['speak', 'spoke – spoken'], ['begin', 'began – begun'], ['swim', 'swam – swum'], ['run', 'ran – run'], ['come', 'came – come'], ['make', 'made – made'], ['teach', 'taught – taught'], ['fly', 'flew – flown'], ['sing', 'sang – sung'], ['break', 'broke – broken'], ['choose', 'chose – chosen']]],
		['geometrie', 'mathe', 'realschule', ['7', '8', '9', '10'], 'de', 'Flächen und Körper', 'Formeln der Geometrie.',
			[['Fläche Rechteck', 'A = a · b'], ['Umfang Rechteck', 'U = 2 · (a + b)'], ['Fläche Quadrat', 'A = a²'], ['Fläche Dreieck', 'A = ½ · g · h'], ['Fläche Parallelogramm', 'A = g · h'], ['Fläche Trapez', 'A = ½ · (a + c) · h'], ['Fläche Kreis', 'A = π · r²'], ['Umfang Kreis', 'U = 2 · π · r'], ['Satz des Pythagoras', 'a² + b² = c² (c = Hypotenuse)'], ['Volumen Würfel', 'V = a³'], ['Volumen Quader', 'V = a · b · c'], ['Volumen Zylinder', 'V = π · r² · h'], ['Volumen Kegel', 'V = ⅓ · π · r² · h'], ['Volumen Kugel', 'V = 4/3 · π · r³'], ['Winkelsumme im Dreieck', '180°'], ['Winkelsumme im Viereck', '360°']]],
		['organe', 'biologie', 'realschule', ['7', '8', '9'], 'de', 'Organe des Menschen', 'Bau und Aufgaben.',
			[['Herz', 'Pumpt das Blut durch den Körper.'], ['Lunge', 'Gasaustausch: nimmt Sauerstoff auf, gibt Kohlenstoffdioxid ab.'], ['Leber', 'Entgiftet, bildet Galle, speichert Nährstoffe.'], ['Nieren', 'Filtern das Blut und bilden Urin.'], ['Magen', 'Zerkleinert und verdaut die Nahrung mit Magensäure.'], ['Dünndarm', 'Nimmt die Nährstoffe ins Blut auf.'], ['Dickdarm', 'Entzieht dem Nahrungsbrei Wasser.'], ['Gehirn', 'Steuerzentrale: Denken, Wahrnehmen, Bewegung.'], ['Haut', 'Größtes Organ: Schutz, Temperatur, Tastsinn.'], ['Bauchspeicheldrüse', 'Bildet Verdauungssäfte und das Hormon Insulin.'], ['Rote Blutkörperchen', 'Transportieren Sauerstoff.'], ['Weiße Blutkörperchen', 'Wehren Krankheitserreger ab.']]],
		['saeuren', 'chemie', 'realschule', ['8', '9', '10'], 'de', 'Säuren, Basen und Salze', 'Grundbegriffe der Chemie.',
			[['pH-Wert unter 7', 'sauer'], ['pH-Wert 7', 'neutral'], ['pH-Wert über 7', 'basisch (alkalisch)'], ['Salzsäure', 'HCl'], ['Schwefelsäure', 'H₂SO₄'], ['Natronlauge', 'NaOH (in Wasser gelöst)'], ['Neutralisation', 'Säure + Base → Salz + Wasser'], ['Kochsalz', 'NaCl (Natriumchlorid)'], ['Wasser', 'H₂O'], ['Kohlenstoffdioxid', 'CO₂'], ['Ammoniak', 'NH₃'], ['Säure nach Brønsted', 'Gibt Protonen (H⁺) ab.'], ['Base nach Brønsted', 'Nimmt Protonen (H⁺) auf.'], ['Woran erkennt man sauer oder basisch?', 'Mit einem Indikator, z. B. Universalindikator.']]],
		['rom', 'geschichte', 'gymnasium', ['6', '7'], 'de', 'Das antike Rom', 'Daten und Begriffe.',
			[['Gründung Roms laut Sage', '753 v. Chr. – Romulus und Remus'], ['Ermordung Caesars', '44 v. Chr. (Iden des März)'], ['Erster römischer Kaiser', 'Augustus (ab 27 v. Chr.)'], ['Ausbruch des Vesuv – Pompeji zerstört', '79 n. Chr.'], ['Ende des Weströmischen Reiches', '476 n. Chr.'], ['Senat', 'Versammlung erfahrener Politiker, beriet die Magistrate.'], ['Limes', 'Grenzbefestigung des Römischen Reiches, z. B. in Germanien.'], ['Forum Romanum', 'Politischer und religiöser Mittelpunkt Roms.'], ['Kolosseum', 'Amphitheater für Gladiatorenkämpfe.'], ['Sprache der Römer', 'Latein']]],
		['grundgesetz', 'politik', 'realschule', ['8', '9', '10'], 'de', 'Grundgesetz und Staat', 'Politik / Sozialkunde.',
			[['Artikel 1 GG', 'Die Würde des Menschen ist unantastbar.'], ['Artikel 3 GG', 'Alle Menschen sind vor dem Gesetz gleich.'], ['Artikel 5 GG', 'Meinungs-, Presse- und Informationsfreiheit'], ['Artikel 20 GG', 'Deutschland ist ein demokratischer und sozialer Bundesstaat.'], ['Inkrafttreten des Grundgesetzes', '23. Mai 1949'], ['Wer wählt die Bundeskanzlerin / den Bundeskanzler?', 'Der Bundestag'], ['Wer wählt die Bundespräsidentin / den Bundespräsidenten?', 'Die Bundesversammlung'], ['Amtszeit Bundespräsident', '5 Jahre'], ['Wahlperiode des Bundestages', '4 Jahre'], ['Wen vertritt der Bundesrat?', 'Die Länder'], ['Sitz des Bundesverfassungsgerichts', 'Karlsruhe'], ['Wahlalter bei der Bundestagswahl', '18 Jahre'], ['Gewaltenteilung', 'Legislative, Exekutive, Judikative']]],
		['spanisch_a1', 'spanisch', 'gymnasium', ['7', '8'], 'es', 'Spanisch A1 – Primeras palabras', 'Deutsch → Spanisch.',
			[['Hallo', 'hola'], ['Danke', 'gracias'], ['Bitte', 'por favor'], ['Tschüss', 'adiós'], ['Guten Morgen', 'buenos días'], ['das Haus', 'la casa'], ['der Hund', 'el perro'], ['die Katze', 'el gato'], ['das Wasser', 'el agua'], ['das Buch', 'el libro'], ['die Schule', 'la escuela'], ['der Freund', 'el amigo'], ['essen', 'comer'], ['trinken', 'beber'], ['sprechen', 'hablar'], ['leben, wohnen', 'vivir']]],
		['ableitung', 'mathe', 'gymnasium', ['11', '12', '13'], 'de', 'Ableitungsregeln', 'Differentialrechnung, Oberstufe.',
			[['Ableitung einer Konstanten', '0'], ['Potenzregel: (xⁿ)′', 'n · xⁿ⁻¹'], ['Faktorregel: (c · f)′', 'c · f′'], ['Summenregel: (f + g)′', 'f′ + g′'], ['Produktregel: (u · v)′', 'u′ · v + u · v′'], ['Quotientenregel: (u / v)′', '(u′ · v − u · v′) / v²'], ['Kettenregel: (f(g(x)))′', 'f′(g(x)) · g′(x)'], ['(eˣ)′', 'eˣ'], ['(ln x)′', '1/x'], ['(sin x)′', 'cos x'], ['(cos x)′', '−sin x'], ['(√x)′', '1 / (2√x)'], ['Notwendige Bedingung für Extremstelle', 'f′(x) = 0'], ['Notwendige Bedingung für Wendestelle', 'f″(x) = 0']]],
		['genetik', 'biologie', 'gymnasium', ['11', '12', '13'], 'de', 'Genetik', 'Molekularbiologie, Oberstufe.',
			[['DNA', 'Desoxyribonukleinsäure – Träger der Erbinformation'], ['Basen der DNA', 'Adenin, Thymin, Guanin, Cytosin'], ['Basenpaarung', 'A–T und G–C'], ['In der RNA ersetzt … das Thymin', 'Uracil'], ['Transkription', 'DNA → mRNA, im Zellkern'], ['Translation', 'mRNA → Protein, an den Ribosomen'], ['Codon', 'Drei aufeinanderfolgende Basen, die eine Aminosäure codieren'], ['Mitose', 'Teilung in zwei genetisch gleiche Tochterzellen'], ['Meiose', 'Bildung von Keimzellen mit halbem Chromosomensatz'], ['Chromosomen beim Menschen', '46 (23 Paare)'], ['Mutation', 'Dauerhafte Veränderung der Erbinformation'], ['Gen', 'DNA-Abschnitt mit der Information für ein Genprodukt, meist ein Protein']]],
		['stilmittel', 'englisch', 'gymnasium', ['10', '11', '12', '13'], 'en', 'Stylistic devices', 'Text analysis.',
			[['alliteration', 'Mehrere Wörter beginnen mit demselben Laut.'], ['metaphor', 'Bildhafter Vergleich ohne „like“ oder „as“.'], ['simile', 'Vergleich mit „like“ oder „as“.'], ['personification', 'Dinge oder Tiere erhalten menschliche Eigenschaften.'], ['hyperbole', 'Starke Übertreibung.'], ['rhetorical question', 'Frage, auf die keine Antwort erwartet wird.'], ['anaphora', 'Wiederholung desselben Wortes am Satz- oder Versanfang.'], ['enumeration', 'Aufzählung'], ['irony', 'Das Gegenteil des Gemeinten wird gesagt.'], ['oxymoron', 'Verbindung widersprüchlicher Begriffe, z. B. „deafening silence“.'], ['onomatopoeia', 'Lautmalerei, z. B. „buzz“.'], ['euphemism', 'Beschönigender Ausdruck.']]],
		['epochen', 'deutsch', 'gymnasium', ['11', '12', '13'], 'de', 'Literaturepochen', 'Zeiträume (ca.) und Werke.',
			[['Barock', 'ca. 1600–1720'], ['Aufklärung', 'ca. 1720–1800'], ['Sturm und Drang', 'ca. 1765–1785'], ['Weimarer Klassik', 'ca. 1786–1805'], ['Romantik', 'ca. 1795–1840'], ['Realismus', 'ca. 1848–1890'], ['Naturalismus', 'ca. 1880–1900'], ['Expressionismus', 'ca. 1910–1925'], ['„Nathan der Weise“ (Lessing)', 'Aufklärung'], ['„Die Räuber“ (Schiller)', 'Sturm und Drang'], ['„Faust I“ (Goethe)', 'Weimarer Klassik'], ['„Woyzeck“ (Büchner)', 'Vormärz, Dramenfragment']]],
		['buchfuehrung', 'wirtschaft', 'berufsschule', ['L1', 'L2'], 'de', 'Buchführung Grundlagen', 'Kaufmännische Ausbildung.',
			[['Soll', 'Linke Seite eines Kontos'], ['Haben', 'Rechte Seite eines Kontos'], ['Aktiva', 'Vermögen: Anlage- und Umlaufvermögen'], ['Passiva', 'Kapital: Eigenkapital und Fremdkapital'], ['Bilanz', 'Gegenüberstellung von Vermögen und Kapital zu einem Stichtag'], ['Inventur', 'Körperliche Bestandsaufnahme aller Vermögensteile und Schulden'], ['Inventar', 'Ausführliches Bestandsverzeichnis nach der Inventur'], ['Buchungssatz', 'Soll an Haben'], ['Aufwand', 'Mindert das Eigenkapital'], ['Ertrag', 'Mehrt das Eigenkapital'], ['GuV', 'Gewinn- und Verlustrechnung'], ['Abschreibung', 'Erfasst die Wertminderung von Anlagegütern'], ['Umsatzsteuer – Regelsatz', '19 %'], ['Umsatzsteuer – ermäßigter Satz', '7 %']]],
		['psychologie', 'psychologie', 'uni', ['S1', 'S2'], 'de', 'Psychologie – Grundbegriffe', 'Einführung.',
			[['Klassische Konditionierung', 'Lernen durch Verknüpfung von Reizen (Pawlow)'], ['Operante Konditionierung', 'Lernen durch Konsequenzen wie Verstärkung (Skinner)'], ['Arbeitsgedächtnis', 'Modell nach Baddeley: hält und verarbeitet Informationen kurzzeitig'], ['Kognitive Dissonanz', 'Unangenehmer Zustand bei widersprüchlichen Kognitionen (Festinger)'], ['Bestätigungsfehler', 'Tendenz, Informationen zu bevorzugen, die eigene Annahmen bestätigen'], ['Placebo-Effekt', 'Wirkung durch Erwartung, ohne Wirkstoff'], ['Reliabilität', 'Zuverlässigkeit einer Messung'], ['Validität', 'Misst ein Test, was er messen soll?'], ['Korrelation ≠ Kausalität', 'Ein Zusammenhang beweist keine Ursache.'], ['Bystander-Effekt', 'Je mehr Zuschauer, desto seltener hilft der Einzelne.'], ['Bedürfnispyramide', 'Modell nach Maslow']]],
		['statistik', 'mathe', 'uni', ['S1', 'S2', 'S3'], 'de', 'Statistik Grundlagen', 'Beschreibende und schließende Statistik.',
			[['Arithmetisches Mittel', 'Summe aller Werte / Anzahl der Werte'], ['Median', 'Mittlerer Wert der geordneten Datenreihe'], ['Modus', 'Häufigster Wert'], ['Spannweite', 'Maximum − Minimum'], ['Varianz', 'Mittlere quadratische Abweichung vom Mittelwert'], ['Standardabweichung', 'Wurzel aus der Varianz'], ['Korrelationskoeffizient r', 'Liegt zwischen −1 und +1'], ['Nullhypothese H₀', 'Annahme „kein Effekt“, die getestet wird'], ['p-Wert', 'Wahrscheinlichkeit für ein mindestens so extremes Ergebnis, wenn H₀ gilt'], ['Übliches Signifikanzniveau', '5 % (α = 0,05)'], ['Normalverteilung', 'Symmetrische, glockenförmige Verteilung'], ['Stichprobe', 'Teilmenge der Grundgesamtheit']]]
	];

	/* A deck belongs to a stage; the stage lists every school type it fits. */
	var STAGE_TYPES = {
		p: ['grundschule', 'foerderschule'],
		s1: ['hauptschule', 'realschule', 'gymnasium', 'gesamtschule', 'foerderschule'],
		s2: ['gymnasium', 'gesamtschule', 'oberstufe_beruf'],
		v: ['berufsschule'],
		u: ['uni'],
		w: ['weiterbildung']
	};
	var STAGE_LABEL = {
		p: ['Primary school', 'Grundschule', 'Primaria'], s1: ['Lower secondary (5–10)', 'Sekundarstufe I', 'Secondaria I'], s2: ['Upper secondary', 'Oberstufe', 'Secondaria II'],
		v: ['Vocational school', 'Berufsschule', 'Scuola professionale'], u: ['University', 'Hochschule', 'Università'], w: ['Adult education', 'Weiterbildung', 'Formazione adulti']
	};
	function stageOfLegacy(type, grades) {
		if (type === 'grundschule') { return 'p'; }
		if (type === 'berufsschule') { return 'v'; }
		if (type === 'uni') { return 'u'; }
		if (type === 'weiterbildung') { return 'w'; }
		return Number(grades[0]) >= 11 ? 's2' : 's1';
	}
	function make(id, subject, stage, grades, lang, title, description, cards) {
		var types = STAGE_TYPES[stage] || [];
		/* University and vocational decks fit every semester / year of training. */
		if (stage === 'u' || stage === 'v' || stage === 'w') { grades = []; }
		return { id: id, subject: subject, stage: stage, types: types, schoolType: types[0] || '', grades: grades || [], lang: lang, title: title, description: description, cards: cards.map(function (c) { return { front: c[0], back: c[1] }; }) };
	}
	var list = T.map(function (r) { return make(r[0], r[1], stageOfLegacy(r[2], r[3]), r[3], r[4], r[5], r[6], r[7]); });
	/* The bigger catalogue (js/rc-library.js, built from library/*.json). */
	(window.RC_LIBRARY || []).forEach(function (d) {
		if (d && d.id && Array.isArray(d.cards)) { list.push(make(d.id, d.subject, d.stage, d.grades, d.lang || 'de', d.title, d.description || '', d.cards)); }
	});
	function fits(x, type, grade, subject) {
		if (type && x.types.indexOf(type) < 0) { return false; }
		if (grade && x.grades.length && x.grades.indexOf(grade) < 0) { return false; }
		if (subject && x.subject !== subject) { return false; }
		return true;
	}
	function stageLabel(stage) {
		var l = RC.i18n && RC.i18n.lang ? RC.i18n.lang() : 'de';
		var r = STAGE_LABEL[stage] || ['', '', ''];
		return r[l === 'en' ? 0 : l === 'it' ? 2 : 1];
	}

	RC.templates = {
		list: list,
		fits: fits,
		stageLabel: stageLabel,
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
				schoolType: (extra.schoolType && tpl.types.indexOf(extra.schoolType) >= 0 ? extra.schoolType : tpl.schoolType), grade: (extra.grade && (tpl.grades.indexOf(extra.grade) >= 0 || !tpl.grades.length) ? extra.grade : (tpl.grades[0] || '')), subject: tpl.subject, dailyLimit: extra.dailyLimit || 50
			}).then(function (deck) {
				var id2 = deck.id;
				var chain = Promise.resolve();
				tpl.cards.forEach(function (c) { chain = chain.then(function () { return RC.api.post('/api/decks/' + id2 + '/cards', { front: c.front, back: c.back, tags: tpl.subject }); }); });
				return chain.then(function () { return deck; });
			});
		}
	};
})();
