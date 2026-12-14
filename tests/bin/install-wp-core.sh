#!/usr/bin/env bash
# Download the WordPress core that matches the installed wp-phpunit version.
# Usage: install-wp-core.sh <version> <target-dir>
set -euo pipefail

version="$1"
target="$2"

if [ -f "$target/wp-settings.php" ]; then
	exit 0
fi

tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT

curl -fsSL "https://wordpress.org/wordpress-${version}.tar.gz" -o "$tmp/wp.tar.gz"
tar -xzf "$tmp/wp.tar.gz" -C "$tmp"
mkdir -p "$target"
cp -R "$tmp/wordpress/." "$target/"
