#!/usr/bin/env bash
# Captures README screenshots with Playwright. Requires: npx playwright (chromium) and a running
# Nextcloud with Recall installed.
#
#   BASE=https://cloud.example.org RECALL_USER=demo RECALL_PASS=secret bin/make-screenshots.sh
set -euo pipefail
cd "$(dirname "$0")/.."
BASE="${BASE:-http://localhost:8080}"
USER="${RECALL_USER:-admin}"
PASS="${RECALL_PASS:-admin}"
OUT="${OUT:-docs/screenshots}"
mkdir -p "$OUT"

if ! command -v npx >/dev/null 2>&1; then
	echo "npx not found — install Node.js to capture screenshots" >&2
	exit 0
fi

cat > /tmp/recall-shots.mjs <<'JS'
import { chromium } from 'playwright';
const base = process.env.BASE, user = process.env.USER, pass = process.env.PASS, out = process.env.OUT;
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
await page.goto(base + '/login');
await page.fill('#user', user);
await page.fill('#password', pass);
await page.click('button[type=submit]');
await page.goto(base + '/apps/recall/');
await page.waitForSelector('#rc-root');
await page.waitForTimeout(1200);
await page.screenshot({ path: out + '/01-decks.png', fullPage: true });
const href = await page.evaluate(() => { const a = document.querySelector('[data-deck-id]'); return a ? a.getAttribute('href') : null; });
if (href) {
  await page.goto(base + '/apps/recall/' + href);
  await page.waitForTimeout(800);
  await page.screenshot({ path: out + '/02-deck.png', fullPage: true });
  await page.goto(base + '/apps/recall/#/review/' + href.split('/').pop());
  await page.waitForTimeout(1000);
  await page.screenshot({ path: out + '/03-review.png', fullPage: true });
}
await page.goto(base + '/apps/recall/#/stats');
await page.waitForTimeout(1200);
await page.screenshot({ path: out + '/04-stats.png', fullPage: true });
await page.setViewportSize({ width: 390, height: 844 });
await page.goto(base + '/apps/recall/');
await page.waitForTimeout(800);
await page.screenshot({ path: out + '/05-mobile.png', fullPage: true });
await browser.close();
JS
BASE="$BASE" USER="$USER" PASS="$PASS" OUT="$OUT" node /tmp/recall-shots.mjs
echo "screenshots in $OUT"
