# Third-party notices

Recall is licensed under **AGPL-3.0-or-later** (see `LICENSE`). This file lists every third-party code,
asset, algorithm and format used by the shipped app or the development tooling. Last audit: 2026-12-08.

## Shipped with the app

| Component | Version / source | Licence | Where used | AGPL compatibility |
|-----------|------------------|---------|-----------|--------------------|
| QR code encoder (derived from Project Nayuki "QR Code generator library", https://www.nayuki.io/page/qr-code-generator-library) | algorithms re-implemented in compact ES5; upstream version not identifiable | MIT, (c) Project Nayuki | `js/rc-qr.js` | Compatible (MIT is permissive). The MIT notice is reproduced in the header of the file. |
| FSRS-6 scheduling algorithm and default weights (open-spaced-repetition, https://github.com/open-spaced-repetition) | formulas as in ts-fsrs 5.x / Anki 24.x | MIT (ts-fsrs and the FSRS reference code) | `lib/Domain/Fsrs.php` | Compatible. Implemented independently in PHP; the 21 default weights are numeric parameters from the MIT-licensed project. Attribution is given here and in the class comment. |
| Nextcloud server API (OCP, app framework) | the host platform, not bundled | AGPL-3.0-or-later | `lib/`, `appinfo/` | Same licence. |
| Mascot "Reco" | original, drawn as SVG in code | AGPL-3.0-or-later (own work) | `js/rc-fun.js` (`mascot()`) | Compatible. Rounded cards with a face, gradients and simple shapes; not derived from a known character. |
| App icons | original simple shapes (two overlapping cards with text lines, gradient background) | AGPL-3.0-or-later (own work) | `img/app.svg`, `img/app-dark.svg`, `img/icon-*.png` | Compatible. No stock or third-party art. |
| Sounds | generated at runtime with the WebAudio API (oscillators), no sample files | own code | `js/rc-fun.js` | Compatible. |
| Confetti, charts, heatmaps | own code (canvas/SVG), no libraries | own code | `js/rc-fun.js`, `js/rc-charts.js` | Compatible. |
| Emoji | rendered by the visitor's operating system font; no emoji art is embedded | n/a | UI strings, badges | Not applicable. |
| Fonts | system font stacks only, nothing is loaded from the network (see below) | n/a | `css/*` | Not applicable. |
| Library content (decks) | own / generated, see `library/README.md` | AGPL-3.0-or-later | `library/*.json`, `js/rc-library.js` | Compatible. |

### Font stacks

No `@font-face`, no `@import`, no external `url()`. The app inherits the Nextcloud theme font
(`font-family: inherit`). Where it sets a font explicitly:

- code/monospace areas: `ui-monospace, SFMono-Regular, Menlo, monospace` (`css/recall.css`, `css/polish.css`)
- print sheet for QR codes: `system-ui, sans-serif` (`css/qr.css`)

SVG namespaces such as `http://www.w3.org/2000/svg` appear only as identifiers, nothing is fetched.

## Formats and external tools (no code included)

| Item | How it is used | Licence note | Verdict |
|------|----------------|--------------|---------|
| Anki `.apkg` package format | `lib/Domain/AnkiPackage.php` reads the file format (zip + SQLite + protobuf header). No Anki source code was copied. | Anki is AGPL-3.0-or-later; only the format is used. | Compatible. |
| `zstd` binary | Optional: called as an external process (`proc_open`, or `RECALL_ZSTD_BINARY`) to decompress `collection.anki21/anki21b`. Not bundled or linked; without it the import reports `zstd_missing`. | BSD-3-Clause / GPL-2.0 dual (Meta) | Compatible; not distributed with the app. |

## Development tooling (not shipped in the app package)

| Tool | Use | Licence | Note |
|------|-----|---------|------|
| Node.js | `bin/build-library.js`, `bin/genl10n.js` | MIT and others | Dev only. |
| Python 3 (standard library) | `bin/genmath.py`, `bin/demo-deck.py`, `tests/fixtures/anki/make_fixtures.py` | PSF | Dev only. |
| Playwright | `bin/make-screenshots.sh` (README screenshots) | Apache-2.0 | Dev only, not shipped. |
| Pillow | Not referenced anywhere in the repository. If it was used to render the PNG icons, it is dev-only (HPND licence). | HPND | Could not verify how the PNGs were made. |
| PHPUnit and similar test tooling | `tests/` | BSD-3-Clause | Dev only. |

## What could not be verified

- The exact upstream version of the Nayuki code the QR encoder follows. The structure and constants match
  Nayuki's published algorithms (which are the QR standard), so the MIT notice was added as a precaution.
- How `img/icon-*.png` were produced (no generator script is in the repository). They show only simple
  geometric shapes, and no stock or third-party art was identified by inspection.
- That the AI-assisted library content contains no short phrases that coincide with published sources;
  this was checked by reading, not by plagiarism software (see `library/README.md`).
- Licences of the PHP/Nextcloud runtime dependencies of `lib/`, which are outside this audit.
