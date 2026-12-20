#!/usr/bin/env python3
"""Turns the raw Playwright captures in docs/screenshots/raw into the store images.

Each image is quantized to a palette PNG (store limit: keep every file under ~150 kB) and the
three phone captures are composed into one picture. Requires Pillow.

    python3 bin/finish-screenshots.py
"""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parent.parent / 'docs' / 'screenshots'
RAW = ROOT / 'raw'
LIMIT = 150 * 1024


def save(img: Image.Image, name: str) -> None:
    img = img.convert('RGB')
    for colors in (256, 192, 128, 96, 64):
        q = img.quantize(colors=colors, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.FLOYDSTEINBERG)
        path = ROOT / name
        q.save(path, optimize=True)
        if path.stat().st_size <= LIMIT:
            break
    print(name, img.size, path.stat().st_size // 1024, 'kB', colors, 'colors')


def phones() -> Image.Image:
    w, h = 1280, 800
    bg = Image.new('RGB', (w, h), '#e8f6f3')
    d = ImageDraw.Draw(bg)
    for y in range(h):  # soft teal-to-violet gradient
        t = y / h
        d.line([(0, y), (w, y)], fill=(int(226 - 20 * t), int(246 - 40 * t), int(243 + 8 * t)))
    shots = [RAW / '5a-live.png', RAW / '5b-live-reveal.png', RAW / '5c-game.png']
    ph = 660
    x = 70
    for p in shots:
        im = Image.open(p).convert('RGB')
        im = im.resize((int(im.width * ph / im.height), ph), Image.LANCZOS)
        frame = Image.new('RGBA', (im.width + 16, ph + 16), (0, 0, 0, 0))
        fd = ImageDraw.Draw(frame)
        fd.rounded_rectangle([0, 0, frame.width - 1, frame.height - 1], radius=34, fill=(30, 34, 44, 255))
        mask = Image.new('L', im.size, 0)
        ImageDraw.Draw(mask).rounded_rectangle([0, 0, im.width - 1, im.height - 1], radius=28, fill=255)
        frame.paste(im, (8, 8), mask)
        shadow = Image.new('RGBA', bg.size, (0, 0, 0, 0))
        ImageDraw.Draw(shadow).rounded_rectangle([x + 6, 66, x + frame.width + 6, 66 + frame.height], radius=34, fill=(0, 0, 0, 70))
        bg.paste(shadow.filter(ImageFilter.GaussianBlur(14)), (0, 0), shadow.filter(ImageFilter.GaussianBlur(14)))
        bg.paste(frame, (x, 60), frame)
        x += frame.width + 60
    return bg


if __name__ == '__main__':
    save(Image.open(RAW / '1-home.png'), 'recall-1-home.png')
    save(Image.open(RAW / '2-deck.png'), 'recall-2-deck.png')
    save(Image.open(RAW / '3-stats.png'), 'recall-3-stats.png')
    save(Image.open(RAW / '4-class.png'), 'recall-4-class.png')
    save(phones(), 'recall-5-live.png')
    save(Image.open(RAW / '6-exam.png'), 'recall-6-exam.png')
