#!/usr/bin/env bash
# Subsets the bundled fonts to the scripts the plugin supports and writes them to
# resources/js/design-system/fonts/. Run it on the upstream files (OFL 1.1, no Reserved Font Name):
#   Inter.woff2           https://github.com/rsms/inter (variable; the wght axis is kept, slnt pinned to 0)
#   Literata-Medium.woff2 https://github.com/googlefonts/literata (static 500)
#   Cardo.woff2           https://github.com/googlefonts/cardo (static 400)
# Usage: bin/subset-fonts.sh <dir-with-upstream-files>
# Needs fonttools with brotli: pip install fonttools brotli
# Text outside these ranges falls back per glyph to the system fonts in the font stacks.
set -euo pipefail

SRC="${1:?usage: bin/subset-fonts.sh <dir-with-upstream-files>}"
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
OUT="$ROOT/resources/js/design-system/fonts"
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT

# Latin, Latin-1, Latin Extended A/B, IPA/spacing modifiers, combining marks, Latin Extended
# Additional, general punctuation, super/subscripts, currency signs (incl. € and ₹), letterlike
# symbols, number forms, arrows, a few maths signs, and the replacement character.
UNICODES="U+0000-024F,U+02B0-02FF,U+0300-036F,U+1E00-1EFF,U+2000-206F,U+2070-209F,U+20A0-20CF,U+2100-214F,U+2150-218F,U+2190-21FF,U+2212,U+2215,U+2248,U+2260,U+2264-2265,U+FEFF,U+FFFD"

python3 -m fontTools.varLib.instancer "$SRC/Inter.woff2" slnt=0 -o "$TMP/Inter.ttf"

subset() {
	python3 -m fontTools.subset "$1" \
		--unicodes="$UNICODES" \
		--layout-features='*' \
		--flavor=woff2 \
		--output-file="$OUT/$2"
}

subset "$TMP/Inter.ttf" Inter.woff2
subset "$SRC/Literata-Medium.woff2" Literata-Medium.woff2
subset "$SRC/Cardo.woff2" Cardo.woff2

ls -l "$OUT"/*.woff2
