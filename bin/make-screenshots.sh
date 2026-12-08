#!/usr/bin/env bash
# Rebuilds docs/screenshots/*.png from synthetic demo data (no real student data).
# Needs a disposable Nextcloud with Recall in Docker named nc-recall35 on port 8135 (see docs/TESTING.md),
# Python 3 with playwright and Pillow.
set -euo pipefail
cd "$(dirname "$0")/../tests/e2e/python"
NCPORT="${NCPORT:-8135}" python3 seed.py >/dev/null
NCPORT="${NCPORT:-8135}" python3 shots.py
NCPORT="${NCPORT:-8135}" python3 shots2.py
python3 ../../../bin/finish-screenshots.py
