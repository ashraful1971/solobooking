## 1. Wiring and setup

- [ ] 1.1 Add `@wordpress/i18n` to `ui/package.json` dependencies and run `npm install` inside
      `ui/`. Verify: package appears in `ui/package-lock.json`.
- [ ] 1.2 Add `wp_set_script_translations('solo-booking-bundle', 'solo-booking',
      SOLO_BOOKING_PLUGIN_PATH . 'languages')` immediately after the `wp_register_script()` call
      in `classes/Hooks/Actions/EnqueueScriptsAdmin.php`. Verify by reading the diff.
- [ ] 1.3 Add the equivalent `wp_set_script_translations('solo-booking-frontend-script',
      'solo-booking', SOLO_BOOKING_PLUGIN_PATH . 'languages')` call in
      `classes/Shortcodes/BookingForm.php`. Verify by reading the diff.

## 2. Customer-facing booking form (highest priority — public-facing)

- [ ] 2.1 Wrap every hardcoded string in `ui/src/frontend/components/BookingForm.jsx`
      (validation messages, field labels, payment method labels, confirmation copy, "Book Now"
      button text) with `__()` from `@wordpress/i18n`, domain `solo-booking`.
- [ ] 2.2 Wrap every hardcoded string in `ui/src/frontend/components/CalenderInput.jsx` ("Pick a
      date", "Pick a time slot", "No times available this day.", error text).
- [ ] 2.3 Wrap every hardcoded string in `ui/src/frontend/components/StripeCheckout.jsx` (toast
      titles/descriptions, button label).
- [ ] 2.4 Verify: grep `ui/src/frontend/` for quoted string literals inside JSX text and
      attribute values (`placeholder`, `aria-label`, `title`) and confirm none remain unwrapped.

## 3. Shared components used by both admin and customer form

- [ ] 3.1 Wrap strings in `ui/src/components/Button.jsx`, `CalenderInput.jsx`,
      `ConfirmationDialog.jsx`, `DrawerPopup.jsx`, `SelectInput.jsx`, `TextInput.jsx`,
      `WorkingDaysInput.jsx` (day names, confirmation dialog copy, default placeholder text).
- [ ] 3.2 Wrap toast copy in `ui/src/components/ui/use-toast.js` and any default strings in
      `ui/src/components/ui/*.jsx` (e.g. default alert-dialog button labels).
- [ ] 3.3 Wrap strings in `ui/src/components/atoms/*.tsx` and `ui/src/components/molecules/*.tsx`
      (e.g. `PageHeader`, `SectionHeader`, `StatCard`, `TabBar` default/fallback text).

## 4. Admin — Dashboard

- [ ] 4.1 Wrap strings in `ui/src/features/dashboard/index.tsx`, `components/TodaySchedule.tsx`,
      `components/UpcomingBookings.tsx` (stat labels, empty states, the "Tip: Add buffer time"
      card, "New Booking" button).

## 5. Admin — Booking Types

- [ ] 5.1 Wrap strings in `ui/src/features/booking-types/index.tsx`,
      `components/BookingTypeCard.tsx`, `components/BookingTypeModal.tsx` (form labels,
      validation messages, empty state, archive/delete confirmation copy).

## 6. Admin — Bookings

- [ ] 6.1 Wrap strings in `ui/src/features/bookings/index.tsx` and
      `components/BookingDrawer.tsx` (table headers, search placeholder, empty state, status
      labels, drawer view/edit copy, cancel/delete confirmation).

## 7. Admin — Payments

- [ ] 7.1 Wrap strings in `ui/src/features/payments/index.tsx` (table headers, empty state).

## 8. Admin — Settings

- [ ] 8.1 Wrap strings in `ui/src/features/settings/index.tsx` (panel navigation, loading/error
      states, Retry button).
- [ ] 8.2 Wrap strings in `panels/AvailabilityPanel.tsx` and `components/ScheduleExceptions.tsx`
      (day labels, hint text, block/custom-hours toggle copy, empty state).
- [ ] 8.3 Wrap strings in `panels/BookingFormPanel.tsx`, `panels/NotificationsPanel.tsx`,
      `panels/PaymentsPanel.tsx`, `panels/ProfilePanel.tsx` (labels, hints, connected/not
      -connected status text).

## 9. Hooks (toast/error copy surfaced to users)

- [ ] 9.1 Wrap any user-facing toast titles/descriptions in `ui/src/hooks/useForm.ts`,
      `useFetchOption.ts`, `useFetchBookingTypes.ts`, and their `frontend/hooks/` counterparts.

## 10. Layout

- [ ] 10.1 Wrap any strings in `ui/src/layout/AppLayout.tsx`.

## 11. POT regeneration and completeness check

- [ ] 11.1 Regenerate `languages/solo-booking.pot` using a command that extracts from both
      `classes/` and `ui/src/` (e.g. WP-CLI `wp i18n make-pot . languages/solo-booking.pot
      --domain=solo-booking`). Verify: the regenerated POT's msgid count is greater than the
      current 73 and includes strings recognizable from the JS source.
- [ ] 11.2 Run a repo-wide check for remaining unwrapped user-facing literals: grep `ui/src` for
      JSX text nodes and common attribute patterns not passed through `__(`/`_x(`/`sprintf(`.
      Fix any remaining instances found.
- [ ] 11.3 Run `npm run build` and `npm run typecheck` inside `ui/` and confirm both succeed
      with no new errors.

## 12. Manual verification

- [ ] 12.1 Install a test translation (e.g. via `wp i18n make-json` against a hand-edited `.po`
      with a handful of translated strings for one screen) and confirm the admin panel and the
      customer form both render the translated strings when the site locale is switched, and
      fall back to English source strings when no translation is installed.
