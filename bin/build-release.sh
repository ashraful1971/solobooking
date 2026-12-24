#!/usr/bin/env bash
# Builds dist/solo-booking-<version>.zip from the working tree without touching its
# vendor/, build/ or node_modules: the build happens in a temporary copy.
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
SLUG="solo-booking"

VERSION="$("$ROOT/bin/check-version.sh" | tail -n1 | sed 's/^OK: //')"
WORK="$(mktemp -d)"
trap 'rm -rf "$WORK"' EXIT

rsync -a \
	--exclude='/.git' --exclude='/dist' --exclude='/vendor' --exclude='/build' \
	--exclude='node_modules' \
	"$ROOT/" "$WORK/src/"

(cd "$WORK/src" && npm ci --no-audit --no-fund && npm run build)
(cd "$WORK/src" && composer install --no-dev --prefer-dist --optimize-autoloader --no-interaction --no-progress --no-scripts)

mkdir -p "$WORK/stage/$SLUG"
rsync -a --exclude-from="$ROOT/.distignore" "$WORK/src/" "$WORK/stage/$SLUG/"

mkdir -p "$ROOT/dist"
ZIP="$ROOT/dist/$SLUG-$VERSION.zip"
rm -f "$ZIP"
(cd "$WORK/stage" && zip -qrX "$ZIP" "$SLUG")

LIST="$WORK/list.txt"
unzip -Z1 "$ZIP" > "$LIST"
for required in "$SLUG/vendor/autoload.php" "$SLUG/build/index.js" "$SLUG/build/frontend.js" "$SLUG/build/blocks/booking-form/block.json" "$SLUG/bootstrap/app.php" "$SLUG/routes/api.php" "$SLUG/config/menu.php" "$SLUG/core/Foundation/Application.php" "$SLUG/database/migrations/CreateBookingsTable.php" "$SLUG/resources/views/emails/booking_update.php" "$SLUG/$SLUG.php"; do
	grep -qxF "$required" "$LIST" || { echo "Missing from zip: $required" >&2; exit 1; }
done
if grep -E "^$SLUG/(ui|resources/js|tests|openspec|bin|dist|node_modules|\.git|\.github)(/|$)|/(phpunit|phpcs|squizlabs|wp-coding-standards|dealerdirect|phpcompatibility|phpcsstandards|yoast|wp-phpunit|sebastian)(/|$)|/tests/|phpunit[^/]*\.xml$|/\.git/|playwright|webpack\.config|tsconfig\.json|package(-lock)?\.json$" "$LIST"; then
	echo "Dev files found in zip (listed above)." >&2
	exit 1
fi

echo "Built $ZIP"
