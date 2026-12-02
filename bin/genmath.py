"""Generates computed (therefore exact) math decks for every stage and grade."""
import json
import math
import random
from fractions import Fraction

R = random.Random(20261202)
OUT = '/private/tmp/claude-501/-Users-daniele/16e98596-0773-4822-bcbd-a4a75b8d500d/scratchpad/library/math.json'


def de(x, nd=2):
    """German number format."""
    if isinstance(x, int) or (isinstance(x, float) and x.is_integer()):
        return f'{int(x):,}'.replace(',', '.')
    s = f'{x:,.{nd}f}'.rstrip('0').rstrip(',') if nd else f'{x:,.0f}'
    s = f'{x:,.{nd}f}'
    s = s.replace(',', 'X').replace('.', ',').replace('X', '.')
    if ',' in s:
        s = s.rstrip('0').rstrip(',')
    return s


def eur(x):
    s = f'{x:,.2f}'.replace(',', 'X').replace('.', ',').replace('X', '.')
    return s + ' €'


def uniq(cards, n=16):
    seen, out = set(), []
    for f, b in cards:
        if f in seen:
            continue
        seen.add(f)
        out.append((f, b))
        if len(out) >= n:
            break
    return out


def deck(i, stage, grades, title, desc, cards, n=16):
    c = uniq(cards, n)
    assert len(c) >= 10, (i, len(c))
    return {'id': 'm_' + i, 'subject': 'mathe', 'stage': stage, 'grades': grades, 'lang': 'de', 'title': title, 'description': desc, 'cards': [list(x) for x in c]}


D = []
# ---------------- Grundschule
c = []
while len(c) < 40:
    a, b = R.randint(1, 10), R.randint(1, 10)
    if a + b <= 20:
        c.append((f'{a} + {b}', str(a + b)))
D.append(deck('add20', 'p', ['1'], 'Plus bis 20', 'Addieren im Zahlenraum bis 20.', c))
c = []
while len(c) < 40:
    a = R.randint(5, 20); b = R.randint(1, a)
    c.append((f'{a} − {b}', str(a - b)))
D.append(deck('sub20', 'p', ['1'], 'Minus bis 20', 'Subtrahieren im Zahlenraum bis 20.', c))
c = [(f'Das Doppelte von {n}', str(2 * n)) for n in R.sample(range(2, 51), 10)] + [(f'Die Hälfte von {2 * n}', str(n)) for n in R.sample(range(2, 51), 10)]
R.shuffle(c)
D.append(deck('doppelt', 'p', ['2'], 'Verdoppeln und Halbieren', 'Rechnen bis 100.', c))
c = []
while len(c) < 40:
    a = R.randint(1, 9) * 100 + R.choice([0, 10, 20, 50]); b = R.randint(1, 4) * 100 + R.choice([0, 30, 40])
    if a + b <= 1000:
        c.append((f'{a} + {b}', str(a + b)))
    if a - b > 0:
        c.append((f'{a} − {b}', str(a - b)))
D.append(deck('zr1000', 'p', ['3'], 'Rechnen bis 1000', 'Plus und Minus mit Hundertern und Zehnern.', c))
c = []
for _ in range(60):
    a, b = R.randint(2, 10), R.randint(2, 10)
    c.append((f'{a * b} : {a}', str(b)))
D.append(deck('geteilt', 'p', ['3'], 'Geteilt-Aufgaben', 'Die Umkehrung des Einmaleins.', c))
c = []
for _ in range(60):
    a, b = R.randint(12, 99), R.randint(11, 29)
    c.append((f'{a} · {b}', de(a * b)))
D.append(deck('schriftmal', 'p', ['4'], 'Schriftliche Multiplikation', 'Zweistellig mal zweistellig.', c))
c = []
for _ in range(60):
    d = R.randint(3, 9); q = R.randint(3, 12); r = R.randint(1, d - 1)
    c.append((f'{d * q + r} : {d}', f'{q} Rest {r}'))
D.append(deck('rest', 'p', ['4'], 'Teilen mit Rest', 'Division mit Rest.', c))
c = [('1 m = … cm', '100 cm'), ('1 km = … m', '1.000 m'), ('1 cm = … mm', '10 mm'), ('1 kg = … g', '1.000 g'), ('1 t = … kg', '1.000 kg'), ('1 h = … min', '60 min'), ('1 min = … s', '60 s'), ('1 Tag = … h', '24 h'), ('1 € = … ct', '100 ct'), ('1 l = … ml', '1.000 ml')]
for m in R.sample(range(2, 10), 3):
    c.append((f'{m} m = … cm', f'{m * 100} cm'))
for k in R.sample(range(2, 10), 3):
    c.append((f'{k} kg = … g', de(k * 1000) + ' g'))
D.append(deck('groessen', 'p', ['3', '4'], 'Größen umrechnen', 'Längen, Gewichte, Zeit und Geld.', c))

# ---------------- Sek I
primes = [n for n in range(2, 100) if all(n % k for k in range(2, int(n ** .5) + 1))]
c = [(f'Ist {n} eine Primzahl?', 'Ja' if n in primes else f'Nein ({min(k for k in range(2, n) if n % k == 0)} · {n // min(k for k in range(2, n) if n % k == 0)})') for n in R.sample(range(11, 100), 16)]
D.append(deck('primzahl', 's1', ['5'], 'Primzahlen', 'Primzahl oder nicht?', c))
c = [(f'{n}²', str(n * n)) for n in range(11, 21)] + [(f'{n}² ', str(n * n)) for n in []]
c += [('Teilbar durch 3, wenn …', 'die Quersumme durch 3 teilbar ist'), ('Teilbar durch 9, wenn …', 'die Quersumme durch 9 teilbar ist'), ('Teilbar durch 4, wenn …', 'die letzten zwei Ziffern eine durch 4 teilbare Zahl bilden'), ('Teilbar durch 5, wenn …', 'die letzte Ziffer 0 oder 5 ist'), ('Teilbar durch 2, wenn …', 'die letzte Ziffer gerade ist')]
D.append(deck('quadrat', 's1', ['5'], 'Quadratzahlen und Teilbarkeit', 'Quadratzahlen bis 20² und Teilbarkeitsregeln.', c))
c = []
for _ in range(40):
    a = R.randint(1, 99) / 10; b = R.randint(1, 99) / 100
    c.append((f'{de(a, 1)} + {de(b)}', de(round(a + b, 2))))
    x = R.randint(2, 9); y = R.randint(1, 9) / 10
    c.append((f'{x} · {de(y, 1)}', de(round(x * y, 1), 1)))
D.append(deck('dezimal', 's1', ['6'], 'Dezimalzahlen', 'Addieren und multiplizieren mit Kommazahlen.', c))
fr = [Fraction(1, 2), Fraction(1, 4), Fraction(3, 4), Fraction(1, 5), Fraction(2, 5), Fraction(3, 5), Fraction(4, 5), Fraction(1, 8), Fraction(3, 8), Fraction(1, 10), Fraction(3, 10), Fraction(7, 10), Fraction(1, 20), Fraction(1, 25), Fraction(5, 8), Fraction(7, 8)]
c = [(f'{f.numerator}/{f.denominator} als Dezimalzahl', de(float(f), 3)) for f in fr]
D.append(deck('bruchdez', 's1', ['6'], 'Brüche als Dezimalzahlen', 'Umrechnen zwischen Bruch und Dezimalzahl.', c))
c = []
for _ in range(40):
    p = R.choice([5, 10, 12, 15, 20, 25, 30, 40, 50, 75]); g = R.choice([40, 60, 80, 120, 200, 240, 300, 360, 400, 500, 640, 800])
    c.append((f'{p} % von {g}', de(p * g / 100)))
D.append(deck('prozent', 's1', ['7'], 'Prozentrechnung', 'Prozentwert berechnen.', c))
c = []
for _ in range(60):
    a, b = R.randint(-12, 12), R.randint(-12, 12)
    if a == 0 or b == 0:
        continue
    op = R.choice(['+', '−', '·'])
    val = a + b if op == '+' else a - b if op == '−' else a * b
    bs = f'({b})' if b < 0 else str(b)
    c.append((f'{a} {op} {bs}'.replace('-', '−'), str(val).replace('-', '−')))
D.append(deck('negativ', 's1', ['7'], 'Rechnen mit negativen Zahlen', 'Ganze Zahlen addieren, subtrahieren, multiplizieren.', c))
c = []
for _ in range(60):
    a = R.randint(2, 9); x = R.randint(-9, 12); b = R.randint(-15, 20)
    if b == 0:
        continue
    sign = '+' if b > 0 else '−'
    c.append((f'{a}x {sign} {abs(b)} = {a * x + b}'.replace('-', '−'), f'x = {x}'.replace('-', '−')))
D.append(deck('gleichung', 's1', ['7', '8'], 'Lineare Gleichungen', 'Nach x auflösen.', c))
c = []
for n in R.sample(range(2, 13), 11):
    c.append((f'(x + {n})²', f'x² + {2 * n}x + {n * n}'))
    c.append((f'(x − {n})²', f'x² − {2 * n}x + {n * n}'))
    c.append((f'(x + {n})(x − {n})', f'x² − {n * n}'))
R.shuffle(c)
c = [('1. binomische Formel', '(a + b)² = a² + 2ab + b²'), ('2. binomische Formel', '(a − b)² = a² − 2ab + b²'), ('3. binomische Formel', '(a + b)(a − b) = a² − b²')] + c
D.append(deck('binom', 's1', ['8'], 'Binomische Formeln', 'Ausmultiplizieren mit den binomischen Formeln.', c))
c = []
for _ in range(40):
    k = R.choice([500, 800, 1000, 1200, 1500, 2000, 2500, 3000, 4000, 5000]); p = R.choice([1, 1.5, 2, 2.5, 3, 4, 5])
    c.append((f'Jahreszinsen: {de(k)} € zu {de(p, 1)} %', eur(k * p / 100)))
D.append(deck('zinsen', 's1', ['8'], 'Zinsrechnung', 'Zinsen für ein Jahr berechnen.', c))
c = [(f'√{n * n}', str(n)) for n in R.sample(range(2, 26), 12)] + [(f'2^{n}', de(2 ** n)) for n in (3, 5, 8, 10)] + [(f'10^{n}', de(10 ** n)) for n in (3, 6)] + [('10^−2', '0,01'), ('a^m · a^n', 'a^(m+n)'), ('(a^m)^n', 'a^(m·n)'), ('a^0 (a ≠ 0)', '1')]
D.append(deck('potenz', 's1', ['9'], 'Wurzeln und Potenzen', 'Quadratwurzeln, Zweier- und Zehnerpotenzen, Potenzgesetze.', c, 20))
triples = [(3, 4, 5), (5, 12, 13), (8, 15, 17), (7, 24, 25), (6, 8, 10), (9, 12, 15), (20, 21, 29), (12, 16, 20), (9, 40, 41), (15, 20, 25), (10, 24, 26), (12, 35, 37)]
c = [(f'Katheten {a} und {b}: Hypotenuse?', str(h)) for a, b, h in triples] + [(f'Hypotenuse {h}, Kathete {a}: andere Kathete?', str(b)) for a, b, h in triples[:6]]
D.append(deck('pythagoras', 's1', ['9'], 'Satz des Pythagoras', 'Seitenlängen im rechtwinkligen Dreieck.', c))
c = [('sin 30°', '1/2'), ('cos 60°', '1/2'), ('tan 45°', '1'), ('sin 90°', '1'), ('cos 0°', '1'), ('sin 0°', '0'), ('cos 90°', '0'), ('sin 45°', '√2 / 2'), ('cos 30°', '√3 / 2'), ('sin 60°', '√3 / 2'), ('Sinus im rechtwinkligen Dreieck', 'Gegenkathete / Hypotenuse'), ('Kosinus im rechtwinkligen Dreieck', 'Ankathete / Hypotenuse'), ('Tangens im rechtwinkligen Dreieck', 'Gegenkathete / Ankathete'), ('sin²α + cos²α', '1')]
D.append(deck('trigo', 's1', ['10'], 'Trigonometrie', 'Besondere Werte und Definitionen.', c))
c = []
for _ in range(60):
    r1, r2 = R.randint(-9, 9), R.randint(-9, 9)
    if r1 == r2 or r1 == 0 and r2 == 0:
        continue
    p, q = -(r1 + r2), r1 * r2
    ps = '' if p == 0 else (f' + {p}x' if p > 0 else f' − {-p}x')
    qs = '' if q == 0 else (f' + {q}' if q > 0 else f' − {-q}')
    a, b = sorted((r1, r2))
    c.append((f'x²{ps}{qs} = 0', f'x₁ = {a}, x₂ = {b}'.replace('-', '−')))
D.append(deck('quadgl', 's1', ['10'], 'Quadratische Gleichungen', 'Lösungen ganzzahliger quadratischer Gleichungen.', c))
c = []
for _ in range(60):
    x1, y1 = R.randint(-6, 6), R.randint(-6, 6); dx = R.randint(1, 5); m = Fraction(R.randint(-6, 6), R.choice([1, 1, 2]))
    x2 = x1 + dx; y2 = y1 + m * dx
    if y2.denominator != 1:
        continue
    ms = str(m.numerator) if m.denominator == 1 else f'{m.numerator}/{m.denominator}'
    c.append((f'Steigung durch P({x1}|{y1}) und Q({x2}|{int(y2)})'.replace('-', '−'), f'm = {ms}'.replace('-', '−')))
D.append(deck('steigung', 's1', ['9', '10'], 'Lineare Funktionen: Steigung', 'm = (y₂ − y₁) / (x₂ − x₁)', c))

# ---------------- Oberstufe
c = [('∫ xⁿ dx (n ≠ −1)', 'xⁿ⁺¹ / (n + 1) + C'), ('∫ 1/x dx', 'ln|x| + C'), ('∫ eˣ dx', 'eˣ + C'), ('∫ sin x dx', '−cos x + C'), ('∫ cos x dx', 'sin x + C'), ('∫ k dx (k konstant)', 'k·x + C'), ('Hauptsatz der Differential- und Integralrechnung', '∫ₐᵇ f(x) dx = F(b) − F(a)')]
for a, b, n in [(0, 2, 2), (0, 3, 2), (1, 2, 3), (0, 1, 3), (0, 2, 1), (1, 3, 1), (0, 4, 1), (0, 1, 4)]:
    v = Fraction(b ** (n + 1) - a ** (n + 1), n + 1)
    vs = str(v.numerator) if v.denominator == 1 else f'{v.numerator}/{v.denominator}'
    c.append((f'∫ von {a} bis {b} x{"" if n == 1 else "²" if n == 2 else "³" if n == 3 else "⁴"} dx', vs))
D.append(deck('integral', 's2', ['11', '12', '13'], 'Integralrechnung', 'Stammfunktionen und bestimmte Integrale.', c))
c = []
for _ in range(30):
    u = [R.randint(-4, 5) for _ in range(3)]; v = [R.randint(-4, 5) for _ in range(3)]
    c.append((f'Skalarprodukt ({u[0]}|{u[1]}|{u[2]}) · ({v[0]}|{v[1]}|{v[2]})'.replace('-', '−'), str(sum(a * b for a, b in zip(u, v))).replace('-', '−')))
c = c[:8] + [('Betrag von (3|4|0)', '5'), ('Betrag von (2|3|6)', '7'), ('Betrag von (1|2|2)', '3'), ('Vektoren orthogonal, wenn …', 'ihr Skalarprodukt 0 ist'), ('Betrag eines Vektors (a|b|c)', '√(a² + b² + c²)'), ('Geradengleichung (Parameterform)', 'x = p + t · u'), ('Zwei Vektoren kollinear, wenn …', 'der eine ein Vielfaches des anderen ist')]
D.append(deck('vektor', 's2', ['11', '12', '13'], 'Vektoren', 'Analytische Geometrie.', c))
c = [(f'({n} über {k})', str(math.comb(n, k))) for n, k in [(5, 2), (6, 3), (10, 2), (8, 1), (7, 3), (10, 3), (4, 2), (9, 0)]]
c += [('P(Augenzahl 6 beim Würfel)', '1/6'), ('P(gerade Augenzahl beim Würfel)', '1/2'), ('P(zweimal Kopf bei zwei Münzwürfen)', '1/4'), ('P(Summe 7 bei zwei Würfeln)', '1/6'), ('Erwartungswert eines fairen Würfels', '3,5'), ('Binomialverteilung: P(X = k)', '(n über k) · pᵏ · (1 − p)ⁿ⁻ᵏ'), ('Erwartungswert der Binomialverteilung', 'μ = n · p'), ('Gegenereignis', 'P(Ā) = 1 − P(A)')]
D.append(deck('stochastik', 's2', ['11', '12', '13'], 'Stochastik', 'Binomialkoeffizient, Würfel, Binomialverteilung.', c))
c = [('ln e', '1'), ('ln 1', '0'), ('log₁₀ 1000', '3'), ('log₁₀ 0,01', '−2'), ('log₂ 32', '5'), ('log₂ 1024', '10'), ('log₃ 81', '4'), ('log(a · b)', 'log a + log b'), ('log(a / b)', 'log a − log b'), ('log(aⁿ)', 'n · log a'), ('e^(ln x)', 'x (für x > 0)'), ('Ableitung von e^(kx)', 'k · e^(kx)'), ('Exponentielles Wachstum', 'f(t) = a · bᵗ (b > 1)'), ('Halbwertszeit bei f(t) = a · e^(−kt)', 'T = ln 2 / k')]
D.append(deck('explog', 's2', ['11', '12', '13'], 'Exponential- und Logarithmusfunktionen', 'Rechenregeln und Werte.', c))

# ---------------- Berufsschule
c = []
for _ in range(40):
    n1 = R.choice([2, 3, 4, 5, 6, 8]); p1 = R.choice([3, 4, 5, 6, 7.5, 12]); n2 = R.choice([7, 9, 10, 12, 15, 20])
    c.append((f'{n1} Stück kosten {eur(n1 * p1)}. Was kosten {n2} Stück?', eur(n2 * p1)))
D.append(deck('dreisatz', 'v', ['L1', 'L2'], 'Dreisatz im Beruf', 'Proportionale Zuordnungen.', c))
c = []
for _ in range(40):
    netto = R.choice([10, 20, 49, 80, 100, 150, 250, 499, 1000])
    c.append((f'{eur(netto)} netto + 19 % USt = ?', eur(round(netto * 1.19 + 1e-9, 2))))
    preis = R.choice([40, 60, 80, 120, 200, 350]); r = R.choice([5, 10, 15, 20, 25, 30])
    c.append((f'{eur(preis)} abzüglich {r} % Rabatt', eur(preis * (100 - r) / 100)))
D.append(deck('kaufmrechnen', 'v', ['L1', 'L2', 'L3'], 'Kaufmännisches Rechnen', 'Umsatzsteuer und Rabatt.', c))
c = [('1 m² = … cm²', '10.000 cm²'), ('1 m³ = … l', '1.000 l'), ('1 l = … cm³', '1.000 cm³'), ('1 ha = … m²', '10.000 m²'), ('1 km² = … ha', '100 ha'), ('1 kWh = … Wh', '1.000 Wh'), ('1 bar = … Pa', '100.000 Pa'), ('1 N = …', '1 kg · m/s²'), ('1 W = …', '1 J/s'), ('1 mm = … µm', '1.000 µm'), ('Umrechnung km/h in m/s', 'durch 3,6 teilen'), ('72 km/h in m/s', '20 m/s'), ('1 kN = … N', '1.000 N'), ('°C in K', '+ 273,15')]
D.append(deck('einheiten', 'v', ['L1', 'L2', 'L3'], 'Einheiten umrechnen', 'Technische und physikalische Einheiten.', c))

# ---------------- Hochschule
c = []
for _ in range(30):
    a, b, cc, d = [R.randint(-6, 9) for _ in range(4)]
    c.append((f'det [[{a}, {b}], [{cc}, {d}]]'.replace('-', '−'), str(a * d - b * cc).replace('-', '−')))
c = c[:9] + [('Determinante einer 2×2-Matrix [[a, b], [c, d]]', 'ad − bc'), ('Matrix invertierbar, wenn …', 'die Determinante ≠ 0 ist'), ('(A · B)ᵀ', 'Bᵀ · Aᵀ'), ('Einheitsmatrix', 'Diagonale 1, sonst 0'), ('Rang einer Matrix', 'Maximale Anzahl linear unabhängiger Zeilen (oder Spalten)'), ('Eigenwertgleichung', 'A · v = λ · v (v ≠ 0)')]
D.append(deck('linalg', 'u', ['S1', 'S2'], 'Lineare Algebra', 'Determinanten und Grundbegriffe.', c))
c = [('lim (1 + 1/n)ⁿ für n → ∞', 'e'), ('lim (sin x) / x für x → 0', '1'), ('lim 1/n für n → ∞', '0'), ('Geometrische Reihe Σ qᵏ (|q| < 1)', '1 / (1 − q)'), ('Harmonische Reihe Σ 1/k', 'divergiert'), ('Σ 1/k² (k ≥ 1)', 'π² / 6'), ('Stetigkeit in x₀', 'lim f(x) für x → x₀ = f(x₀)'), ('Regel von L’Hospital', 'Bei 0/0 oder ∞/∞: lim f/g = lim f′/g′ (wenn dieser existiert)'), ('Taylorreihe von eˣ', 'Σ xᵏ / k!'), ('Zwischenwertsatz', 'Stetige f auf [a, b] nimmt jeden Wert zwischen f(a) und f(b) an'), ('Mittelwertsatz', 'Es gibt ξ mit f′(ξ) = (f(b) − f(a)) / (b − a)'), ('Σ k für k = 1 bis n', 'n(n + 1) / 2')]
D.append(deck('analysis', 'u', ['S1', 'S2'], 'Analysis I', 'Grenzwerte, Reihen, Sätze.', c))

# ---------------- Weiterbildung
c = []
for _ in range(40):
    p = R.choice([10, 20, 25, 30, 50]); g = R.choice([20, 40, 60, 80, 120, 150, 200])
    c.append((f'Preis {eur(g)}, {p} % reduziert. Neuer Preis?', eur(g * (100 - p) / 100)))
    l = R.choice([1.5, 2, 3, 5]); pr = R.choice([1.2, 1.5, 1.8, 2.4])
    c.append((f'1 Liter kostet {eur(pr)}. Was kosten {de(l, 1)} Liter?', eur(round(l * pr + 1e-9, 2))))
D.append(deck('alltag', 'w', [], 'Alltagsmathe', 'Prozente und Preise im Alltag.', c))

json.dump(D, open(OUT, 'w'), ensure_ascii=False, indent=1)
print(len(D), 'math decks', sum(len(d['cards']) for d in D), 'cards')
