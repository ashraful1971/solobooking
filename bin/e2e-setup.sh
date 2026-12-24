#!/usr/bin/env bash
# Prepare a WordPress site for the Playwright e2e suite. Idempotent.
#
# Required env: E2E_WP_PATH (WordPress root), E2E_BASE_URL (site URL, no trailing slash)
# Optional env: E2E_WP_CLI (WP-CLI command, default "wp --allow-root"),
#               E2E_DB_NAME/E2E_DB_USER/E2E_DB_PASS/E2E_DB_HOST (used only when WordPress is not installed yet),
#               E2E_ADMIN_USER/E2E_ADMIN_PASS (default admin/admin),
#               E2E_RESET_MODE (fixture|fresh, default fixture)
set -euo pipefail

: "${E2E_WP_PATH:?set E2E_WP_PATH to the WordPress root}"
: "${E2E_BASE_URL:?set E2E_BASE_URL to the site URL}"

plugin_root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
wp_cli="${E2E_WP_CLI:-wp --allow-root}"
wp() { command $wp_cli --path="$E2E_WP_PATH" "$@"; }
admin_user="${E2E_ADMIN_USER:-admin}"
admin_pass="${E2E_ADMIN_PASS:-admin}"

if [ ! -f "$E2E_WP_PATH/wp-config.php" ]; then
	wp config create \
		--dbname="${E2E_DB_NAME:-wp}" --dbuser="${E2E_DB_USER:-wp}" \
		--dbpass="${E2E_DB_PASS:-wp}" --dbhost="${E2E_DB_HOST:-127.0.0.1}" --skip-check
fi

if ! wp core is-installed 2>/dev/null; then
	wp core install --url="$E2E_BASE_URL" --title="E2E Site" \
		--admin_user="$admin_user" --admin_password="$admin_pass" \
		--admin_email="admin@example.com" --skip-email
fi

wp option update home "$E2E_BASE_URL"
wp option update siteurl "$E2E_BASE_URL"
wp user update "$admin_user" --user_pass="$admin_pass" >/dev/null

plugin_link="$E2E_WP_PATH/wp-content/plugins/solo-booking"
if [ ! -e "$plugin_link" ]; then
	ln -s "$plugin_root" "$plugin_link"
fi

# Each migration runs once, so start from no tables: that is how an edited Create* migration arrives.
wp plugin deactivate solo-booking >/dev/null 2>&1 || true
wp eval "define( 'WP_UNINSTALL_PLUGIN', 'solo-booking/solo-booking.php' ); require '$plugin_root/uninstall.php';" --skip-plugins
wp plugin activate solo-booking
wp rewrite structure '/%postname%/' --hard
wp eval-file "$plugin_root/tests/e2e/fixtures/reset.php" "${E2E_RESET_MODE:-fixture}"
wp cache flush >/dev/null
