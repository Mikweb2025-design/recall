#!/usr/bin/env python3
"""Creates demo decks as CSV files, ready for Recall's CSV import.

Usage: bin/demo-deck.py [outdir]
"""

from __future__ import annotations

import csv
import json
import sys
from pathlib import Path

DECKS = {
    "geschichte-revolution": {
        "title": "Geschichte — Französische Revolution",
        "lang": "de",
        "color": "#0d9488",
        "cards": [
            ("In welchem Jahr beginnt die Französische Revolution?", "1789", "geschichte,revolution"),
            ("Welches Gefängnis wird am 14. Juli 1789 gestürmt?", "Die Bastille", "geschichte,revolution"),
            ("Wie heißt die Erklärung von 1789, die Freiheit und Gleichheit fordert?", "Erklärung der Menschen- und Bürgerrechte", "geschichte,recht"),
            ("Wer wird 1799 Erster Konsul Frankreichs?", "Napoleon Bonaparte", "geschichte,napoleon"),
            ("In welchem Jahr wird Napoleon zum Kaiser gekrönt?", "1804", "geschichte,napoleon"),
            ("Wie viele Stände gab es vor der Revolution?", "Drei", "geschichte,gesellschaft"),
            ("Was bedeutet „Ancien Régime“?", "Die alte Ordnung vor 1789", "geschichte,begriffe"),
            ("Welche Versammlung tagt ab Juni 1789 und erklärt sich zur Nationalversammlung?", "Die Generalstände", "geschichte,revolution"),
        ],
    },
    "capitali-europa": {
        "title": "Capitali d'Europa",
        "lang": "it",
        "color": "#d97706",
        "cards": [
            ("Qual è la capitale del Portogallo?", "Lisbona", "geografia"),
            ("Qual è la capitale della Norvegia?", "Oslo", "geografia"),
            ("Qual è la capitale della Croazia?", "Zagabria", "geografia"),
            ("Qual è la capitale dell'Irlanda?", "Dublino", "geografia"),
            ("Qual è la capitale della Bulgaria?", "Sofia", "geografia"),
            ("Qual è la capitale della Finlandia?", "Helsinki", "geografia"),
            ("Qual è la capitale della Slovenia?", "Lubiana", "geografia"),
            ("Qual è la capitale dell'Estonia?", "Tallinn", "geografia"),
        ],
    },
    "biology-cells": {
        "title": "Biology — The Cell",
        "lang": "en",
        "color": "#7c3aed",
        "cards": [
            ("What is the powerhouse of the cell?", "The mitochondrion", "biology,organelles"),
            ("Which organelle carries out protein synthesis?", "The ribosome", "biology,organelles"),
            ("What does the cell membrane control?", "What enters and leaves the cell", "biology,membrane"),
            ("Which molecule stores genetic information?", "DNA", "biology,genetics"),
            ("What is the process by which plants make sugar from light?", "Photosynthesis", "biology,plants"),
            ("Which organelle packages and sorts proteins?", "The Golgi apparatus", "biology,organelles"),
            ("What is the jelly-like fluid inside a cell called?", "Cytoplasm", "biology,structure"),
            ("What structure gives plant cells their shape?", "The cell wall", "biology,plants"),
        ],
    },
}


def main() -> int:
    out = Path(sys.argv[1] if len(sys.argv) > 1 else "dist/demo")
    out.mkdir(parents=True, exist_ok=True)
    manifest = []
    for slug, deck in DECKS.items():
        path = out / f"{slug}.csv"
        with path.open("w", encoding="utf-8", newline="") as fh:
            writer = csv.writer(fh)
            writer.writerow(["front", "back", "tags"])
            writer.writerows(deck["cards"])
        manifest.append(
            {
                "file": path.name,
                "title": deck["title"],
                "lang": deck["lang"],
                "color": deck["color"],
                "cards": len(deck["cards"]),
            }
        )
        print(f"{path}  ({len(deck['cards'])} cards)")
    (out / "manifest.json").write_text(json.dumps(manifest, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
