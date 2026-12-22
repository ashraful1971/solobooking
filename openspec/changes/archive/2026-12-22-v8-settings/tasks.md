## 0. Start

- [x] 0.1 Confirm C1 and C4 are archived on `feat/coast-v8`; reconcile names used here (`PageLayout`, `FilterTabs`, `DateTile`, `ConfirmDialog`, `ui/src/shared/setup` exports, `queryKeys.setup`) and record any rename in design.md → verify: `grep` finds each import target
- [x] 0.2 Record the current suite state (`composer test:integration`, `npm run e2e`) and note pre-existing failures

## 1. Backend (PHP)

- [x] 1.1 `classes/Enums/FormDesign.php`: `COAST`, `BLOOM`, `TEMPO`, `FALLBACK = COAST`, `all()`, `sanitize($value): ?string` (string, trim, lowercase, whitelist) → verify: tests 3.1
- [x] 1.2 `ValidationException( string $message, array $errors = array() )` + `errors(): array`; `Core/ApiExceptionHandler` passes non-empty `errors` into the 422 body (others keep `{}`) → verify: tests 3.2
- [x] 1.3 `OptionService`: add `form_design` to `ALLOWED`; `validate(array $input)` checks `form_design`, `timezone_mode`, `admin_email`, `reply_to_email`, `redirect_url` (design D6 table, translated messages) for all keys before any write and throws one exception with the `errors` map; `redirect_url` check moves into it; `form_design` stored sanitised (`FormDesign::sanitize`) → verify: tests 3.2, 3.3
- [x] 1.4 `Support/EmailTemplates::PLACEHOLDERS` (`customer_name`, `service`, `business_name`, `date_time`); `OptionController::index` appends `email_placeholders` → verify: test 3.4
- [x] 1.5 `Shortcodes/BookingForm::design(): string` (owner-only `sb_design_preview` via `current_user_can('manage_options')` + `FormDesign::sanitize`, then stored option, then `FALLBACK`); localize `design` in the `soloBooking` config → verify: tests 3.5
- [x] 1.6 `composer lint` clean (PHP 7.4 compat)

## 2. UI

### 2a. Shared and pure logic
- [x] 2.1 `lib/api.ts`: `ApiError` (`status`, C6's `code`, `errors` from the JSON body; message unchanged) thrown for non-2xx → verify: Jest 3.10
- [x] 2.2 `lib/formDesigns.ts`: `FORM_DESIGNS`, `DEFAULT_FORM_DESIGN`, `isFormDesign`, `designLabel`, `previewUrl(pageUrl, design)` → verify: Jest 3.10
- [x] 2.3 `types/global.d.ts`: `design?: 'coast' | 'bloom' | 'tempo'`
- [x] 2.4 `features/settings/registry.ts`: sections, groups, icons, intros, fields + translated search terms (design D3)
- [x] 2.5 `features/settings/lib/values.ts`: `fromServer`, `toServer`, `equalValue` (booleans, availability minutes ↔ JSON incl. `23:59:59` = 1440 and the 09:00–21:00 server default, email overrides vs defaults, `form_design`/`timezone_mode` fallbacks; Stripe keys can never be emitted) → verify: Jest 3.11
- [x] 2.6 `lib/draft.ts`: reducer actions (setValue, setRedirectMode, stageCreate, stageDelete, setErrors, applyOutcome, discard), `changedKeys`, `changedSections` → verify: Jest 3.12
- [x] 2.7 `lib/save.ts`: `saveDraft` pipeline with injected API functions (D2: options first, stop on failure, sequential creates removed on success, deletes with 404 = done, outcome kinds) → verify: Jest 3.13
- [x] 2.8 `lib/hours.ts`: `scheduleError`, `addRange`, `copyHours`, `weeklyTotal`, time option lists (15-min steps, Midnight for weekly ends only) → verify: Jest 3.14
- [x] 2.9 `lib/preview.ts`: `previewDates(today, exceptions, tab)`, business-local today via Intl; the projection itself is `POST /hours_preview` → C3 `BusinessHours::preview` (CONTRACTS reconciliation, design D10) → verify: Jest 3.15, PHP `SettingsApiTest`
- [x] 2.10 `lib/search.ts`: `normalize`, `searchSettings` (ranking, grouping, weekday jump with localized names) → verify: Jest 3.16
- [x] 2.11 `lib/templates.ts`: `insertToken(value, selection, token, max)`, `fillPlaceholders(text, values)`, `editableValue`/`overrideFor` → verify: Jest 3.17
- [x] 2.12 `lib/validation.ts`: required/email/redirect (`site_url` host, http(s), no credentials) + first-error navigation target; `lib/routes.ts` (`parseSettingsPath`, `settingsPath`, `legacyTabToPath`, `targetPart`); `lib/leave.ts` `isInAppLeave` → verify: Jest 3.18

### 2b. Screen
- [x] 2.13 Routes: `/settings/:section?/:part?`, unknown → `/settings/profile`, `?tab=` → mapped path keeping other params; extend C1 `routeToSubmenuHref` for `/settings/*` → verify: Jest 3.18, e2e 3.20
- [x] 2.14 `features/settings/api.ts`: `useSettings` (snapshot + `email_defaults`, `email_placeholders`, flags), `useScheduleExceptions`, `useSaveDraft` (wraps `saveDraft`, invalidation map from design, `window.soloBooking.currency` update, calls `useSetupReturn(step).onSaved()` on success), `useSaveStripeKeys`; delete `useSaveSettings`/`useAddScheduleException`/`useDeleteScheduleException`
- [x] 2.15 `index.tsx`: `PageLayout` header (PageMark, summary, Client preview / Preview email action, preference rows), `SetupReturnBar`, loading skeleton, error state, draft reducer, grid
- [x] 2.16 `SettingsNav` + `NavItem`: search field (`Kbd` "/"), results/no-results, status count, dirty dots, phone toggle (`aria-expanded`, `aria-controls`)
- [x] 2.17 `hooks/useSettingsShortcuts.ts` (`/`, Ctrl/Cmd+S, search/result arrow keys) and result opening (focus target or heading, `is-found`, scroll rules) per D11
- [x] 2.18 `SectionHero`, `SaveFooter` (status, Discard → ConfirmDialog, Save loading), `SaveProblem` (failed / partial copy, Try again focus), inline field errors wiring (`aria-invalid`, `aria-describedby`)
- [x] 2.19 `hooks/useLeaveGuard.ts`: `beforeunload` + capture-phase link interception + "Leave without saving?" ConfirmDialog
- [x] 2.20 `OptionRow`, `ChoiceButtons` feature components; Icon additions (`person`, `form`, `layers`, `replay`, `cash`, `page`, `alert`, `mail`, `arrowRight`, `checkCircle` where missing)
- [x] 2.21 `ProfileSection` (timezone list/labels moved from the old ProfilePanel, stored value incl. fixed offsets kept)
- [x] 2.22 `PaymentsSection` (currency, cash, blocked notice) + `stripe/StripeRow.tsx` (status badge, disclosure with the three key inputs, own Save keys, state cleared on success/close, never in draft)
- [x] 2.23 `AvailabilitySection`: `FilterTabs` (URL part), `WeeklyHours`/`DayRow` (switch `id="day-<key>"`, labelled selects, add/remove/copy, zone link, total, preset, inline errors), `CopyHoursDialog`
- [x] 2.24 `DateExceptions` (saved + staged rows, `DateTile`, remove, empty/error states, per-row save errors) and `AddDateDialog` (validation, same-type overlap)
- [x] 2.25 `RulesSection` (notice, advance, buffer `ChoiceButtons`, cancellations + deadline)
- [x] 2.26 `BookingFormSection`: booking page row → `useBookingPageDialogs().open('manage')`, `DesignPicker` (CSS thumbnails), try link / no-page text, after-booking mode with URL memory, outcome card, `timezone_mode` select
- [x] 2.27 `NotificationsSection` (confirmation switch, reply-to with contact-email placeholder, reminder select, related rows to templates and rules)
- [x] 2.28 `TemplatesSection` (kind select ↔ URL, subject/message, `VariableChips` from `email_placeholders`, Reset to default)
- [x] 2.29 `ClientPreviewDialog` (per section, `useAllBookingTypes`) and `EmailPreviewDialog`
- [x] 2.30 `features/settings/settings.css` (`@layer components`): grid/breakpoints, sticky nav + footer, hero art, design thumbnails, `sb-settings-arrive`, `is-found`; every breakpoint in design "Responsive behaviour"
- [x] 2.31 Remove `panels/*`, `components/{WorkingDaysInput,ScheduleExceptions,EmailContentSection}.tsx`, `types.ts`, `components/molecules/SaveRow.tsx`, `.sb-settings-*` / `.sb-grid-settings` from `design-system/legacy.css`; no inline `style` props in the feature → verify: `grep -rn "SaveRow\|sb-settings-\|sb-grid-settings\|style={" ui/src/features/settings ui/src/components ui/src/design-system` empty
- [x] 2.32 `npm run typecheck && npm run build && npm run lint:js` clean

## 3. Tests

### PHP integration
- [x] 3.1 `FormDesign`: `sanitize` accepts case/whitespace variants, rejects others/non-strings
- [x] 3.2 `OptionsTest`: 422 `errors.form_design` and no key from the same request stored; multiple errors in one map; `schedule_exceptions` 422 keeps `errors: {}`
- [x] 3.3 `OptionsTest`: `form_design` 'Tempo ' stored as 'tempo'; `timezone_mode` invalid → 422; `admin_email`/`reply_to_email` invalid → 422, empty → 200; redirect error now under `errors.redirect_url` (existing test updated)
- [x] 3.4 `EmailContentTest`: `email_placeholders` in `GET options` equals `EmailTemplates::PLACEHOLDERS`, and the mailer's placeholder keys equal the constant
- [x] 3.5 `BookingFormFlagsTest`: `design` default 'coast', follows option, invalid stored → 'coast', `sb_design_preview` honoured for an administrator, ignored for logged-out and subscriber users, option unchanged
- [x] 3.6 `RouteMiddlewareTest` (or new `SettingsAuthTest`): `GET/POST options`, `GET/POST/DELETE schedule_exceptions` → 403 for anonymous and subscriber; nothing stored
- [x] 3.7 Note in the PR: no list endpoint changed → no filter/pagination/totals tests apply

### Jest (`lib/`)
- [x] 3.10 `lib/api.test.ts` (ApiError fields), `lib/formDesigns.test.ts`
- [x] 3.11 `values.test.ts`: every conversion both ways; unset defaults; JSON key order not dirty; Stripe keys never emitted
- [x] 3.12 `draft.test.ts`: equal-to-saved drops the key; section mapping incl. dates and redirect mode; discard
- [x] 3.13 `save.test.ts`: options-only, dates-only, options fail → no dates, partial (first create ok, second fails) then retry sends only the second, 422 field errors, delete 404 = done
- [x] 3.14 `hours.test.ts`: overlap/end-before-start messages and first-error order, addRange (after latest end, gap fallback, no room), copy, total
- [x] 3.15 `preview.test.ts`: changed-dates mode, DST-free date stepping; replace/subtract/merge cases live in PHP `SettingsApiTest` (`hours_preview`)
- [x] 3.16 `search.test.ts`: ranking, all-words rule, grouping, weekday jump (≥3 letters), "holidays" → exceptions, no results
- [x] 3.17 `templates.test.ts`: insert with/without space, replace selection, max length refusal, fill placeholders, unknown braces untouched
- [x] 3.18 `validation.test.ts`, `routes.test.ts` (legacy tab + `step` kept, unknown section, targetPart rules), `leave.test.ts`, menu mapping for `/settings/availability/time-off`

### Playwright e2e
- [x] 3.20 New `tests/e2e/admin-settings.spec.ts`: directory groups; deep links (time-off, templates/reminder, unknown, legacy `?tab=&step=`); `/` focus vs typing in bio; search ranking, ArrowDown/Enter, Escape, "satur" → Saturday switch focused, "holidays", no results + clear
- [x] 3.21 Draft journey: bio + buffer → two dots + "Unsaved changes in 2 sections" → Ctrl+S → "All changes saved"; reload; options verified with wp-cli; undo-by-typing removes dot
- [x] 3.22 Discard (Keep editing returns focus; Discard restores) and leave guard (WP submenu Bookings → dialog → Leave; reload raises `beforeunload`; clean navigation has no dialog)
- [x] 3.23 Availability: split Monday, overlap blocks save with focus, copy Monday to Tue/Wed, Midnight end round-trip, stored JSON; time off all-day + custom hours staged then saved (DB rows), staged removal, 7-day and specific-dates client preview
- [x] 3.24 Failures: `page.route` aborts `POST options` → notice + Try again focus + no exception request; second `POST schedule_exceptions` fails once → partial notice → Try again → exactly two new rows in DB; `GET options` 500 → error + Retry; `GET schedule_exceptions` 500 → tab error, weekly still works; server 422 on redirect (route-fulfilled) shown on field
- [x] 3.25 Booking form: Tempo saved → `form_design`; unsaved design → try link has `sb_design_preview=<design>`; the admin/customer `design` resolution is covered by PHP `BookingFormFlagsTest` (3.5) instead of reading the page; off-site redirect message; message ↔ redirect URL memory; `timezone_mode` saved
- [x] 3.26 Rewrite `admin-email-content.spec.ts`: Email templates section, default text as value, insert variable at cursor, Preview email filled + plain text, save, reload, reset → option empty, other kinds default
- [x] 3.27 Rewrite `admin-settings-payments.spec.ts`: "Accept cash" switch save/reload, draft-driven blocked warning, customer form follows; StripeRow saves keys outside the draft (footer stays "All changes saved"), `GET options` never returns secrets, `localStorage`/`sessionStorage` contain no key text
- [x] 3.28 Update `admin-mobile.spec.ts` settings loops: seven sections at 390×844 via the phone toggle, no horizontal overflow, Save changes tappable; design cards stacked; update `admin-get-started.spec.ts` only if its settings links/labels changed
- [x] 3.29 Reduced motion: `reducedMotion: 'reduce'` → editor contents `animationName` none after a section switch; keyboard-only pass of Discard/Copy/Add date dialogs (focus return)

## 4. Verification

- [x] 4.1 `composer lint && composer test && composer test:integration` green (`COMPOSER_ALLOW_SUPERUSER=1`, `WP_CORE_DIR=/opt/wpsite` in this container)
- [x] 4.2 `cd ui && npm run typecheck && npm run build && npm run lint:js && npx wp-scripts test-unit-js` green
- [x] 4.3 Full Playwright suite (`npx playwright test`) green, including updated existing specs
- [x] 4.4 Visual comparison with the C1 harness (`tests/visual/pairs.ts` entries: `settings.html#profile`, `#payments`, `#availability`, `#availability/time-off` with a seeded "Winter break" date, `#rules`, `#booking-form`, `#notifications`, `#templates`, client preview dialog, email preview dialog, save-failed via route abort) at 1920×972, 1366×768, 1024, 820 and 390; review report; record deviations in design.md "Known deviations from V8"
- [x] 4.5 axe check of each section and both preview dialogs (no serious/critical violations)
- [x] 4.6 Code review pass (correctness, CLAUDE.md rules: thin controller, PHP 7.4, text domain, no inline styles, no Stripe secrets in draft/storage) with findings fixed
- [x] 4.7 `openspec validate v8-settings --strict` passes
