## 0. Reconcile with C9 / C10 / C4 (no code)

- [x] 0.1 Read the archived-or-current `v8-settings`, `v8-visitor-forms`, `v8-onboarding` designs and record in this change's `design.md` (one line each) the actual names of: `form_design` validator/enum class, Booking form settings route, `soloBooking.design` key and mount attribute, `formDesigns` list, Payments section slot for the Stripe row, embed dialog's use of `lib/embed.ts` → verify: design.md ⟂ markers resolved or removed

## 1. Backend (PHP)

- [x] 1.1 `Enums/FormDesign` (reuse C9's if present): `COAST|BLOOM|TEMPO`, `FALLBACK`, `all()`, `sanitize($value): ?string` (non-strings → null) → verify: unit test 3.1
- [x] 1.2 `Shortcodes\BookingForm::callback`: `shortcode_atts(['design' => ''], $attributes, 'solo-booking')`, `design()` resolver, add `design` to localized config, mount `<div id="solo-booking" data-design="…">` (escaped via `esc_attr`) → verify: tests 3.2
- [x] 1.3 `RegisterBlocks::render(array $attributes)` passes `design` through the same normalised array; localize `soloBookingBlock {siteDesign, settingsUrl}` on the editor script handle (use `admin_url` + C9 route constant) → verify: tests 3.2
- [x] 1.4 `block.json`: add `attributes.design` (string, enum `coast|bloom|tempo`, no default), `editorStyle: file:./index.css`, keep `supports.html=false` → verify: `build/blocks/booking-form/block.json` contains it after build
- [x] 1.5 `Services\StripeConnection`: `status(): array` (flags, `mode`, `mode_mismatch`, `ready` via `PaymentSettings::acceptsCard()`, `webhook_url`, `webhook_events`, `webhook_url_secure`), `check(): array` (balance retrieve, 10 s timeout, exception → error code map, fixed messages, `Log::error` of class + HTTP status only), `disconnect(): void` → verify: tests 3.3–3.6
- [x] 1.6 Pure helper `Support\StripeKeys` (`mode(string): ?string`, `shapeError(string $field, string $value): ?string`) used by `StripeConnection` and `OptionService` → verify: unit test 3.1
- [x] 1.7 `OptionService::save()` validates Stripe key shape before any write (trim, 422 via `ValidationException`, message names prefix, no echo) → verify: test 3.4
- [x] 1.8 `OptionController::index` appends `stripe` (`StripeConnection::status()`); `Http\Controllers\StripeController::{check,disconnect}` thin; routes `POST /stripe/check` (+ `StripeCheckThrottleMiddleware`) and `DELETE /stripe/connection` inside the `AuthMiddleware` group → verify: tests 3.5–3.6
- [x] 1.9 `Http\Middlewares\StripeCheckThrottleMiddleware`: 6 requests / 60 s per user id in a transient `sb_stripe_check_<uid>`, 429 `too_many_requests` (not exempting admins) → verify: test 3.6
- [x] 1.10 `uninstall.php`: delete `sb_stripe_check_*` transients (same pattern as existing transient cleanup) → verify: `UninstallTest` extended (3.7)
- [x] 1.11 `composer lint` clean (PHP 7.4 compat: no `match`, nullsafe, named args)

## 2. UI

- [x] 2.1 `ui/src/lib/formDesigns.ts` (reuse C9's if present) and `ui/src/lib/embed.ts` (`BLOCK_NAME`, `blockTitle`, `shortcode(design?)`, guidance strings) → verify: Jest 3.8
- [x] 2.2 `types/global.d.ts`: `design?: 'coast'|'bloom'|'tempo'` on `SoloBookingConfig`; block `wordpress.d.ts`: declare `InspectorControls`, `PanelBody`, `RadioControl` → verify: typecheck
- [x] 2.3 Block: `edit.tsx`, `components/{DesignPreview,DesignThumb,DesignControl}.tsx`, `editor.css` (own `.sb-block-preview*` classes, logical properties, stack < 600px, no motion), `index.tsx` registers with `attributes`; "Use site setting" removes the attribute; `aria-live` name → verify: e2e 3.10
- [x] 2.4 `features/settings/stripe/lib/stripeStatus.ts` (state, missing labels, check message mapping) → verify: Jest 3.8
- [x] 2.5 `features/settings/stripe/api.ts`: `useSaveStripeKeys` (`POST options` with only the three keys, invalidate `options` + `dashboard`, `gcTime: 0`, reset on close), `useStripeCheck`, `useDisconnectStripe` → verify: typecheck, e2e 3.11
- [x] 2.6 `StripeRow.tsx` (badge, mode tag, missing list, mismatch Notice, Set up/Manage button) mounted in C9's Payments section replacing the interim Stripe inputs; remove the old inline Stripe fields and `PaymentsPanel` Stripe code if C9 has not → verify: e2e 3.11
- [x] 2.7 `StripeSetupDialog.tsx`: status list, `CopyField` webhook URL + events, three fields (write-only semantics), inline 422 error on the offending field, https notice, Check connection (live region), Disconnect (`ConfirmDialog` danger), phone layout → verify: e2e 3.11, a11y 3.12
- [x] 2.8 Wire C4's embed dialog and C9's Booking form section to `lib/embed.ts` / `lib/formDesigns.ts` (replace any literal `[solo-booking]` / block name strings) → verify: `grep -rn "solo-booking/booking-form\|\[solo-booking" ui/src` only hits `lib/embed.ts` (and tests/block.json)
- [x] 2.9 `npm run build` emits `build/blocks/booking-form/index.css` and `index.js` → verify: file listing

## 3. Tests

- [x] 3.1 PHPUnit unit: `FormDesign::sanitize` (case, whitespace, arrays, ints, unknown), `StripeKeys::mode` / `shapeError` table
- [x] 3.2 Integration `BookingFormBlockTest` (update existing exact-output assertion to include `data-design`) + new cases: absent attribute = site design; override; invalid ("neon", int, array) falls back; shortcode mixed case/whitespace; precedence with corrupt stored option; block vs shortcode byte-identical; `soloBooking.design` present in the localized data; `?design=` ignored; legacy `<!-- wp:solo-booking/booking-form /-->` and one with attrs still found by `BookingPage::current()`; editor config `soloBookingBlock` localized on the editor handle
- [x] 3.3 Integration `OptionsTest`: `stripe` object cases (none, full test, mismatch, `rk_live_`, `ready` parity with `PaymentSettings::acceptsCard()`), no secret/fragment in serialized response, auth (anonymous, subscriber)
- [x] 3.4 Integration: key-shape 422s (secret in publishable field, no value echo, trimming, empty secret kept, atomic rejection with an unrelated valid option)
- [x] 3.5 Integration `StripeCheckTest` with stub HTTP client (`ApiRequestor::setHttpClient`): ok (mode from `livemode`), missing keys (no HTTP call), 401 → `invalid_key`, 403 → `permission`, connection exception → `network`, unexpected exception → `unexpected`; provider message quoting `sk_test_****abcd` appears in neither response nor log file; auth (anonymous, subscriber)
- [x] 3.6 Integration: throttle (7th call 429, no HTTP call; per-user keys independent) and `DELETE /stripe/connection` (options removed, payments untouched, `ready` false, auth)
- [x] 3.7 `UninstallTest`: throttle transient removed
- [x] 3.8 Jest: `lib/embed.test.ts` (shortcode with/without design, block name), `lib/formDesigns.test.ts`, `stripe/lib/stripeStatus.test.ts` (states, mismatch, error mapping)
- [x] 3.9 Playwright: update `admin-booking-form-block.spec.ts` for the new preview card (text, "Open settings" link, design name "Coast" from the site setting)
- [x] 3.10 Playwright block journey: insert block → inspector Design = Bloom → preview names Bloom → publish → visitor page `#solo-booking[data-design="bloom"]` and form loads; switch back to site setting → saved content has no `design`; shortcode page `[solo-booking design="tempo"]` → `data-design="tempo"`; `?design=bloom` on a coast page leaves `data-design="coast"`; editor at 390px canvas has no horizontal overflow; no `solo-booking/v1/bookings|all_booking_types|nonce` requests while the editor is open
- [x] 3.11 Playwright Stripe journey (Settings → Payments): Not connected → Set up Stripe → paste `sk_` into publishable → inline error; save valid keys → toast, badge Connected/Test mode; reopen → secret fields empty with placeholder, blank save keeps secrets; route-mocked `POST stripe/check` for ok / invalid / throttled messages; Disconnect confirm → Not connected, visitor form loses card option; `localStorage`/`sessionStorage`/URL contain no secret; Esc/focus-return; 390px layout; reduced motion
- [x] 3.12 axe scan of the Stripe dialog (open, with error, with check result) and of the block inspector panel/preview; update existing `admin-settings-payments.spec.ts` selectors only if C9 has not already

## 4. Verification

- [x] 4.1 `composer lint && composer test && composer test:integration`
- [x] 4.2 `cd ui && npm run typecheck && npm run build && npm run lint:js && npx wp-scripts test-unit-js`
- [x] 4.3 `npx playwright test` (whole suite green)
- [x] 4.4 Visual comparison with `tests/visual`: Settings → Payments + Set up Stripe dialog (states: not connected, saved/Connected, error, check result) vs `settings-payments.png` / `settings.js` at 1920×972, 1366×768, 1024, 820, 390; block editor preview card (editor screenshot) vs `block-editor.png` card at the same widths; visitor form with each `design` override; record deviations in design.md
- [ ] 4.5 Manual: real Stripe test-mode keys → Check connection ok; wrong key → rejected message; `rg` the build output and a captured network log for the secret value — not run: no real Stripe keys in this environment (check covered by stubbed-HTTP integration tests)
- [x] 4.6 Code review pass (correctness + CLAUDE.md rules), fix findings
- [x] 4.7 `openspec validate v8-integrations --strict`
