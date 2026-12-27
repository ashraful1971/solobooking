## Context

`RateLimitMiddleware` (`classes/App/Http/Middlewares/RateLimitMiddleware.php`) implements a
fixed 5-requests-per-60-seconds-per-IP limit, backed by a `get_transient`/`set_transient`
counter keyed on `'sb_rate_' . md5($ip)`. `PublicBookingMiddleware` extends it unchanged and
adds a nonce check in front of it (`PublicBookingMiddleware.php:15-33`), so today there is
exactly one limit definition serving exactly one route (`POST /bookings/book`). The three open
routes (`GET /nonce`, `GET /all_booking_types`, `GET /bookings/slots`) share none of that. See
`proposal.md` for why each needs a limit.

## Goals / Non-Goals

**Goals:**
- Close the gap for all three routes without breaking a legitimate single-visitor booking flow.
- Keep the fix small and consistent with the existing middleware pattern rather than
  introducing a new rate-limiting library or approach.

**Non-Goals:**
- Not changing the existing 5/60s limit on `/bookings/book` itself.
- Not implementing a global/site-wide rate limit or WAF-style protection — this is specifically
  about the three named routes, matching the scope identified in the release audit.

## Decisions

**Decision: parameterize `RateLimitMiddleware` with a constructor-level (or per-subclass)
threshold instead of hardcoding one limit for every consumer**, since the right number differs
meaningfully by route:
- `/nonce`: called once per page load (plus one retry inside `BookingForm.jsx`'s mount effect,
  and a fresh nonce fetch on every form open) — a low limit like 5-shared with the booking
  endpoint is more than enough for one visitor, but 20/60s gives headroom for a page with the
  shortcode embedded more than once or a visitor who reloads a few times while deciding.
- `/all_booking_types`: called once per page load — 20/60s is generous.
- `/bookings/slots`: called once per calendar month navigation — a visitor might reasonably
  browse 3-6 months looking for availability; 30/60s covers that comfortably while still
  bounding the cost of a scripted scrape across arbitrary `type`/`month`/`year` combinations.

Exact numbers are a starting point for implementation, not a hard external contract — the spec
only requires "enough for one legitimate visit," not these specific values. Alternative
considered: reuse the exact same 5/60s limit everywhere — rejected, since it would rate-limit a
real visitor browsing a few months of availability, which is worse for conversions than the
abuse risk it would prevent.

**Decision: keep each route's limit counter in its own transient key namespace** (e.g.
`sb_rate_nonce_{ip}`, `sb_rate_slots_{ip}`, distinct from the existing `sb_rate_{ip}` used by
`/bookings/book`), so browsing slots heavily doesn't eat into the separate budget needed to
actually submit a booking, and vice versa.

## Risks / Trade-offs

- [Risk] Thresholds chosen here are estimates, not measured against real traffic. → Mitigation:
  ship with the values above, and treat them as adjustable constants (not spec-level values) if
  real usage shows they're too strict or too loose post-release.
- [Risk] A business embedding the `[solo-booking]` shortcode multiple times on one page
  multiplies the request count per visitor. → Mitigation: the chosen thresholds already include
  headroom for this; if it becomes a real problem, the fix is caching/deduping fetches
  client-side, not raising the server-side limit further.
