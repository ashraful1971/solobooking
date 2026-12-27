## 1. Mask secrets on the single-option endpoint

- [x] 1.1 In `OptionController::show()`, apply the same `SECRET_OPTIONS` masking used in
      `index()` (blank the `value` when `$data->name` is `stripe_secret_key` or
      `stripe_webhook_secret`) before returning the response. Verify by reading the diff.
- [~] 1.2 Skipped: requires a live DB/WordPress runtime to hit the controller through
      `Option::query()`. No WP integration test harness exists in this repo (see
      `fix-cash-payment-flow`'s tasks.md for the same decision, made once with the user and
      applied across all 13 proposals).

## 2. Harden the log directory

- [x] 2.1 In `Core\Log::write()`, generate (once, on first write, and persist via an option so
      it's stable across requests) a random suffix for the log filename — e.g.
      `error-{16-hex-chars}.log` — instead of the fixed `error.log`. Verify by reading the diff
      and confirming the filename is stable across repeated calls within the same install.
      Persisted via WP core's `get_option`/`update_option` (`wp_options`), not the plugin's own
      `sb_options` table — that table may not exist yet the very first time `Log::write()` runs
      (e.g. a migration failure), and `get_option`/`update_option` are already used elsewhere in
      this codebase (`Application.php`, `BookingMailer.php`) alongside the custom table.
- [x] 2.2 When creating the log directory, also write an `.htaccess` file containing `Deny from
      all` (or the Apache 2.4 equivalent `Require all denied`) alongside the existing
      `index.php` stub. Verify by reading the diff. Wrote both directives (`Require all denied`
      for Apache 2.4+, `Deny from all` for 2.2/2.3) for broadest compatibility.
- [x] 2.3 Confirm existing callers of `Log::error()`/`Log::debug()` are unaffected — this is an
      internal storage-location change, not an API change. Verify by grepping for `Log::error`/
      `Log::debug` call sites and confirming none reference the old fixed filename directly.
      Confirmed: no reference to `error.log` anywhere outside `ui/node_modules`.

## 3. Verification

- [~] 3.1-3.3 Skipped: all three require a live WordPress + filesystem/HTTP environment (writing
      a real log file, an Apache/LiteSpeed host to test `.htaccess` enforcement, an authenticated
      REST request), none available here. Left for manual QA before release. Verified instead
      with `php -l`, `composer test` (49/49 passing), and `phpcs` (0 errors) on the changed
      files.
