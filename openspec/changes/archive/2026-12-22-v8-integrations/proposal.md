## Why

V8 turns the booking form into three designs and adds owner-facing integration surfaces: a block
whose editor preview matches the chosen design, a shortcode that can override it, and a guided
"Set up Stripe" flow with a visible connection state. Today the block has no attributes and a bare
placeholder, the shortcode takes no attributes, and Stripe is three inline inputs with no feedback
until a customer fails to pay. C9 adds the site-wide `form_design` option and C10 renders the designs;
this change connects them to WordPress embeds and finishes the Stripe setup experience without ever
exposing secrets.

## What Changes

- **Block**: optional `design` attribute (`coast|bloom|tempo`, absent = site setting) with an inspector
  control and a static, design-aware editor preview (name, thumbnail, "Open settings"). Old content keeps working.
- **Shortcode**: `[solo-booking design="bloom"]`, same whitelist, silent fallback to the site setting.
- **One config seam**: server resolves the effective design once (`override → form_design → coast`) and passes
  it as `soloBooking.design` + `data-design` on the mount element (the seam C10 consumes).
- **Stripe status**: `GET /options` gains a server-computed `stripe` object (flags, mode from key prefixes,
  webhook URL). New admin endpoints `POST /stripe/check` (balance retrieve, throttled) and
  `DELETE /stripe/connection`. Key-shape validation on save (wrong-field paste → 422).
- **Set up Stripe dialog** and status row for Settings → Payments (secrets write-only, never in drafts/storage).
- **Embed content module** shared with C4's embed dialog (block name, shortcode, guidance) and a shared
  `formDesigns` list.

## Non-goals

- Google Calendar sync (deferred), a design selector for visitors, per-page design set from Settings.
- Rendering the live form in the block editor (see design D1), multiple embeds with different designs on one page
  (the mount id is single today; the first embed wins, unchanged behaviour).
- Verifying webhook delivery (Stripe offers no API to prove a signing secret matches), listing Stripe webhook endpoints,
  Stripe Connect/OAuth, charges or refunds from the admin.
- Redesigning the Settings → Payments page itself (C9) or the embed dialog (C4); this change supplies the Stripe
  row/dialog and the shared embed module they mount.

## Impact

- **PHP**: `Enums/FormDesign` (whitelist, shared with C9 — reuse if C9 already added one), `Shortcodes/BookingForm`
  (attribute + config), `Hooks/Actions/RegisterBlocks` (attrs, editor config), `Services/StripeConnection`,
  `Http/Controllers/StripeController`, `Http/Middlewares/StripeCheckThrottleMiddleware`, `OptionController`
  (`stripe`), `OptionService` (key shape), `routes/api.php` (2 routes).
- **UI**: `ui/src/blocks/booking-form/**` (edit, inspector, preview, editor.css, `block.json` attributes),
  `ui/src/lib/{embed,formDesigns}.ts`, `ui/src/features/settings/stripe/**`, `types/global.d.ts` (`design`).
- **Tests**: PHP integration (block/shortcode design, options `stripe`, check/disconnect, throttle, leakage,
  key shape), Jest (`lib/embed`, `lib/formDesigns`, `stripe/lib/status`), Playwright (block design + visitor,
  Stripe dialog journeys), updated `admin-booking-form-block.spec.ts`, `BookingFormBlockTest`.
- **Migrations/uninstall**: none. No new options (`form_design` is C9's); the throttle uses short-lived
  transients named `sb_stripe_check_<user id>` — added to `uninstall.php`'s transient cleanup.
- **Readme**: one FAQ line on the `design` attribute (C12 owns the full readme pass).

## V8 reference

`block-editor.png`, `payment-setup.png` (concept screenshot of the dashboard setup step that leads to payment
setup), `settings-payments.png`, `admin.js` (`embedGuide`, `blockEditor`), `settings.js` (`paymentsView`,
`stripeSetup`), `FRONTEND-HANDOFF.md` ("Only show the design selector to the owner… pass it through the frontend
config used by both the existing block and shortcode"), `CLAUDE-HANDOFF.md` (embed instructions, `payments_ready`).

## Depends on

C9 `v8-settings` (Payments section mounts the Stripe row; owns `form_design` and the Booking form section
route used by "Open settings"), C10 `v8-visitor-forms` (reads `soloBooking.design`), C1 design system
components. C4's embed dialog consumes `lib/embed.ts`.
