/**
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Recall — the German school catalogue: Bundesländer, Schulformen, Klassenstufen
 * (Grundschule up to Universität), Fächer and curriculum topic suggestions.
 * Everything a teacher or student can pick on a deck, a class or their profile.
 */
(function () {
	'use strict';

	var RC = window.RC;
	if (!RC || RC.school) {
		return;
	}
	var esc = RC.esc || function (s) { return String(s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); };

	function li() {
		var l = RC.i18n && RC.i18n.lang ? RC.i18n.lang() : 'de';
		return l === 'en' ? 0 : l === 'it' ? 2 : 1;
	}
	function pick(arr) { return Array.isArray(arr) ? (arr[li()] || arr[1] || arr[0]) : String(arr || ''); }

	/* ------------------------------------------------------------ states */

	var STATES = [
		['bw', 'Baden-Württemberg'], ['by', 'Bayern'], ['be', 'Berlin'], ['bb', 'Brandenburg'], ['hb', 'Bremen'], ['hh', 'Hamburg'],
		['he', 'Hessen'], ['mv', 'Mecklenburg-Vorpommern'], ['ni', 'Niedersachsen'], ['nw', 'Nordrhein-Westfalen'], ['rp', 'Rheinland-Pfalz'],
		['sl', 'Saarland'], ['sn', 'Sachsen'], ['st', 'Sachsen-Anhalt'], ['sh', 'Schleswig-Holstein'], ['th', 'Thüringen']
	];

	/* ------------------------------------------------------ school types */
	// stage: p primary, s1 lower secondary, s2 upper secondary, v vocational, u university, w adult education

	function range(a, b) { var o = []; for (var i = a; i <= b; i++) { o.push(String(i)); } return o; }
	var TYPES = {
		grundschule: { emoji: '🎒', name: ['Primary school', 'Grundschule', 'Scuola primaria'], grades: range(1, 4), stage: 'p' },
		foerderschule: { emoji: '🤝', name: ['Special-needs school', 'Förderschule', 'Scuola di sostegno'], grades: range(1, 10), stage: 'p' },
		hauptschule: { emoji: '🛠️', name: ['Hauptschule', 'Hauptschule', 'Hauptschule'], grades: range(5, 10), stage: 's1' },
		realschule: { emoji: '📘', name: ['Realschule', 'Realschule', 'Realschule'], grades: range(5, 10), stage: 's1' },
		gymnasium: { emoji: '🎓', name: ['Gymnasium', 'Gymnasium', 'Ginnasio / Liceo'], grades: range(5, 13), stage: 's1' },
		gesamtschule: { emoji: '🏫', name: ['Comprehensive school', 'Gesamtschule / Sekundarschule', 'Scuola comprensiva'], grades: range(5, 13), stage: 's1' },
		berufsschule: { emoji: '🔧', name: ['Vocational school (Ausbildung)', 'Berufsschule (Ausbildung)', 'Scuola professionale'], grades: ['L1', 'L2', 'L3', 'L4'], stage: 'v' },
		oberstufe_beruf: { emoji: '📐', name: ['FOS / BOS / vocational Gymnasium', 'FOS / BOS / Berufliches Gymnasium', 'FOS / BOS / Liceo professionale'], grades: range(11, 13), stage: 's2' },
		uni: { emoji: '🏛️', name: ['University / Hochschule', 'Universität / Hochschule', 'Università'], grades: ['S1', 'S2', 'S3', 'S4', 'S5', 'S6', 'S7', 'S8', 'S9', 'S10', 'S11', 'S12', 'M'], stage: 'u' },
		weiterbildung: { emoji: '🌍', name: ['Adult education (VHS, courses)', 'Weiterbildung (VHS, Kurse)', 'Formazione per adulti'], grades: [], stage: 'w' }
	};
	var TYPE_ORDER = ['grundschule', 'foerderschule', 'hauptschule', 'realschule', 'gymnasium', 'gesamtschule', 'oberstufe_beruf', 'berufsschule', 'uni', 'weiterbildung'];

	function gradeLabel(v) {
		v = String(v || '');
		if (!v) { return ''; }
		var l = li();
		if (/^\d+$/.test(v)) { return [v + 'th grade', v + '. Klasse', v + 'ª classe'][l].replace('1th', '1st').replace('2th', '2nd').replace('3th', '3rd'); }
		if (/^L\d$/.test(v)) { return [v.slice(1) + '. year of training', v.slice(1) + '. Lehrjahr', v.slice(1) + '° anno di formazione'][l]; }
		if (/^S\d+$/.test(v)) { return [v.slice(1) + '. semester', v.slice(1) + '. Semester', v.slice(1) + '° semestre'][l]; }
		if (v === 'M') { return ['Master', 'Master', 'Master'][l]; }
		return v;
	}
	function gradeShort(v) {
		v = String(v || '');
		if (/^\d+$/.test(v)) { return 'Kl. ' + v; }
		if (/^L\d$/.test(v)) { return v.slice(1) + '. LJ'; }
		if (/^S\d+$/.test(v)) { return v.slice(1) + '. Sem.'; }
		return v;
	}
	function stageOf(type, grade) {
		var t = TYPES[type];
		if (!t) { return ''; }
		if (type === 'foerderschule') { return Number(grade) <= 4 ? 'p' : 's1'; }
		if (t.stage === 's1' && Number(grade) >= 11) { return 's2'; }
		return t.stage;
	}

	/* ---------------------------------------------------------- subjects */
	// levels: p primary, s1 lower sec., s2 upper sec., v vocational, u university, w adult
	var SUBJECTS = {
		deutsch: { e: '📖', c: '#e11d48', n: ['German', 'Deutsch', 'Tedesco'], l: 'p s1 s2 v w' },
		mathe: { e: '📐', c: '#2563eb', n: ['Mathematics', 'Mathematik', 'Matematica'], l: 'p s1 s2 v u w' },
		englisch: { e: '🇬🇧', c: '#7c3aed', n: ['English', 'Englisch', 'Inglese'], l: 'p s1 s2 v u w' },
		franzoesisch: { e: '🇫🇷', c: '#3b82f6', n: ['French', 'Französisch', 'Francese'], l: 's1 s2 u w' },
		spanisch: { e: '🇪🇸', c: '#f59e0b', n: ['Spanish', 'Spanisch', 'Spagnolo'], l: 's1 s2 u w' },
		latein: { e: '🏺', c: '#a16207', n: ['Latin', 'Latein', 'Latino'], l: 's1 s2 u' },
		italienisch: { e: '🇮🇹', c: '#16a34a', n: ['Italian', 'Italienisch', 'Italiano'], l: 's1 s2 u w' },
		sachunterricht: { e: '🌳', c: '#16a34a', n: ['General studies (Sachunterricht)', 'Sachunterricht', 'Sachunterricht'], l: 'p' },
		naturwissenschaften: { e: '🔬', c: '#0891b2', n: ['Natural sciences', 'Naturwissenschaften', 'Scienze naturali'], l: 's1' },
		biologie: { e: '🧬', c: '#16a34a', n: ['Biology', 'Biologie', 'Biologia'], l: 's1 s2 v u' },
		chemie: { e: '⚗️', c: '#0d9488', n: ['Chemistry', 'Chemie', 'Chimica'], l: 's1 s2 v u' },
		physik: { e: '⚛️', c: '#6366f1', n: ['Physics', 'Physik', 'Fisica'], l: 's1 s2 v u' },
		geschichte: { e: '🏰', c: '#b45309', n: ['History', 'Geschichte', 'Storia'], l: 's1 s2 u w' },
		erdkunde: { e: '🌍', c: '#0ea5e9', n: ['Geography', 'Erdkunde / Geografie', 'Geografia'], l: 's1 s2 u' },
		politik: { e: '🏛️', c: '#475569', n: ['Politics & society', 'Politik / Sozialkunde', 'Politica e società'], l: 's1 s2 v u w' },
		wirtschaft: { e: '💶', c: '#059669', n: ['Economics & business', 'Wirtschaft / BWL / VWL', 'Economia'], l: 's1 s2 v u w' },
		informatik: { e: '💻', c: '#4f46e5', n: ['Computer science', 'Informatik', 'Informatica'], l: 's1 s2 v u w' },
		kunst: { e: '🎨', c: '#db2777', n: ['Art', 'Kunst', 'Arte'], l: 'p s1 s2' },
		musik: { e: '🎵', c: '#9333ea', n: ['Music', 'Musik', 'Musica'], l: 'p s1 s2' },
		sport: { e: '⚽', c: '#ea580c', n: ['Physical education', 'Sport', 'Educazione fisica'], l: 'p s1 s2 v' },
		religion: { e: '🕊️', c: '#64748b', n: ['Religion / Ethics', 'Religion / Ethik', 'Religione / Etica'], l: 'p s1 s2' },
		technik: { e: '⚙️', c: '#52525b', n: ['Technology', 'Technik / AWT', 'Tecnologia'], l: 's1 v' },
		fachtheorie: { e: '🧰', c: '#d97706', n: ['Vocational theory (Fachtheorie)', 'Fachtheorie / Berufsfach', 'Teoria professionale'], l: 'v' },
		recht: { e: '⚖️', c: '#334155', n: ['Law', 'Recht / Jura', 'Diritto'], l: 'v u w' },
		medizin: { e: '🩺', c: '#dc2626', n: ['Medicine & health', 'Medizin / Gesundheit', 'Medicina e salute'], l: 'v u' },
		psychologie: { e: '🧠', c: '#c026d3', n: ['Psychology', 'Psychologie / Pädagogik', 'Psicologia'], l: 's2 u' },
		ingenieur: { e: '🏗️', c: '#78716c', n: ['Engineering', 'Ingenieurwissenschaften', 'Ingegneria'], l: 'u' },
		sprachen: { e: '🗣️', c: '#0284c7', n: ['Languages & cultures', 'Sprach- und Kulturwissenschaft', 'Lingue e culture'], l: 'u w' },
		daz: { e: '🔤', c: '#f43f5e', n: ['German as a second language', 'Deutsch als Zweitsprache (DaZ)', 'Tedesco come seconda lingua'], l: 'p s1 s2 v w' },
		sonstiges: { e: '⭐', c: '#0d9488', n: ['Other / cross-subject', 'Sonstiges / fächerübergreifend', 'Altro / interdisciplinare'], l: 'p s1 s2 v u w' }
	};
	var SUBJECT_ORDER = Object.keys(SUBJECTS);

	function subjectsFor(type, grade) {
		var st = stageOf(type, grade) || (TYPES[type] && TYPES[type].stage) || '';
		return SUBJECT_ORDER.filter(function (k) { return !st || (' ' + SUBJECTS[k].l + ' ').indexOf(' ' + st + ' ') >= 0; });
	}
	function subjectName(k) { return SUBJECTS[k] ? pick(SUBJECTS[k].n) : ''; }
	function subjectEmoji(k) { return SUBJECTS[k] ? SUBJECTS[k].e : '📚'; }
	function subjectColor(k) { return SUBJECTS[k] ? SUBJECTS[k].c : '#0d9488'; }
	function typeName(k) { return TYPES[k] ? pick(TYPES[k].name) : ''; }

	/* ------------------------------------------------------------ topics */
	// German curriculum-style topic suggestions per subject and stage (adapt freely).
	var TOPICS = {
		deutsch: {
			p: ['Buchstaben und Laute', 'Silben und Wörter', 'Nomen, Verben, Adjektive', 'Satzarten und Satzzeichen', 'Rechtschreibung: Dehnung und Schärfung', 'Wortfamilien und Wortfelder', 'Erzählen und Berichten', 'Lesen und Texte verstehen'],
			s1: ['Wortarten und Satzglieder', 'Zeitformen und Modus', 'Groß- und Kleinschreibung', 'Kommasetzung', 'Textarten: Bericht, Beschreibung, Erörterung', 'Gedichtanalyse und Stilmittel', 'Epik: Kurzgeschichte, Novelle, Roman', 'Sachtexte erschließen', 'Direkte und indirekte Rede'],
			s2: ['Literaturepochen von der Aufklärung bis zur Gegenwart', 'Drama-Analyse (Lessing, Goethe, Schiller, Büchner)', 'Textinterpretation und Erörterung', 'Sprachgeschichte und Sprachwandel', 'Rhetorik und Argumentation', 'Kommunikationsmodelle', 'Lyrik: Romantik, Expressionismus, Moderne']
		},
		mathe: {
			p: ['Zahlenraum bis 20 / 100 / 1000', 'Addition und Subtraktion', 'Einmaleins und Division', 'Schriftliche Rechenverfahren', 'Geometrische Formen und Körper', 'Größen: Längen, Gewicht, Zeit, Geld', 'Sachaufgaben', 'Symmetrie und Muster'],
			s1: ['Bruchrechnung und Dezimalzahlen', 'Prozent- und Zinsrechnung', 'Terme und Gleichungen', 'Lineare Funktionen', 'Geometrie: Winkel, Dreiecke, Kreis', 'Satz des Pythagoras', 'Quadratische Funktionen', 'Wahrscheinlichkeit und Statistik', 'Potenzen und Wurzeln', 'Körperberechnung: Volumen und Oberfläche', 'Trigonometrie'],
			s2: ['Differentialrechnung', 'Integralrechnung', 'Ganzrationale Funktionen', 'Exponential- und Logarithmusfunktionen', 'Vektoren und analytische Geometrie', 'Stochastik und Normalverteilung', 'Folgen und Grenzwerte', 'Lineare Algebra / Matrizen'],
			v: ['Dreisatz und Prozentrechnung', 'Zinsrechnung', 'Gleichungen und Formeln umstellen', 'Flächen- und Volumenberechnung', 'Statistik für den Beruf', 'Einheiten umrechnen'],
			u: ['Analysis I', 'Lineare Algebra', 'Statistik und Wahrscheinlichkeit', 'Diskrete Mathematik', 'Numerik', 'Mathematik für Ingenieure']
		},
		englisch: {
			p: ['Greetings and Introductions', 'Numbers, Colours, Animals', 'My family and my house', 'School things', 'Food and drinks', 'Days, months, weather'],
			s1: ['Simple present and present progressive', 'Past tenses', 'Present perfect', 'Future forms', 'If-clauses (Conditionals)', 'Passive voice', 'Reported speech', 'Modal verbs', 'Vocabulary: Travel, School, Environment', 'Phrasal verbs', 'Writing: Email, Report, Story'],
			s2: ['Text analysis and comment', 'Shakespeare and British literature', 'American Dream', 'Globalisation and Media', 'Post-colonialism', 'Mediation and translation', 'Gerund and infinitive', 'Advanced grammar'],
			v: ['Business English', 'Telephoning and emails', 'Technical vocabulary', 'Job application', 'Meetings and presentations'],
			u: ['Academic writing', 'Technical English', 'Presentation skills', 'Business communication']
		},
		franzoesisch: { s1: ['Se présenter, la famille', 'La maison et la ville', 'Passé composé', 'Imparfait', 'Futur simple', 'Pronoms COD / COI', 'Le subjonctif', 'Vocabulaire: voyager, manger, école'], s2: ['Analyse de texte', 'La Francophonie', 'Débat et argumentation', 'Médias et société'] },
		spanisch: { s1: ['Presentarse y saludar', 'La familia y la casa', 'Presente de indicativo', 'Pretérito indefinido', 'Imperfecto', 'Ser y estar', 'Verbos irregulares', 'Vocabulario: ciudad, viajes, comida'], s2: ['Análisis de textos', 'Latinoamérica y España', 'Subjuntivo', 'Medios y sociedad'] },
		latein: { s1: ['Deklinationen (a-, o-, konsonantische Deklination)', 'Konjugationen im Präsens und Perfekt', 'AcI und Partizipien', 'Wortschatz Lehrbuch', 'Römische Geschichte und Alltag', 'Ablativus absolutus', 'Gerundium und Gerundivum'], s2: ['Cicero: Reden', 'Caesar: De bello Gallico', 'Ovid: Metamorphosen', 'Stilmittel und Metrik'] },
		italienisch: { s1: ['Presentarsi', 'Presente e passato prossimo', 'Articoli e preposizioni', 'Vocabolario quotidiano'], s2: ['Analisi del testo', 'Cultura italiana'] },
		sachunterricht: { p: ['Mein Körper und Gesundheit', 'Tiere und Pflanzen im Jahreslauf', 'Wetter und Jahreszeiten', 'Verkehrserziehung und Radfahrprüfung', 'Wasser, Luft und Feuer', 'Heimat und Orientierung (Karte)', 'Zeit und Geschichte der Familie', 'Strom und Magnetismus'] },
		naturwissenschaften: { s1: ['Stoffe und ihre Eigenschaften', 'Energie und Umwelt', 'Die Zelle', 'Sinne und Nervensystem', 'Kräfte und Bewegung', 'Elektrizität im Alltag'] },
		biologie: {
			s1: ['Die Zelle', 'Ökosystem Wald / See', 'Bau und Funktion des Menschen: Skelett, Muskeln', 'Herz-Kreislauf-System', 'Verdauung und Ernährung', 'Sexualkunde und Entwicklung', 'Genetik: Mendel', 'Evolution', 'Fotosynthese', 'Sinnesorgane'],
			s2: ['Zytologie und Biomembranen', 'Enzyme und Stoffwechsel', 'Zellatmung und Fotosynthese', 'Genetik: DNA, Proteinbiosynthese', 'Neurobiologie', 'Evolution und Ökologie', 'Immunbiologie', 'Gentechnik'],
			v: ['Anatomie und Physiologie', 'Hygiene und Infektionslehre', 'Ernährungslehre', 'Pflanzenkunde'],
			u: ['Zellbiologie', 'Genetik und Molekularbiologie', 'Physiologie', 'Mikrobiologie', 'Ökologie']
		},
		chemie: {
			s1: ['Stoffe und Stoffgemische', 'Atombau und Periodensystem', 'Chemische Bindungen', 'Säuren, Laugen, pH-Wert', 'Redoxreaktionen', 'Organische Chemie: Alkane und Alkohole', 'Chemische Reaktion und Energie', 'Salze und Ionen'],
			s2: ['Chemisches Gleichgewicht', 'Säure-Base-Gleichgewichte', 'Redox und Elektrochemie', 'Organische Chemie: Funktionelle Gruppen', 'Reaktionskinetik', 'Kunststoffe und Naturstoffe', 'Analytische Verfahren'],
			v: ['Gefahrstoffe und Sicherheit', 'Grundlagen der Werkstoffkunde', 'Säuren, Basen, Salze', 'Lacke, Reinigungsmittel'],
			u: ['Allgemeine Chemie', 'Organische Chemie', 'Anorganische Chemie', 'Physikalische Chemie']
		},
		physik: {
			s1: ['Kraft, Masse, Gewicht', 'Geschwindigkeit und Beschleunigung', 'Optik: Licht und Spiegel', 'Elektrischer Stromkreis', 'Energie und Leistung', 'Druck und Auftrieb', 'Wärmelehre', 'Magnetismus', 'Akustik'],
			s2: ['Mechanik und Newton', 'Elektrische und magnetische Felder', 'Schwingungen und Wellen', 'Quantenphysik', 'Atom- und Kernphysik', 'Relativitätstheorie', 'Thermodynamik'],
			v: ['Mechanik im Beruf', 'Elektrotechnik Grundlagen', 'Wärme und Strömung', 'Einheiten und Messen'],
			u: ['Experimentalphysik I', 'Elektrodynamik', 'Quantenmechanik', 'Thermodynamik', 'Technische Mechanik']
		},
		geschichte: {
			s1: ['Ur- und Frühgeschichte', 'Antike: Griechenland und Rom', 'Mittelalter: Feudalismus, Kirche, Städte', 'Entdeckungen und Reformation', 'Absolutismus und Aufklärung', 'Französische Revolution', 'Industrialisierung und soziale Frage', 'Kaiserreich und Erster Weltkrieg', 'Weimarer Republik', 'Nationalsozialismus und Holocaust', 'Deutschland nach 1945, DDR und Wiedervereinigung'],
			s2: ['Imperialismus und Erster Weltkrieg', 'Weimarer Republik und NS-Diktatur', 'Kalter Krieg', 'Deutsche Teilung und Einheit', 'Europäische Integration', 'Nahostkonflikt', 'Geschichtskultur und Erinnerung'],
			u: ['Neuere Geschichte', 'Quellenkritik und Methoden', 'Historiographie'],
			w: ['Deutsche Geschichte im Überblick', 'Einbürgerungstest: Geschichte und Gesellschaft']
		},
		erdkunde: {
			s1: ['Orientierung: Karte, Atlas, Gradnetz', 'Klima- und Vegetationszonen', 'Europa: Länder und Hauptstädte', 'Deutschland: Landschaften und Bundesländer', 'Plattentektonik, Vulkane, Erdbeben', 'Bevölkerung und Migration', 'Landwirtschaft und Ernährung', 'Globalisierung und Eine Welt', 'Klimawandel und Nachhaltigkeit'],
			s2: ['Geoökosysteme und Klimawandel', 'Stadtgeographie', 'Weltwirtschaft', 'Ressourcen und Energie', 'Entwicklungsländer'],
			u: ['Physische Geographie', 'Humangeographie', 'Geoinformatik (GIS)']
		},
		politik: {
			s1: ['Demokratie und Grundgesetz', 'Wahlen und Parteien', 'Bundestag, Bundesrat, Bundesregierung', 'Jugend und Recht', 'Medien und Meinungsbildung', 'Europäische Union', 'Wirtschaft und Verbraucher'],
			s2: ['Politische Systeme im Vergleich', 'Europäische Integration', 'Internationale Beziehungen', 'Sozialstaat und soziale Marktwirtschaft', 'Globalisierung', 'Verfassungsorgane'],
			v: ['Arbeitsrecht und Mitbestimmung', 'Sozialversicherung', 'Staat und Gesellschaft', 'Betriebsverfassung'],
			u: ['Politische Theorie', 'Vergleichende Regierungslehre', 'Internationale Politik', 'Europapolitik'],
			w: ['Einbürgerungstest: Politisches System', 'Leben in Deutschland: Test']
		},
		wirtschaft: {
			s1: ['Bedürfnisse und Güter', 'Markt und Preisbildung', 'Haushalt, Budget und Konsum', 'Beruf und Berufswahl', 'Unternehmen und Rechtsformen', 'Geld, Inflation, Banken'],
			s2: ['Volkswirtschaftslehre: Markt und Wettbewerb', 'Konjunktur und Wachstum', 'Geld- und Fiskalpolitik', 'Internationaler Handel', 'Rechnungswesen Grundlagen'],
			v: ['Betriebliche Leistungsprozesse', 'Buchführung und Bilanz', 'Kosten- und Leistungsrechnung', 'Marketing', 'Kaufvertrag und Zahlungsverkehr', 'Personalwirtschaft'],
			u: ['BWL: Grundlagen', 'Rechnungswesen und Controlling', 'Marketing', 'Finanzierung und Investition', 'VWL: Mikroökonomie', 'VWL: Makroökonomie'],
			w: ['Existenzgründung', 'Buchführung für Selbstständige']
		},
		informatik: {
			s1: ['Algorithmen und Programmieren (Scratch/Python)', 'Daten und Codierung (Binär)', 'Hardware und Betriebssysteme', 'Internet und Sicherheit', 'Tabellenkalkulation', 'Datenbanken Grundlagen', 'Medien und Datenschutz'],
			s2: ['Objektorientierte Programmierung', 'Datenstrukturen: Listen, Bäume, Graphen', 'Relationale Datenbanken und SQL', 'Automaten und formale Sprachen', 'Netzwerke und Protokolle', 'Kryptologie', 'Künstliche Intelligenz'],
			v: ['IT-Grundlagen', 'Netzwerktechnik', 'Datenschutz und IT-Sicherheit', 'Programmierung und Skripte'],
			u: ['Algorithmen und Datenstrukturen', 'Datenbanksysteme', 'Rechnerarchitektur', 'Software Engineering', 'Maschinelles Lernen', 'Betriebssysteme'],
			w: ['Digitale Grundkompetenzen', 'Office-Anwendungen']
		},
		kunst: { p: ['Farben mischen', 'Zeichnen und Drucken', 'Plastisches Gestalten', 'Künstler kennenlernen'], s1: ['Perspektive und Raum', 'Farbenlehre und Farbkontraste', 'Kunstgeschichte im Überblick', 'Porträt und Figur', 'Grafik und Typografie', 'Architektur und Design'], s2: ['Kunstepochen: Barock bis Moderne', 'Bildanalyse und Interpretation', 'Zeitgenössische Kunst', 'Fotografie und Medienkunst'] },
		musik: { p: ['Lieder und Singen', 'Rhythmus und Takt', 'Instrumente kennenlernen', 'Notenwerte und Notenlesen'], s1: ['Notenlehre und Tonleitern', 'Instrumentenkunde / Orchester', 'Musikgeschichte: Barock, Klassik, Romantik', 'Pop- und Rockmusik', 'Dur und Moll, Akkorde'], s2: ['Harmonielehre', 'Formenlehre (Sonate, Fuge, Variation)', 'Musik des 20. Jahrhunderts', 'Filmmusik'] },
		sport: { p: ['Laufen, Springen, Werfen', 'Spiele und Mannschaftsspiele', 'Schwimmen', 'Turnen und Bewegungskünste'], s1: ['Leichtathletik: Regeln und Disziplinen', 'Ballspiele: Fußball, Basketball, Volleyball', 'Fitness und Ausdauer', 'Ernährung und Gesundheit', 'Geräteturnen'], s2: ['Trainingslehre', 'Bewegungslehre', 'Sport und Gesellschaft', 'Sportmedizin'], v: ['Gesundheit und Fitness im Beruf', 'Ergonomie'] },
		religion: { p: ['Feste im Jahreskreis', 'Gott und Schöpfung', 'Biblische Geschichten', 'Wie Menschen glauben'], s1: ['Weltreligionen im Vergleich', 'Bibel: Altes und Neues Testament', 'Kirchengeschichte', 'Ethik: Werte und Normen', 'Frieden und Gerechtigkeit'], s2: ['Ethische Theorien (Kant, Utilitarismus)', 'Gottesfrage und Religionskritik', 'Bioethik', 'Wirtschaftsethik'] },
		technik: { s1: ['Werkstoffe und Werkzeuge', 'Technisches Zeichnen', 'Elektrotechnik: Schaltungen', 'Mechanische Konstruktionen', 'Arbeits- und Unfallschutz'], v: ['Technische Mathematik', 'Werkstoffkunde', 'Fertigungsverfahren', 'Steuerungstechnik'] },
		fachtheorie: { v: ['Arbeitsschutz und Unfallverhütung', 'Werkstoffkunde und Fertigung', 'Berufsbezogene Rechenaufgaben', 'Normen und Zeichnungen', 'Prüfungsvorbereitung Zwischenprüfung', 'Prüfungsvorbereitung Abschlussprüfung (AP1/AP2)', 'Qualitätsmanagement', 'Kundenberatung und Service'] },
		recht: { v: ['Vertragsrecht (BGB)', 'Arbeitsrecht und Kündigungsschutz', 'Datenschutz (DSGVO)', 'Verbraucherrecht'], u: ['BGB Allgemeiner Teil', 'Schuldrecht AT/BT', 'Sachenrecht', 'Strafrecht AT', 'Staatsrecht / Grundrechte', 'Verwaltungsrecht'], w: ['Mietrecht', 'Arbeitsrecht für Beschäftigte'] },
		medizin: { v: ['Pflegegrundlagen', 'Anatomie und Physiologie', 'Hygiene', 'Medikamentenlehre', 'Erste Hilfe und Notfall', 'Krankheitslehre'], u: ['Anatomie: Bewegungsapparat', 'Physiologie', 'Biochemie', 'Pharmakologie', 'Pathologie', 'Innere Medizin Grundlagen', 'Medizinische Terminologie'] },
		psychologie: { s2: ['Wahrnehmung und Gedächtnis', 'Lernen und Konditionierung', 'Entwicklungspsychologie', 'Sozialpsychologie'], u: ['Allgemeine Psychologie', 'Entwicklungspsychologie', 'Differentielle Psychologie', 'Sozialpsychologie', 'Statistik und Methodenlehre', 'Klinische Psychologie'] },
		ingenieur: { u: ['Technische Mechanik (Statik)', 'Werkstoffkunde', 'Thermodynamik', 'Elektrotechnik', 'Regelungstechnik', 'Konstruktion und CAD', 'Fertigungstechnik'] },
		sprachen: { u: ['Linguistik: Phonetik, Morphologie, Syntax', 'Literaturwissenschaft', 'Übersetzen und Dolmetschen', 'Interkulturelle Kommunikation', 'Sprachgeschichte'], w: ['Sprachkurs A1', 'Sprachkurs A2', 'Sprachkurs B1', 'Sprachkurs B2'] },
		daz: { p: ['Alltagswortschatz: Schule und Familie', 'Artikel der, die, das', 'Verben im Präsens', 'Fragen stellen'], s1: ['Wortschatz: Alltag und Schule', 'Artikel und Plural', 'Perfekt und Präteritum', 'Satzbau: Verbzweitstellung', 'Präpositionen mit Akkusativ/Dativ'], s2: ['Bildungssprache', 'Textsorten', 'Fachwortschatz'], v: ['Berufsbezogener Wortschatz', 'Bewerbung und Lebenslauf', 'Telefonieren und E-Mail'], w: ['Integrationskurs A1', 'Integrationskurs A2', 'Integrationskurs B1: Deutsch-Test für Zuwanderer', 'Leben in Deutschland (Einbürgerungstest)'] },
		sonstiges: { p: ['Lernen lernen', 'Konzentration und Pausen'], s1: ['Lernstrategien', 'Prüfungsangst und Motivation', 'Medienkompetenz'], s2: ['Abitur: Prüfungsvorbereitung', 'Facharbeit und Zitieren'], v: ['Prüfungsvorbereitung', 'Berufsorientierung'], u: ['Wissenschaftliches Arbeiten', 'Prüfungsvorbereitung Klausur', 'Fachbegriffe Glossar'], w: ['Allgemeinbildung', 'Führerschein Theorie'] }
	};

	function topicsFor(type, grade, subject) {
		var st = stageOf(type, grade);
		var byStage = TOPICS[subject] || {};
		var arr = byStage[st];
		if (!arr && st === 'w') { arr = byStage.w || byStage.v || byStage.s2; }
		if (!arr && st === 'p') { arr = byStage.p || byStage.s1; }
		if (!arr && st === 's2') { arr = byStage.s2 || byStage.s1; }
		return (arr || []).slice();
	}

	/* --------------------------------------------------------- languages */

	var LANGS = [
		['de', 'Deutsch', 'de-DE'], ['en', 'English', 'en-GB'], ['it', 'Italiano', 'it-IT'], ['fr', 'Français', 'fr-FR'], ['es', 'Español', 'es-ES'],
		['la', 'Latein', 'it-IT'], ['tr', 'Türkçe', 'tr-TR'], ['ru', 'Русский', 'ru-RU'], ['pl', 'Polski', 'pl-PL'], ['pt', 'Português', 'pt-PT'],
		['ar', 'العربية', 'ar-SA'], ['uk', 'Українська', 'uk-UA'], ['nl', 'Nederlands', 'nl-NL'], ['el', 'Ελληνικά', 'el-GR']
	];
	function langName(code) { var f = LANGS.filter(function (l) { return l[0] === code; })[0]; return f ? f[1] : code; }
	function speechLang(code) { var f = LANGS.filter(function (l) { return l[0] === code; })[0]; return f ? f[2] : code; }

	/* --------------------------------------------------------- UI pieces */

	var S = {
		any: ['—', '—', '—'],
		type: ['School type', 'Schulform', 'Tipo di scuola'],
		grade: ['Grade / semester', 'Klassenstufe / Semester', 'Classe / semestre'],
		subject: ['Subject', 'Fach', 'Materia'],
		topicHint: ['Suggestions from the curriculum', 'Vorschläge aus dem Lehrplan', 'Suggerimenti dal curriculum'],
		state: ['Federal state', 'Bundesland', 'Land federale']
	};
	function st(k) { return pick(S[k]); }

	function opt(v, label, cur) { return '<option value="' + esc(v) + '"' + (String(cur) === String(v) ? ' selected' : '') + '>' + esc(label) + '</option>'; }

	function typeOptions(cur) {
		return opt('', st('any'), cur) + TYPE_ORDER.map(function (k) { return opt(k, TYPES[k].emoji + ' ' + typeName(k), cur); }).join('');
	}
	function gradeOptions(type, cur) {
		var g = (TYPES[type] && TYPES[type].grades) || [];
		return opt('', st('any'), cur) + g.map(function (v) { return opt(v, gradeLabel(v), cur); }).join('');
	}
	function subjectOptions(type, grade, cur) {
		var list = type ? subjectsFor(type, grade) : SUBJECT_ORDER;
		if (cur && list.indexOf(cur) < 0 && SUBJECTS[cur]) { list = list.concat([cur]); }
		return opt('', st('any'), cur) + list.map(function (k) { return opt(k, SUBJECTS[k].e + ' ' + subjectName(k), cur); }).join('');
	}
	function stateOptions(cur) { return opt('', st('any'), cur) + STATES.map(function (s) { return opt(s[0], s[1], cur); }).join(''); }

	/**
	 * Cascading Schulform → Klasse → Fach selects.
	 * names: {type, grade, subject}; returns {html, bind(root, onChange)}.
	 */
	function cascade(values, idPrefix, opts) {
		opts = opts || {};
		values = values || {};
		var p = idPrefix || 'rc-sc';
		var html = '<div class="rc-form__grid rc-school-grid">' +
			'<div class="rc-field"><label class="rc-field__label" for="' + p + '-type">' + esc(st('type')) + '</label><select class="rc-select" id="' + p + '-type" name="schoolType">' + typeOptions(values.schoolType || '') + '</select></div>' +
			'<div class="rc-field"><label class="rc-field__label" for="' + p + '-grade">' + esc(st('grade')) + '</label><select class="rc-select" id="' + p + '-grade" name="grade">' + gradeOptions(values.schoolType || '', values.grade || '') + '</select></div>' +
			(opts.noSubject ? '' : '<div class="rc-field"><label class="rc-field__label" for="' + p + '-subject">' + esc(st('subject')) + '</label><select class="rc-select" id="' + p + '-subject" name="subject">' + subjectOptions(values.schoolType || '', values.grade || '', values.subject || '') + '</select></div>') +
			'</div>';
		function bind(root, onChange) {
			var t = root.querySelector('#' + p + '-type'), g = root.querySelector('#' + p + '-grade'), s = root.querySelector('#' + p + '-subject');
			if (!t || !g) { return; }
			t.addEventListener('change', function () {
				g.innerHTML = gradeOptions(t.value, '');
				if (s) { s.innerHTML = subjectOptions(t.value, '', s.value); }
				if (onChange) { onChange(); }
			});
			g.addEventListener('change', function () {
				if (s) { s.innerHTML = subjectOptions(t.value, g.value, s.value); }
				if (onChange) { onChange(); }
			});
			if (s) { s.addEventListener('change', function () { if (onChange) { onChange(); } }); }
		}
		return { html: html, bind: bind };
	}

	/** Extra topic suggestions for a text input (datalist), refreshed by the cascade. */
	function bindTopicList(root, input) {
		if (!input) { return; }
		var id = 'rc-topic-list-' + Math.random().toString(36).slice(2, 7);
		var dl = document.createElement('datalist');
		dl.id = id;
		input.setAttribute('list', id);
		input.parentNode.appendChild(dl);
		function refresh() {
			var t = root.querySelector('[name="schoolType"]'), g = root.querySelector('[name="grade"]'), s = root.querySelector('[name="subject"]');
			dl.innerHTML = topicsFor(t && t.value, g && g.value, s && s.value).map(function (x) { return '<option value="' + esc(x) + '"></option>'; }).join('');
		}
		['schoolType', 'grade', 'subject'].forEach(function (n) { var el = root.querySelector('[name="' + n + '"]'); if (el) { el.addEventListener('change', refresh); } });
		refresh();
	}

	function deckMeta(deck) {
		var bits = [];
		if (deck.subject && SUBJECTS[deck.subject]) { bits.push(SUBJECTS[deck.subject].e + ' ' + subjectName(deck.subject)); }
		if (deck.schoolType && TYPES[deck.schoolType]) { bits.push(typeName(deck.schoolType)); }
		if (deck.grade) { bits.push(gradeShort(deck.grade)); }
		return bits;
	}

	RC.school = {
		STATES: STATES, TYPES: TYPES, TYPE_ORDER: TYPE_ORDER, SUBJECTS: SUBJECTS, SUBJECT_ORDER: SUBJECT_ORDER, LANGS: LANGS,
		stageOf: stageOf, gradeLabel: gradeLabel, gradeShort: gradeShort, subjectsFor: subjectsFor, subjectName: subjectName,
		subjectEmoji: subjectEmoji, subjectColor: subjectColor, typeName: typeName, topicsFor: topicsFor, langName: langName, speechLang: speechLang,
		cascade: cascade, bindTopicList: bindTopicList, stateOptions: stateOptions, typeOptions: typeOptions, gradeOptions: gradeOptions, subjectOptions: subjectOptions,
		deckMeta: deckMeta, st: st, pick: pick, li: li
	};
})();
