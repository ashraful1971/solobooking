#!/usr/bin/env bash
# Fails unless plugin header Version, SOLO_BOOKING_VERSION, readme Stable tag, package.json
# and the booking-form block.json version agree.
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

header=$(sed -n -E 's/^[[:space:]]*\*[[:space:]]*Version:[[:space:]]*([^[:space:]]+).*/\1/p' "$ROOT/solo-booking.php" | head -n1)
constant=$(sed -n -E "s/^define\( *'SOLO_BOOKING_VERSION', *'([^']+)' *\);.*/\1/p" "$ROOT/solo-booking.php" | head -n1)
stable=$(sed -n -E 's/^Stable tag:[[:space:]]*([^[:space:]]+).*/\1/p' "$ROOT/readme.txt" | head -n1)
json_version() { sed -n -E 's/^[[:space:]]*"version":[[:space:]]*"([^"]+)".*/\1/p' "$1" | head -n1; }
package=$(json_version "$ROOT/package.json")
block=$(json_version "$ROOT/resources/js/blocks/booking-form/block.json")

echo "Plugin header Version:      ${header:-<missing>}"
echo "SOLO_BOOKING_VERSION:       ${constant:-<missing>}"
echo "readme.txt Stable tag:      ${stable:-<missing>}"
echo "package.json version:       ${package:-<missing>}"
echo "block.json version:         ${block:-<missing>}"

if [ -z "$header" ] || [ "$header" != "$constant" ] || [ "$header" != "$stable" ] || [ "$header" != "$package" ] || [ "$header" != "$block" ]; then
	echo "Version mismatch." >&2
	exit 1
fi

if [ -n "${GITHUB_REF_NAME:-}" ] && [[ "${GITHUB_REF:-}" == refs/tags/v* ]] && [ "${GITHUB_REF_NAME#v}" != "$header" ]; then
	echo "Tag ${GITHUB_REF_NAME} does not match plugin version ${header}." >&2
	exit 1
fi

echo "OK: ${header}"
