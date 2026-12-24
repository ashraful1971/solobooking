## Context

- Block: `ui/src/blocks/booking-form` (28-line placeholder), registered by `Hooks/Actions/RegisterBlocks`
  (`render()` ignores attributes), output identical to `[solo-booking]` (`Shortcodes\BookingForm::callback`,
  `<div id="solo-booking"></div>` + `wp_localize_script('soloBooking', …)`).
- Stripe: `OptionService::SECRETS` already redacts and never overwrites with empty; `GET /options` returns
  `has_stripe_secret`, `has_stripe_webhook_secret`; `PaymentSettings::acceptsCard()` needs all three keys;
  `StripeWebhookHandler` handles `payment_intent.succeeded` and `charge.refunded`; webhook route
  `POST solo-booking/v1/stripe/webhook`; `stripe/stripe-php ^13`.
- `RateLimitMiddleware` skips users with `manage_options`, so it cannot throttle admin-only routes.
- C9/C10 were authored in parallel; names marked ⟂ below must be reconciled with them at implementation start.

## Reconciliation (task 0.1)

- `form_design` validator: C9's `Enums/FormDesign` (reused as is). UI list: C9's `ui/src/lib/formDesigns.ts` (`formDesigns()`, `designLabel`, `isFormDesign`).
- Booking form settings route: `admin.php?page=solo-booking#/settings/booking-form` (C9 `settingsPath('booking-form')`).
- Config seam: `soloBooking.design` (key already added by C9's `BookingForm::design()`) + `data-design` on `#solo-booking`, both from one resolver. Per the lead's brief C11 owns the server seam; C10 only reads it (CONTRACTS lists C10 as owner, the brief wins).
- C9's owner preview `?sb_design_preview=` (administrators only) stays first in the resolver: preview → block/shortcode override → `form_design` → coast. Visitors' `?design=`/`?sb_design_preview=` are ignored.
- Payments mount point: C9's `features/settings/stripe/StripeRow.tsx` (rewritten here; `stripeReady()` kept for C9's callers, now `snapshot.stripe.ready`). C9's interim `useSaveStripeKeys` moved to `stripe/api.ts`.
- Embed dialog: C4's `shared/setup/components/dialogs/EmbedView.tsx` already imports `lib/embed.ts`; no literal block name/shortcode elsewhere in `ui/src`.
- Uninstall: the existing `_transient_sb_%` cleanup already covers `sb_stripe_check_<uid>`; no change to `uninstall.php`.
- File placement: `stripeStatus.ts` lives in `features/settings/stripe/lib/` (feature-local), not `ui/src/lib/`.

## Decisions

### D1. Editor preview is a static, design-aware card (not ServerSideRender, not the live form)
Static card with a CSS/SVG thumbnail per design, the effective design name and "Open settings".
*Rejected — ServerSideRender*: the block's server output is only an empty mount `<div>`; the form is built by a
footer script into a closed shadow root, so SSR would show nothing and would enqueue the front-end bundle
and `soloBooking` config in the editor.
*Rejected — real form in the editor*: needs the public nonce, availability/booking API calls (the existing spec
forbids public API calls from the editor), Stripe iframes, a second shadow root inside the editor iframe, and
would let owners create real bookings by clicking through it. It also makes editor load depend on business data.
The card is deliberately a representation; fidelity of the real form is covered by C10's visual tests.

### D2. Absent attribute = site setting; "Use site setting" removes the attribute
`block.json` `attributes.design` has no `default`. Choosing "Use site setting" calls
`setAttributes({ design: undefined })`, so unchanged blocks serialise exactly as today
(`<!-- wp:solo-booking/booking-form /-->`) — back-compat for stored content and for `BookingPage::current()`
detection (`has_block`). *Rejected*: default `""` or default `"coast"` (every saved block would then carry a
frozen design and ignore later site-wide changes).

### D3. One whitelist, one resolver
`Enums/FormDesign` (final class of string constants per CLAUDE.md: `COAST`, `BLOOM`, `TEMPO`, `FALLBACK = COAST`,
`all()`, `sanitize(mixed): ?string` → lowercase/trim/whitelist or null). C9 validates the stored option with it
(⟂ if C9 already created one, extend it — do not duplicate). `BookingForm::design(?string $override): string`
is the only resolver: `FormDesign::sanitize($override) ?? FormDesign::sanitize(Option::get('form_design')) ?? FALLBACK`.
Both the block (`RegisterBlocks::render($attributes)`) and shortcode (`shortcode_atts`) call `callback()` with the
same normalised attribute array so output stays byte-identical.

### D4. Config seam: `soloBooking.design` + `data-design`
`wp_localize_script` gains `design`; the mount becomes `<div id="solo-booking" data-design="bloom"></div>`.
The attribute gives tests a light-DOM hook (the shadow root is closed) and removes dependence on the global when
more than one embed is ever supported. The front end (C10) reads `container.dataset.design`, falls back to
`soloBooking.design`, then `coast` (⟂ C10 may already name the key; if so use its name and keep the data attribute).
`?design=` query parameters are never read. *Rejected*: a REST field (extra request, visitor-controllable cache keys).

### D5. Stripe status is computed server-side and added to `GET /options`
No new GET endpoint: Settings already fetches options (`queryKeys.options`). A small
`Services\StripeConnection::status()` returns the object below; `OptionController::index` appends it as
`stripe` (same post-format append as `has_stripe_*`, which stay for back-compat). Mode comes from key prefixes
(`sk_/rk_` + `test_|live_`), never from a Stripe call. Mixed modes (`pk_live_` with `sk_test_` or the reverse) are **not ready**: `PaymentSettings::acceptsCard()` returns false, so `ready` is false, the visitor form offers no card, and the UI shows "Needs attention" with the mismatch notice (lead decision after review). *Rejected*: deriving flags in React from `has_*` (loses mode,
URL, `ready` parity with `PaymentSettings::acceptsCard()`).

### D6. "Check connection" is included, server-side, throttled, explicit
Justification: the dominant Stripe support failure is a wrong/mismatched key discovered only when a customer
cannot pay; one cheap call (`balance->retrieve()`) proves the saved secret key authenticates and reports `livemode`.
~60 lines. Rules: admin only; `POST` (outbound call, nonce-protected); checks **saved** keys so secrets are never
re-sent; 10 s timeout (`CurlClient::instance()->setTimeout(10)->setConnectTimeout(5)`); errors mapped to fixed
translated sentences; never returns/logs provider text (D8); throttle 6/min/user via a transient in
`StripeCheckThrottleMiddleware` (a new middleware because `RateLimitMiddleware` exempts admins); HTTP 200 for an
unsuccessful check (it is a result, not a transport error), 429 for throttling. It does **not** test webhook delivery
and says so in the UI. *Rejected*: listing webhook endpoints (needs extra permission, false negatives on localhost);
automatic check on every settings load (outbound call per page view, leaks timing, hits rate limits).
Testing seam: stripe-php's `ApiRequestor::setHttpClient()` with a stub client; no new interface.

### D7. Key-shape validation on save; Disconnect endpoint
Prefix/shape checks in `OptionService::save()` catch the common mistake of pasting the secret into the publishable
field (the publishable key is public and goes to every visitor's browser — a pasted `sk_` there would leak it).
Messages name the expected prefix and never echo the value. Validation runs before any write (atomic 422).
`DELETE /stripe/connection` removes the three options so an owner can revoke a leaked key; V8's "Reset preview" maps to it.
*Rejected*: accepting empty string in `POST /options` as "clear" (would silently disconnect on accidental blank saves;
the current "empty keeps secret" rule is a safety property).

### D8. Secrets stay write-only end to end
Server: never in any response (status object has booleans only), never in logs (log class name + HTTP status only),
provider messages dropped. Browser: dialog state is component-local, password inputs, `autocomplete="off"`,
`spellcheck=false`, the mutation is `reset()` on close, the dialog is excluded from the C9 draft (its own
`POST options` with only the three keys) so the secret never enters draft diffing, `localStorage`, `sessionStorage`,
URL or the query cache (`mutation` variables dropped with `gcTime: 0`).

### D9. Shared embed module
`ui/src/lib/embed.ts` (pure): `BLOCK_NAME`, `blockTitle()`, `shortcode(design?)`, `embedGuidance()` (translated
sentences), `ONE_METHOD_NOTE`. `ui/src/lib/formDesigns.ts`: `FORM_DESIGNS` (`value`, translated `label`,
`description`), `designLabel()`. Living in `lib/` keeps features from importing each other (roadmap rule) and keeps the
block bundle free of React Query. The block editor script (separate webpack entry, WP externals) imports only these pure
modules. C4's dialog and C9's design selector import the same files (⟂ reuse if C9 already created `formDesigns`).

## API contract changes

| Endpoint | Auth | Change |
|---|---|---|
| `GET /options` | admin | adds `stripe` object (below); existing fields unchanged |
| `POST /options` | admin | `stripe_publishable_key` / `stripe_secret_key` / `stripe_webhook_secret` shape-validated → 422 `{message}` (no value echoed); empty secret still ignored |
| `POST /stripe/check` | admin + throttle | no body. 200 `{success:true,data:{ok:bool,mode:'test'|'live'|null,error:null|'missing_keys'|'invalid_key'|'permission'|'network'|'unexpected',message:string}}`; 429 `too_many_requests` |
| `DELETE /stripe/connection` | admin | 200 `{success:true,message}`; removes the three options |

`stripe` object: `publishable_key_set:bool, secret_key_set:bool, webhook_secret_set:bool, mode:'test'|'live'|null,
mode_mismatch:bool, ready:bool, webhook_url:string, webhook_events:string[], webhook_url_secure:bool`.
No sorting/pagination (not a list). Front-end config: `soloBooking.design: 'coast'|'bloom'|'tempo'` (always set).
Block attribute: `design?: 'coast'|'bloom'|'tempo'`. Shortcode: `design="…"`.
Error messages (translated, fixed): invalid_key "Stripe rejected the saved secret key. Check it in your Stripe dashboard and save it again."; permission "Stripe accepted the key but it can’t read your account. Card payments may still work if the key can create payments."; network "Couldn’t reach Stripe. Try again in a moment."; missing_keys "Save your secret key first."; unexpected "Something went wrong while checking Stripe."

## Data flow and invalidation

| Action | Request | Invalidates |
|---|---|---|
| Open Settings → Payments | `GET options` (`queryKeys.options`) → `stripe` status | — |
| Save keys (dialog) | `POST options` (3 keys) | `options`, `dashboard` (`payments_blocked`/`payments_ready` feed Get started + Needs attention) |
| Check connection | `POST stripe/check` (`useMutation`, result held in component state, not cached) | none |
| Disconnect | `DELETE stripe/connection` | `options`, `dashboard` |
| Block editor | none (editor config is localized once: `soloBookingBlock {siteDesign, settingsUrl}`) | — |

## Component tree

Block editor (own bundle, WP components only — the admin design system is not loaded in the editor):
`Edit` → `InspectorControls > PanelBody("Design") > RadioControl/ToggleGroup(designs)`; body: `DesignPreview`
(`DesignThumb`, name, "Site setting"/"Set on this block" note, `aria-live` name, `Button` "Open settings").
Files: `blocks/booking-form/{index.tsx,edit.tsx,block.json,editor.css,components/{DesignPreview,DesignThumb,DesignControl}.tsx}`.

Settings (inventory components from C1): `features/settings/stripe/StripeRow` (`Badge`, `Button`, `Notice`) and
`StripeSetupDialog` (`Dialog size="md"`, `FormField`, `Input`, `CopyField`, `Notice`, `Badge`, `Button`, `ConfirmDialog`
tone danger, `Spinner`). `lib/stripeStatus.ts` (pure: `connectionState(stripe)` → `connected|incomplete|not_connected`,
`missingLabels`, error-code → message mapping). `api.ts`: `useStripeCheck`, `useDisconnectStripe`, `useSaveStripeKeys`.
Mounting: C9's Payments section renders `<StripeRow/>` in the "Card payments" option (⟂ replace C9's interim row).

## Responsive

- Block preview: card min 280px; ≥600px thumbnail left (140px) + text; <600px (narrow canvas / 390px) stacks.
- Stripe dialog: C1 `Dialog size="md"` (530px); ≤ 640px full width minus 12px margins, footer buttons stack, body scrolls;
  status list is one column always.
- Settings row: button wraps under the text ≤ 640px (V8 `.option` behaviour from `settings.css`).

## Motion

Dialog uses C1 dialog motion; check-result Notice fades 120 ms; copy button state change has no animation;
block preview card has no motion. `prefers-reduced-motion` / C1 `data-sb-motion=reduce` removes all (C1 tokens).

## Accessibility

Dialog: Radix focus trap, initial focus on first field, Esc closes unless saving, focus returns to row button.
Password fields have visible labels, `autocomplete="off"`; "Saved — leave blank to keep" is placeholder **and**
`aria-describedby` hint. Check result in `Notice live="polite"` (errors `assertive`); button `aria-busy` while checking.
Status list uses text + icon, never colour alone. Block inspector: labelled radio group; preview name in an `aria-live`
polite region. Thumbnails are decorative (`aria-hidden`).

## i18n

All strings `__()` with `'solo-booking'`; names via `sprintf` with translator comments ("Use site setting (%s)").
No plurals. Block editor script translations already registered (`RegisterBlocks`); `block.json` title/description
translated via the existing textdomain. New POT strings picked up by `bin/make-pot.sh`.

## Risks

- **C9/C10 naming** (⟂): option/route/config key names reconciled in task 0.1 before coding.
- **Closed shadow root**: tests use `data-design` on the host, not shadow content.
- **Stripe timeout** blocks one PHP worker ≤ 10 s; throttled per user and admin-only.
- **Webhook events**: V8 lists only `payment_intent.succeeded`; server also needs `charge.refunded` → shown (deviation).

## Review follow-ups

- Route middleware runs as `permission_callback`, which WordPress calls again for the Allow header (`rest_send_allow_header`). `Core\Route` now runs the middleware chain once per `WP_REST_Request` and reuses the result, so every rate limit (public booking, nonce, slots, services, manage, Stripe check) counts one real request once. Before, each counted twice.

## Known deviations from V8

- Stripe dialog is taller than V8's (status list when keys are saved, webhook section, check) and scrolls inside the C1 dialog at 768px high and on phones; footer buttons stack full width ≤ 640px.
- The editor preview card adds a design thumbnail and a "<Design> design · Site setting / Set on this block" line above V8's "Open settings" button.

- Block editor: V8 shows a modal mock; production uses the native editor with a real block card (no simulated WP chrome).
- Stripe dialog adds status list, webhook URL/events, "Check connection", "Disconnect Stripe" and https warning (V8 only has three fields and a preview-only reset).
- Webhook events list includes `charge.refunded` (server handles refunds), V8 text mentions only `payment_intent.succeeded`.
- Thumbnails are simplified SVG approximations of the three designs; colours are fixed hex because the admin tokens are not loaded in the editor.
- "Open settings" keeps opening Solo Booking settings in a new tab (`target=_blank`), as today; V8 navigates in-app.
