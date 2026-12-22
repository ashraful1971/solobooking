## Why

V8 turns Settings from five tabs with a Save button per tab into one settings app: a searchable
left directory (`/`), seven sections in three groups, one draft that survives switching sections,
orange "unsaved" markers, a single Save / Discard footer with Ctrl/Cmd+S, a leave warning, a client
preview of the draft, a full availability editor (split days, copy hours, time off and custom hours
staged in the same draft), a booking-form design selector and an email template editor with
variables and a preview. Today each panel keeps its own draft and saves on its own; time off saves
instantly outside any draft; email templates hide inside Notifications; there is no design option
at all (docs/redesign/V8-AUDIT.md §8). C10 (visitor designs) and C11 (block/shortcode, Stripe)
need the `form_design` option and its validator, which this change introduces.

## What Changes

- **Settings screen rewrite** (`ui/src/features/settings/**`) to V8 `settings.html`:
  - Header via C1 `PageLayout` (`PageMark` settings, "Manage your business and booking
    preferences.", **Client preview** / **Preview email** action, page-layout preferences).
  - Directory: search with `/` shortcut, ranked results, arrow keys + Enter, weekday search jumps
    to that day's hours, no-results state, groups **Business** (Business profile, Payments),
    **Bookings** (Availability, Booking rules, Booking form), **Communication** (Notifications,
    Email templates), orange dot per edited section, collapsible current-section toggle ≤ 760px.
  - Section hero with title, intro and coastal art; grouped cards with icon headings.
  - One draft across sections; footer "All changes saved" / "Unsaved changes [in N sections]",
    **Save changes** (disabled when clean), **Discard** (confirmation), Ctrl/Cmd+S, `beforeunload`
    plus an in-app leave confirmation when dirty.
  - Saving: changed options in one `POST options`, then staged date creates/deletes through the
    `schedule_exceptions` endpoints; partial success is reconciled (successful creates are never
    replayed on retry), failed edits stay in the draft, `save-failed.png` notice with **Try again**,
    server field errors shown on their fields.
  - Sections: Business profile; Payments (currency, cash, card-payments row = interim Stripe key
    form outside the draft, the mount point C11 replaces); Availability (weekly hours with split,
    add/remove range, copy to other days, weekday preset, overlap/end-before-start errors, time off
    & custom hours, 7-day / changed-dates preview); Booking rules (notice, booking window, default
    buffer after sessions, cancellations + deadline); Booking form (booking page row opening C4's
    page manager, Coast/Bloom/Tempo selector, **Try this design in a new tab**, message vs
    same-site redirect with live preview, visitor time-zone mode per D4); Notifications (booking
    confirmation email, reply-to, reminder timing, related links); Email templates (four kinds,
    server defaults as editable text, insert variable at cursor, reset, Preview email with sample
    values).
  - Deep links: `#/settings/<section>[/<part>]` (e.g. `#/settings/availability/time-off`,
    `#/settings/templates/reminder`); legacy `#/settings?tab=…` and `#/options` keep working and
    keep the C4 `step` parameter.
- **New option `form_design`** (`coast|bloom|tempo`, Coast fallback) validated by a new
  `Enums/FormDesign`; resolved once by `Shortcodes\BookingForm::design()` and exposed to the
  visitor config as `soloBooking.design` (the seam C10/C11 consume). Owners (and only owners) can
  preview an unsaved design with `?sb_design_preview=<design>` on the booking page.
- **Options API**: validation of every posted key before any write, with field-keyed errors
  (`errors: {key: message}`) for `form_design`, `timezone_mode`, `admin_email`, `reply_to_email`,
  `redirect_url`. `GET options` adds `email_placeholders`.
- **Shared UI pieces**: `ui/src/lib/formDesigns.ts` (owned here, reused by C4/C11), `ApiError`
  (status + field errors) in `ui/src/lib/api.ts`.
- Removes the old panels, `WorkingDaysInput`, `ScheduleExceptions`, `EmailContentSection`,
  `molecules/SaveRow` and the `.sb-settings-*` / `.sb-grid-settings` legacy rules.

V8 references: `settings.html`, `settings.js`, `preferences.js` (option shapes only),
`settings.css`, `admin.js` (`coastSaveProblem` failure UI); PNGs `settings.png`,
`settings-availability.png`, `settings-time-off.png`, `settings-rules.png`,
`settings-booking-form.png`, `settings-notifications.png`, `settings-templates.png`,
`settings-payments.png`, `settings-client-preview.png`, `settings-email-preview.png`,
`save-failed.png`.

## Non-goals

- Stripe setup dialog, connection status object, check/disconnect endpoints (C11 — C9 only keeps
  the existing three key inputs working outside the draft in the row C11 replaces).
- Rendering the three visitor designs (C10); block/shortcode `design` attribute (C11).
- Setup return bar / completion logic and the booking-page manager dialog (C4 `ui/src/shared/setup`;
  C9 mounts them).
- Exposing `buffer_before` (see design D9: it is stored but not enforced by the slot engine).
- Concept-only items: sample keys, "Compare designs" gallery link, sessionStorage, sample clock,
  "Apply to preview" Stripe simulation, plugin top bar.
- Server-side rendering of email previews (client fills the four placeholders with sample values).

## Depends on

- **C1 `v8-design-system`** (components, tokens, fonts, motion, `PageLayout`, visual harness).
- **C4 `v8-onboarding`**: `ui/src/shared/setup` (`useSetup`, `useBookingPageDialogs`,
  `SetupReturnBar`, `useSetupReturn`, `queryKeys.setup`). Roadmap order implements C4 first.
- Consumed by: **C10** (`soloBooking.design`, `form_design`), **C11** (`Enums/FormDesign`,
  `lib/formDesigns.ts`, `features/settings/stripe/StripeRow` mount point, field-keyed 422s).

## Impact

- **PHP**: new `Enums/FormDesign`; `OptionService` (allow `form_design`, validate-all with field
  errors); `ValidationException` (optional `errors` map); `Core/ApiExceptionHandler` (passes
  `errors`); `OptionController::index` (`email_placeholders`); `Support/EmailTemplates`
  (`PLACEHOLDERS`); `Shortcodes/BookingForm` (`design()` + `soloBooking.design`). No new endpoint.
- **UI**: `features/settings/**` rewritten (sections, components, hooks, pure `lib/`), routes
  `/settings/*` + legacy tab mapping, `lib/api.ts` `ApiError`, `lib/formDesigns.ts`,
  `types/global.d.ts` (`design`), Icon additions, legacy CSS removal.
- **Tests**: PHP integration (options validation/errors/auth, design config, placeholders);
  Jest for every `lib/` module; Playwright: new `admin-settings.spec.ts`, rewritten
  `admin-email-content`, `admin-settings-payments`, settings parts of `admin-mobile`; visual pairs.
- **Migrations / uninstall**: none. `form_design` is a row in `sb_options`, which `uninstall.php`
  already drops.
