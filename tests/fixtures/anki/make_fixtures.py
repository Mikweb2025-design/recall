#!/usr/bin/env python3
"""Generates the Anki .apkg fixtures used by tests/Domain/AnkiPackageTest.php.

Run from the repository root:
    python3 tests/fixtures/anki/make_fixtures.py

The generated packages are committed, so the PHP suite never needs Python.
Requires only the Python standard library. If the `zstd` binary is available it
also writes the anki21 (zstd compressed SQLite) and anki21b (zstd + protobuf
header) variants.
"""

from __future__ import annotations

import json
import os
import shutil
import sqlite3
import subprocess
import tempfile
import zipfile

HERE = os.path.dirname(os.path.abspath(__file__))
PIXEL_PNG = bytes.fromhex(
    "89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c489"
    "0000000d49444154789c6360000000020001e221bc330000000049454e44ae426082"
)

MODELS = {
    "1": {
        "id": 1,
        "name": "Basic",
        "type": 0,
        "flds": [{"name": "Front", "ord": 0}, {"name": "Back", "ord": 1}],
    },
    "2": {
        "id": 2,
        "name": "Cloze",
        "type": 1,
        "flds": [{"name": "Text", "ord": 0}, {"name": "Extra", "ord": 1}],
    },
}

# id, model, flds (two fields), tags
NOTES = [
    (1001, 1, ["What is <b>2+2</b>?", "<div>4 <i>exactly</i></div><br>yes"], " math basic "),
    (
        1002,
        2,
        [
            "The capital of France is {{c1::Paris}} and it is {{c2::beautiful::nice}}.",
            "Geography",
        ],
        " geography ",
    ),
    # Same normalized front as 1001: upper case + upper case tags must dedupe.
    (1003, 1, ["WHAT IS <B>2+2</B>?", "4"], " math "),
]

MEDIA = {"0": "pixel.png", "1": "notes.txt"}


def build_db(path: str) -> None:
    if os.path.exists(path):
        os.unlink(path)
    con = sqlite3.connect(path)
    cur = con.cursor()
    cur.executescript(
        """
        CREATE TABLE col (
            id integer primary key,
            models text not null
        );
        CREATE TABLE notes (
            id integer primary key,
            guid text not null,
            mid integer not null,
            mod integer not null,
            usn integer not null,
            tags text not null,
            flds text not null,
            sfld integer not null,
            csum integer not null,
            flags integer not null,
            data text not null
        );
        CREATE TABLE cards (
            id integer primary key,
            nid integer not null,
            did integer not null,
            ord integer not null,
            mod integer not null,
            usn integer not null,
            type integer not null,
            queue integer not null,
            due integer not null,
            ivl integer not null,
            factor integer not null,
            reps integer not null,
            lapses integer not null,
            left integer not null,
            odue integer not null,
            odid integer not null,
            flags integer not null,
            data text not null
        );
        """
    )
    cur.execute("INSERT INTO col (id, models) VALUES (1, ?)", (json.dumps(MODELS),))
    for note_id, mid, fields, tags in NOTES:
        cur.execute(
            "INSERT INTO notes VALUES (?,?,?,?,?,?,?,?,?,?,?)",
            (
                note_id,
                f"guid{note_id}",
                mid,
                1700000000,
                0,
                tags,
                "\x1f".join(fields),
                fields[0],
                0,
                0,
                "",
            ),
        )
        cur.execute(
            "INSERT INTO cards VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)",
            (note_id + 1000, note_id, 1, 0, 1700000000, 0, 0, 0, note_id, 0, 2500, 0, 0, 0, 0, 0, 0, ""),
        )
    con.commit()
    con.close()


def write_package(path: str, entry_name: str, db_bytes: bytes) -> None:
    with zipfile.ZipFile(path, "w", zipfile.ZIP_DEFLATED) as zf:
        zf.writestr(zipfile.ZipInfo(entry_name, date_time=(2026, 12, 1, 12, 0, 0)), db_bytes)
        zf.writestr("media", json.dumps(MEDIA))
        zf.writestr("0", PIXEL_PNG)
        zf.writestr("1", "not an image")


def zstd_compress(data: bytes) -> bytes | None:
    binary = shutil.which("zstd")
    if binary is None:
        return None
    with tempfile.TemporaryDirectory() as tmp:
        src = os.path.join(tmp, "in")
        dst = os.path.join(tmp, "out")
        with open(src, "wb") as fh:
            fh.write(data)
        subprocess.run([binary, "-q", "-f", "-o", dst, src], check=True)
        with open(dst, "rb") as fh:
            return fh.read()


def main() -> None:
    os.makedirs(HERE, exist_ok=True)
    with tempfile.TemporaryDirectory() as tmp:
        db = os.path.join(tmp, "collection.anki2")
        build_db(db)
        with open(db, "rb") as fh:
            raw = fh.read()

    write_package(os.path.join(HERE, "sample-basic.apkg"), "collection.anki2", raw)
    print("wrote sample-basic.apkg")

    compressed = zstd_compress(raw)
    if compressed is None:
        print("zstd not found: skipping sample-anki21.apkg / sample-anki21b.apkg")
        return

    write_package(os.path.join(HERE, "sample-anki21.apkg"), "collection.anki21", compressed)
    print("wrote sample-anki21.apkg")

    # Simulate the protobuf header some Anki versions put before the SQLite frame.
    header = bytes([0x08, 0x01, 0x12, 0x04]) + b"test"
    compressed_b = zstd_compress(header + raw)
    if compressed_b is not None:
        write_package(os.path.join(HERE, "sample-anki21b.apkg"), "collection.anki21b", compressed_b)
        print("wrote sample-anki21b.apkg")


if __name__ == "__main__":
    main()
