#!/usr/bin/env bash
# Deploys Recall to a Nextcloud host (default: live.mikweb.eu) or to a local Docker container.
#
#   bin/deploy.sh root@live.mikweb.eu        # remote over SSH
#   bin/deploy.sh                            # local docker container "nc-recall"
#   bin/deploy.sh root@host /var/www/html    # custom Nextcloud path
#
# It packs the app, uploads it, enables it and runs the migration.
set -euo pipefail
cd "$(dirname "$0")/.."
ROOT="$(pwd)"
TARGET="${1:-}"
NC_PATH="${2:-/var/www/html}"
CONTAINER="${RECALL_CONTAINER:-nc-recall}"

TGZ="$(bin/pack.sh)"
echo "package: $TGZ"

if [ -z "$TARGET" ] || [ "$TARGET" = "local" ]; then
	set -e
	docker cp "$TGZ" "$CONTAINER:/tmp/recall.tgz"
	docker exec "$CONTAINER" sh -c "
		cd $NC_PATH/custom_apps && rm -rf recall && tar xzf /tmp/recall.tgz && rm /tmp/recall.tgz &&
		chown -R www-data:www-data recall"
	docker exec -u www-data "$CONTAINER" php "$NC_PATH/occ" app:enable recall 2>&1 | tail -2 || true
	docker exec -u www-data "$CONTAINER" php "$NC_PATH/occ" upgrade 2>&1 | tail -3
	docker exec -u www-data "$CONTAINER" php "$NC_PATH/occ" app:list | grep -E '^\s*-\s*recall' || true
	echo "done: $CONTAINER"
	exit 0
fi

scp "$TGZ" "$TARGET:/tmp/recall.tgz"
ssh "$TARGET" "set -e
	cd $NC_PATH/custom_apps && rm -rf recall && tar xzf /tmp/recall.tgz && rm /tmp/recall.tgz
	chown -R www-data:www-data recall
	sudo -u www-data php $NC_PATH/occ app:enable recall
	sudo -u www-data php $NC_PATH/occ upgrade
	rm -rf $NC_PATH/data/appdata_*/js/recall
"
echo "deployed to $TARGET:$NC_PATH/custom_apps/recall"
