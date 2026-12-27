## Why

Two independent information-exposure gaps, both admin-only-triggered but worth closing before
release:

1. `OptionController::index()` (`GET /options`) deliberately blanks `stripe_secret_key` and
   `stripe_webhook_secret` before returning options (`classes/App/Http/Controllers/OptionController.php:24-28`),
   implementing the "secrets are write-only" design documented in the code. `OptionController::show()`
   (`GET /options/{id}`, routed at `routes/api.php:24`) fetches and returns the same table with
   no such masking (`OptionController.php:91-102`) — a request for a secret option's specific id
   returns it in plaintext. Both routes are behind `AuthMiddleware` (`manage_options`), so this
   isn't a privilege-escalation path, but it defeats the write-only design the rest of the code
   clearly intends, and a defense-in-depth fix costs little.
2. `Core\Log::write()` appends error/debug lines — including payment and webhook context
   (`Log::error('Webhook error: ' . $e->getMessage())`,
   `classes/App/Services/BookingService.php:182` via `BookingController.php`) — to
   `wp-content/uploads/solo-booking/error.log`. The directory gets an `index.php` stub to block
   directory listing (`Log.php:40-43`), but nothing prevents a direct HTTP request to
   `error.log` itself on a default Apache or Nginx configuration, since `wp-content/uploads/` is
   normally publicly reachable.

## What Changes

- `GET /options/{id}` applies the same secret-masking `OptionController::index()` already does,
  so no route can return a secret option's plaintext value.
- The `solo-booking` log directory under `wp-content/uploads/` gets an `.htaccess` denying
  direct access (for Apache/LiteSpeed hosts, which respect it) and the log filename itself
  includes a per-install random component, so even a host that ignores `.htaccess` (e.g. Nginx
  without an equivalent server-block rule) can't be guessed or scraped by a generic crawler
  requesting `wp-content/uploads/solo-booking/error.log`.

## Capabilities

### New Capabilities
- `security-hardening`: defense-in-depth requirements for secret handling and log storage that
  aren't about a specific exploit path but close gaps a reviewer or a careful operator would
  flag.

## Impact

- `classes/App/Http/Controllers/OptionController.php` (`show()`)
- `classes/Core/Log.php` (`write()`, directory setup)
