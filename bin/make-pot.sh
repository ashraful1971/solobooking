#!/usr/bin/env bash
# Regenerates languages/solo-booking.pot from PHP and ui/src (JS/JSX/TS/TSX).
# WP-CLI make-pot does not scan .ts/.tsx, so the tree is staged first with TypeScript
# sources type-stripped to .js/.jsx; references are mapped back to the real file names.
# Needs `npm ci` in ui/ (for typescript). Set WP to override the WP-CLI command.
# `--check` regenerates to a temp file and fails if the committed POT differs (ignoring the timestamp).
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
WP="${WP:-wp}"
POT="$ROOT/languages/solo-booking.pot"
CHECK=0
if [ "${1:-}" = "--check" ]; then
	CHECK=1
fi

if [ ! -d "$ROOT/ui/node_modules/typescript" ]; then
	echo "typescript not found: run 'npm ci' in ui/ first." >&2
	exit 1
fi

STAGE="$(mktemp -d)"
trap 'rm -rf "$STAGE"' EXIT
OUT="$POT"
if [ "$CHECK" = 1 ]; then
	OUT="$STAGE/new.pot"
fi
mkdir "$STAGE/solo-booking"

rsync -a \
	--include='/solo-booking.php' --include='/bootstrap/***' --include='/app/***' --include='/core/***' --include='/database/***' --include='/config/***' --include='/routes/***' --include='/resources/***' --include='/ui/' --include='/ui/src/***' \
	--exclude='*' "$ROOT/" "$STAGE/solo-booking/"

NODE_PATH="$ROOT/ui/node_modules" node - "$STAGE/solo-booking/ui/src" <<'JS'
const fs = require('fs');
const path = require('path');
const ts = require('typescript');
const walk = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
	const p = path.join(dir, e.name);
	return e.isDirectory() ? walk(p) : [p];
});
for (const file of walk(process.argv[2])) {
	const isTsx = file.endsWith('.tsx');
	if (!isTsx && !file.endsWith('.ts')) continue;
	const out = ts.transpileModule(fs.readFileSync(file, 'utf8'), {
		compilerOptions: { jsx: ts.JsxEmit.Preserve, target: ts.ScriptTarget.ESNext, module: ts.ModuleKind.ESNext, removeComments: false },
	}).outputText;
	fs.writeFileSync(file + (isTsx ? '.jsx' : '.js'), out);
	fs.unlinkSync(file);
}
JS

# shellcheck disable=SC2086
$WP i18n make-pot "$STAGE/solo-booking" "$OUT" \
	--slug=solo-booking \
	--domain=solo-booking \
	--skip-audit

sed -i -E 's/\.tsx\.jsx/.tsx/g; s/\.ts\.js/.ts/g' "$OUT"

if [ "$CHECK" = 1 ]; then
	if ! diff -u -I '^"POT-Creation-Date:' "$POT" "$OUT"; then
		echo "languages/solo-booking.pot is stale: run bin/make-pot.sh and commit the result." >&2
		exit 1
	fi
	echo "POT is up to date."
fi
