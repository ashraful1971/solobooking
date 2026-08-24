## 1. Mask secrets on the single-option endpoint

- [ ] 1.1 In `OptionController::show()`, apply the same `SECRET_OPTIONS` masking used in
      `index()` (blank the `value` when `$data->name` is `stripe_secret_key` or
      `stripe_webhook_secret`) before returning the response. Verify by reading the diff.
- [ ] 1.2 Add a test (or extend an existing controller test) asserting `GET /options/{id}` for a
      secret option's id returns a blank value, and for a non-secret option's id returns the
      real value unchanged. Verify: `composer test` passes.

## 2. Harden the log directory

- [ ] 2.1 In `Core\Log::write()`, generate (once, on first write, and persist via an option so
      it's stable across requests) a random suffix for the log filename — e.g.
      `error-{16-hex-chars}.log` — instead of the fixed `error.log`. Verify by reading the diff
      and confirming the filename is stable across repeated calls within the same install.
- [ ] 2.2 When creating the log directory, also write an `.htaccess` file containing `Deny from
      all` (or the Apache 2.4 equivalent `Require all denied`) alongside the existing
      `index.php` stub. Verify by reading the diff.
- [ ] 2.3 Confirm existing callers of `Log::error()`/`Log::debug()` are unaffected — this is an
      internal storage-location change, not an API change. Verify by grepping for `Log::error`/
      `Log::debug` call sites and confirming none reference the old fixed filename directly.

## 3. Verification

- [ ] 3.1 Manually trigger a logged error (e.g. an invalid webhook signature) and confirm a line
      is written to the new randomly-named file in `wp-content/uploads/solo-booking/`.
- [ ] 3.2 On an Apache/LiteSpeed test environment, confirm a direct HTTP request for the log
      file's path returns a 403, not the file contents.
- [ ] 3.3 Confirm `GET /options` and `GET /options/{id}` both mask `stripe_secret_key`/
      `stripe_webhook_secret` consistently via a manual authenticated request to each.
