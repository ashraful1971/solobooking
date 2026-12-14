#!/usr/bin/env bash
# Fails unless plugin header Version, SOLO_BOOKING_VERSION and readme Stable tag agree.
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

header=$(sed -n -E 's/^[[:space:]]*\*[[:space:]]*Version:[[:space:]]*([^[:space:]]+).*/\1/p' "$ROOT/solo-booking.php" | head -n1)
constant=$(sed -n -E "s/^define\( *'SOLO_BOOKING_VERSION', *'([^']+)' *\);.*/\1/p" "$ROOT/solo-booking.php" | head -n1)
stable=$(sed -n -E 's/^Stable tag:[[:space:]]*([^[:space:]]+).*/\1/p' "$ROOT/readme.txt" | head -n1)

echo "Plugin header Version:      ${header:-<missing>}"
echo "SOLO_BOOKING_VERSION:       ${constant:-<missing>}"
echo "readme.txt Stable tag:      ${stable:-<missing>}"

if [ -z "$header" ] || [ "$header" != "$constant" ] || [ "$header" != "$stable" ]; then
	echo "Version mismatch." >&2
	exit 1
fi

if [ -n "${GITHUB_REF_NAME:-}" ] && [[ "${GITHUB_REF:-}" == refs/tags/v* ]] && [ "${GITHUB_REF_NAME#v}" != "$header" ]; then
	echo "Tag ${GITHUB_REF_NAME} does not match plugin version ${header}." >&2
	exit 1
fi

echo "OK: ${header}"
