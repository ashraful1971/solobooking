## 1. Wiring and setup

- [x] 1.1 Add `@wordpress/i18n` to `ui/package.json` dependencies and run `npm install` inside
      `ui/`. Verify: package appears in `ui/package-lock.json`. Installed 5.26.0; confirmed
      `wp-i18n` now appears in both `build/index.asset.php` and `build/frontend.asset.php`'s
      dependency arrays (via `@wordpress/dependency-extraction-webpack-plugin`).
- [x] 1.2 Add `wp_set_script_translations('solo-booking-bundle', 'solo-booking',
      SOLO_BOOKING_PLUGIN_PATH . 'languages')` immediately after the `wp_register_script()` call
      in `classes/Hooks/Actions/EnqueueScriptsAdmin.php`. Verify by reading the diff.
- [x] 1.3 Add the equivalent `wp_set_script_translations('solo-booking-frontend-script',
      'solo-booking', SOLO_BOOKING_PLUGIN_PATH . 'languages')` call in
      `classes/Shortcodes/BookingForm.php`. Verify by reading the diff.

## 2. Customer-facing booking form (highest priority — public-facing)

- [x] 2.1 Wrap every hardcoded string in `ui/src/frontend/components/BookingForm.jsx`
      (validation messages, field labels, payment method labels, confirmation copy, "Book Now"
      button text) with `__()` from `@wordpress/i18n`, domain `solo-booking`.
- [x] 2.2 Wrap every hardcoded string in `ui/src/frontend/components/CalenderInput.jsx` ("Pick a
      date", "Pick a time slot", "No times available this day.", error text).
- [x] 2.3 Wrap every hardcoded string in `ui/src/frontend/components/StripeCheckout.jsx` (toast
      titles/descriptions, button label).
- [x] 2.4 Verify: grep `ui/src/frontend/` for quoted string literals inside JSX text and
      attribute values (`placeholder`, `aria-label`, `title`) and confirm none remain unwrapped.
      Clean.

## 3. Shared components used by both admin and customer form

- [x] 3.1 Wrap strings in `ui/src/components/Button.jsx`, `CalenderInput.jsx`,
      `ConfirmationDialog.jsx`, `DrawerPopup.jsx`, `SelectInput.jsx`, `TextInput.jsx`,
      `WorkingDaysInput.jsx` (day names, confirmation dialog copy, default placeholder text).
      `Button.jsx` and `DrawerPopup.jsx` had no literal strings of their own to wrap (rendered
      children/props come from callers, already covered elsewhere; `DrawerPopup.jsx`'s only
      literal is inside a commented-out, unrendered JSX block).
- [x] 3.2 Wrap toast copy in `ui/src/components/ui/use-toast.js` and any default strings in
      `ui/src/components/ui/*.jsx` (e.g. default alert-dialog button labels). Audited both —
      `use-toast.js` has no hardcoded strings (generic state manager, all text comes from
      callers), and none of the `ui/*.jsx` primitives (`alert-dialog`, `select`, etc.) set a
      default English label; the "default alert-dialog button labels" are actually
      `ConfirmationDialog.jsx`'s (task 3.1), already wrapped.
- [x] 3.3 Wrap strings in `ui/src/components/atoms/*.tsx` and `ui/src/components/molecules/*.tsx`
      (e.g. `PageHeader`, `SectionHeader`, `StatCard`, `TabBar` default/fallback text). Wrapped
      `Badge.tsx`'s status-label map, `Spinner.tsx`'s `aria-label`, and `SaveRow.tsx`'s default
      button label — the only atoms/molecules with their own literal strings; the rest only
      render caller-supplied text.

## 4. Admin — Dashboard

- [x] 4.1 Wrap strings in `ui/src/features/dashboard/index.tsx`, `components/TodaySchedule.tsx`,
      `components/UpcomingBookings.tsx` (stat labels, empty states, the "Tip: Add buffer time"
      card, "New Booking" button).

## 5. Admin — Booking Types

- [x] 5.1 Wrap strings in `ui/src/features/booking-types/index.tsx`,
      `components/BookingTypeCard.tsx`, `components/BookingTypeModal.tsx` (form labels,
      validation messages, empty state, archive/delete confirmation copy). Bookings-count and
      duration labels use `_n()` for plural-aware formatting.

## 6. Admin — Bookings

- [x] 6.1 Wrap strings in `ui/src/features/bookings/index.tsx` and
      `components/BookingDrawer.tsx` (table headers, search placeholder, empty state, status
      labels, drawer view/edit copy, cancel/delete confirmation). Also wrapped
      `ui/src/components/CalenderInput.jsx` (the shared admin variant `BookingDrawer` uses,
      distinct from the frontend one covered in task 2.2).

## 7. Admin — Payments

- [x] 7.1 Wrap strings in `ui/src/features/payments/index.tsx` (table headers, empty state).

## 8. Admin — Settings

- [x] 8.1 Wrap strings in `ui/src/features/settings/index.tsx` (panel navigation, loading/error
      states, Retry button).
- [x] 8.2 Wrap strings in `panels/AvailabilityPanel.tsx` and `components/ScheduleExceptions.tsx`
      (day labels, hint text, block/custom-hours toggle copy, empty state). Notice/advance
      option labels ("2 hours", "1 month", …) use `_n()`.
- [x] 8.3 Wrap strings in `panels/BookingFormPanel.tsx`, `panels/NotificationsPanel.tsx`,
      `panels/PaymentsPanel.tsx`, `panels/ProfilePanel.tsx` (labels, hints, connected/not
      -connected status text). The Stripe setup instructions in `PaymentsPanel.tsx` (with
      embedded `<strong>`/`<code>` markup) use `createInterpolateElement()` so the sentence stays
      whole for translators instead of being split into disconnected fragments.

## 9. Hooks (toast/error copy surfaced to users)

- [x] 9.1 Wrap any user-facing toast titles/descriptions in `ui/src/hooks/useForm.ts`,
      `useFetchOption.ts`, `useFetchBookingTypes.ts`, and their `frontend/hooks/` counterparts.
      (`frontend/hooks/useFetchBookingTypes.ts` has no user-facing strings — no error state is
      surfaced to the customer.) Also wrapped `ui/src/lib/api.ts`'s generic HTTP-failure fallback
      message, found during the completeness sweep (task 11.2).

## 10. Layout

- [x] 10.1 Wrap any strings in `ui/src/layout/AppLayout.tsx`. It has no strings of its own
      (pure passthrough wrapper) — nothing to wrap. The admin nav itself is the WordPress admin
      menu registered in PHP (already translatable), not a React component.

## 11. POT regeneration and completeness check

- [~] 11.1 Skipped: regenerating the POT needs WP-CLI's `i18n-command` (`wp i18n make-pot`) or an
      equivalent xgettext-based extractor. Neither WP-CLI nor `xgettext`/`msgfmt`/`msgcat` is
      available in this environment (confirmed: `wp`, `xgettext`, `msgfmt`, `msgcat` all
      unresolved), and hand-writing ~150+ POT entries without a way to validate the result risked
      shipping a malformed catalog, which is worse than not regenerating it. Left as a manual
      step before release, run from a machine with WP-CLI: `wp i18n make-pot . languages/solo-
      booking.pot --domain=solo-booking` (extracts both PHP and the now-wrapped JS in one pass).
- [x] 11.2 Run a repo-wide check for remaining unwrapped user-facing literals: grep `ui/src` for
      JSX text nodes and common attribute patterns not passed through `__(`/`_x(`/`sprintf(`.
      Fix any remaining instances found. Also ran `wp-scripts lint-js`, whose
      `@wordpress/i18n-translator-comments` and `@wordpress/i18n-no-flanking-whitespace` rules
      caught several sprintf() calls missing a translator comment and one string with a leading
      space baked into the translatable text (`BookingTypeModal.tsx`'s duration formatter) — all
      fixed. Found and fixed one additional gap: `ui/src/lib/api.ts`'s generic HTTP-failure
      message.
- [x] 11.3 Run `npm run build` and `npm run typecheck` inside `ui/` and confirm both succeed
      with no new errors. Both clean (only pre-existing bundle-size performance warnings from
      `npm run build`, unrelated to this change).

## 12. Manual verification

- [~] 12.1 Skipped: requires a running WordPress instance to install a test translation and
      switch the site locale against, not available in this environment. Left for manual QA
      before release, alongside task 11.1's POT regeneration (a `.po`/`.json` translation can't
      be meaningfully tested until the POT exists).
