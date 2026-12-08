# Recall library: provenance, format and licence

This folder holds the source files of the built-in deck library (`js/rc-library.js` is generated from them).
Current state: 6 files, 183 decks, 3,039 cards (`node bin/build-library.js` prints the exact numbers).

| File | Content |
|------|---------|
| `p.json` | Primary school (Grundschule, Foerderschule) |
| `s1a.json`, `s1b.json` | Lower secondary (grades 5-10): languages/arts/sport/religion, science/social studies/IT/technology |
| `s2u.json` | Upper secondary, vocational upper level and university basics |
| `vw.json` | Vocational school, adult education, everyday topics |
| `math.json` | Mathematics for all stages, **computed** by `bin/genmath.py` |

## How the decks were created

- `math.json` is produced by `bin/genmath.py` (fixed random seed, so the output is reproducible byte for byte).
  The answers are calculated by the script, not copied from anywhere.
- All other files were written and curated by hand and with AI assistance (language-model drafting, then
  manual selection and editing), as short question/answer pairs. Cards state general knowledge:
  vocabulary pairs, definitions in a few words, formulas, dates, grammar rules in short own wording.
- The cards are **not** taken from textbooks, workbooks, exams, worksheets, Wikipedia, dictionaries
  (Duden and similar) or from any official curriculum (Lehrplan) text. No card is longer than about 150 characters;
  there are no quoted literary passages, poems or song lyrics. The only quoted text is the statutory
  sentence of Art. 1 Abs. 1 GG (official legal text, no copyright under section 5 UrhG).
- Grade and school-type labels are our own orientation aids. They do **not** claim to follow any
  state curriculum.

## Accuracy: read this before using it in class

The content is generated and curated, not peer reviewed. It **may contain mistakes**, simplifications
or regional differences (the German school system differs from state to state). **Teachers must review
decks before classroom use.** No promise of correctness, completeness or fitness for exams is made.
Please report errors as an issue or send a fix.

## File format

Each file is a JSON array of decks:

```json
{
  "id": "m_add20",                  // unique, [a-z0-9_]{2,40}
  "subject": "mathe",               // key of RC.school.SUBJECTS (js/rc-school.js)
  "stage": "p",                     // p | s1 | s2 | v | u | w
  "grades": ["1", "2"],             // strings, see rc-school.js
  "lang": "de",                     // language of the cards (de, en, fr, es, it, la)
  "title": "Plus bis 20",
  "description": "Short text",
  "cards": [["4 + 9", "13"], ["front", "back"]]
}
```

A deck needs at least 10 cards, no duplicate fronts, and a valid stage/subject.

## Adding or changing decks

1. Edit or add a deck in the matching `library/*.json` (for maths, edit `bin/genmath.py` instead and run `python3 bin/genmath.py`).
2. Run `node bin/build-library.js` (add `--report` for a coverage table). It validates every deck and regenerates `js/rc-library.js`.
3. Commit both the JSON and the regenerated `js/rc-library.js`.

Write the cards yourself, in your own short words. Do not paste from books, exams, websites or
Wikipedia, and do not add quoted literature, poems or lyrics.

## Licence of the content

Unless noted otherwise in a file, the library content is released under the same licence as the app,
**AGPL-3.0-or-later**. By contributing a deck you confirm that you wrote it yourself (or that it is
public domain / your own computed data) and that you have the right to release it under this licence.
Material under licences that are incompatible with the AGPL (for example CC BY-SA text, "all rights
reserved" textbook content) must not be added.

## Audit log

| Date | What was checked | Result |
|------|------------------|--------|
| 2026-12-08 | All 183 decks: longest card, search for quoted passages, poems, lyrics, authors' names, exam-task wording, "Abitur"/"Aufgabe" markers, Duden/Wikipedia/Lehrplan/publisher names | No verbatim third-party text found. Longest card 149 characters. Nothing removed or rewritten. |
| 2026-12-08 | Manual read of 3-4 cards in each of the 183 decks (all six files) | Plain facts, vocabulary pairs, short definitions in own wording. Operator definitions and GHS/sign descriptions are generic. |
| 2026-12-08 | `math.json` regenerated with `bin/genmath.py` | Identical to the committed file (reproducible). |
| 2026-12-08 | Limits of the audit | Provenance is judged by inspection only; no plagiarism-detection tool was run and the AI drafting process cannot be traced card by card. Factual correctness was not verified. |
