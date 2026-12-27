# Coast V8 · Solo Booking

## Visitor forms

[Compare Coast, Bloom and Tempo](./frontend.html) · [Open the visitor form](./booking.html) · [Choose a design in Settings](./settings.html#booking-form) · [Frontend handoff](./FRONTEND-HANDOFF.md)

The comparison page includes a state selector, phone and article widths, a theme isolation test and a clean visitor view. Each design supports service selection, scheduling, contact details, simulated payments, confirmation and cancellation. Coast is the initial choice. Only the Settings screen changes the saved preference for this tab.

## Admin review

Start with the [interactive preview gallery](./index2.html). **Page states** covers all six screens, **Dialogs** opens editors and confirmations, and **Feedback & recovery** includes failed saves, a taken time slot, a failed publish, a quiet day and a fast dashboard clock. **All previews** returns to the same category. Each launch gets a separate set of tab-local examples.

Use [Start setup](./index.html?demo=start) to create an active service, set working hours, publish a simulated page and add the first booking. For a fresh run, use **Start setup** in the gallery. The arrow by **Copy booking link** on the populated dashboard opens [Booking page](./index.html?open=page). You can also reach it from **Settings → Booking form**.

[Claude implementation brief](./CLAUDE-HANDOFF.md) · [Gallery screenshot](./admin-previews.png) · [First setup](./first-setup.png) · [Phone layout](./setup-mobile.png) · [First booking](./first-booking.png) · [Booking page](./booking-page.png) · [Block editor](./block-editor.png) · [Slot conflict](./booking-conflict.png) · [Save failed](./save-failed.png)

This folder is a copy of V7 for design review. Serve it from the existing WordPress root so its relative styles and fonts load. The normal dashboard and gallery are independent. Page creation, Stripe, emails and saved records are simulated. Use sample information only.

Open [Dashboard](./index.html) and choose [Services](./services.html), [Bookings](./bookings.html), [Clients](./clients.html), [Payments](./payments.html) or [Settings](./settings.html) in the WordPress sidebar. The concept uses the local site's WordPress admin styles and theme fonts.

## Settings review

[Open Settings](./settings.html) or [show the top bar](./settings.html?bar=1). The dashboard’s **Booking hours** shortcut opens the weekly schedule directly.

Press **/** to search for an individual setting. Try “holidays”, “buffer”, “Stripe” or “reminders”. Searching for a weekday such as “Saturday” takes you directly to that day’s hours. Use the arrow keys and Enter to open a result. On small screens, tap the current section to browse the full list.

Drafts stay available across sections. An orange dot marks each edited section. **Save changes** or **Ctrl/Cmd + S** applies the whole draft in this tab. **Discard** restores the last saved version after confirmation. **Client preview** shows the current draft for the selected section.

| Section | What to try |
| --- | --- |
| [Business profile](./settings.html#profile) | Change your name and bio. Preview your introduction alongside the active services. |
| [Payments](./settings.html#payments) | Choose a currency or payment method. Use **Set up Stripe** → **Use sample keys**. Never enter real credentials. Only a simulated connection flag is saved. |
| [Availability](./settings.html#availability) | Split a day, copy its hours to other days and [add time off or custom hours](./settings.html#availability/time-off). Preview the next seven days from Weekly hours or check the specific dates you changed from Time off & custom hours. |
| [Booking rules](./settings.html#rules) | Set notice, booking window, default buffer and cancellation deadline. An explicit service buffer takes priority. |
| [Booking form](./settings.html#booking-form) | Preview a confirmation message or test a same-site URL. This preview never follows the URL. |
| [Notifications](./settings.html#notifications) | Adjust the reply address, confirmation email and reminder timing. |
| [Email templates](./settings.html#templates) | Edit confirmations, reminders, reschedules and cancellations. The default wording is editable. Place the cursor in the subject or message, insert a variable and choose **Preview email** to see it filled in. |

[Desktop screenshot](./settings.png) · [Top bar](./settings-topbar.png) · [Weekly hours](./settings-availability.png) · [Client preview](./settings-client-preview.png) · [Email preview](./settings-email-preview.png)

## Trying the concept

- Select a service to see the session and buffer on the same timeline. The deposit and remaining balance use the full service price.
- Use the switch to hide a service, then open **Client preview** to check what clients can see. Expand a service to read its description. This preview covers service selection only.
- **Duplicate** starts a hidden copy. A service with bookings can be hidden. A service with no bookings can be deleted after confirmation.
- All six pages share sample data for the current tab. Close the tab and open the URL in a fresh tab to restore the examples. Use fictional contact details. The examples do not send emails or process payments.
- In **Bookings**, hover a session to find its time block, select a weekday to see that date, or pick the date heading to jump to a different week. The right panel always shows the full week. The CSV uses every matching record across the filtered pages.
- Open a row for contact details, notes, payment information and booking actions. Try **New booking** to see available times after buffers. The prototype offers 15-minute start intervals. The default hours are 9 AM to 5 PM on weekdays. Change them in [Availability](./settings.html#availability). The sample day begins on December 16, 2026 at 9:15 AM. New booking counts are illustrative. Payment totals use the shared sample records.
- In [Payments](./payments.html), select a date range, search by name or transaction ID, or use a status tab. Click a chart bar or method to see the payments behind that total. The two summary panels cover the selected period. The CSV follows the filtered list across every page.
- Open a payment to see the deposit, service price, balance and linked booking. Try **Cash to collect** → **Mark as paid**. Confirming cash updates the booking, client history, and dashboard in this tab. A pending booking is confirmed as part of that action.
- [Fast dashboard clock](./index.html?preview=live) runs one minute per second. [Day preview](./index.html?preview=day) opens the guided schedule.

## Implementation notes

The prototype runs on sample data and makes no booking API calls. Keep the native WordPress shell during integration. The simulated sidebar in `shell.js` is for navigation during design review.

| Concept | Integration point in the Solo Booking plugin |
| --- | --- |
| Shared layout, spacing, controls, colors and motion preferences | `style.css`, `motion.css` and `shell.js` are the visual reference. Map their styles into the scoped admin UI. |
| Service list, selected row and details | `ui/src/features/booking-types/index.tsx` and `components/BookingTypeCard.tsx`. Keep selection by service ID, independent of row order. |
| Editor and duplicate action | `components/BookingTypeModal.tsx` and `useSaveBookingType`. Copy editable fields without the ID or booking count and set active to false. |
| Money and time | Use `ui/src/lib/money.ts` and the configured currency. Fixed amounts are cents, percentages are integers, and calendar time is duration plus buffer in minutes. The examples use USD. |
| Visibility and removal | Use `useToggleBookingType` and `useDeleteBookingType`. The server preserves booked services by archiving them. Keep server validation and confirmation messages. |
| Search, filters and counts | The current list API is paginated. Apply filters before pagination and return totals for the complete catalog. Supply a booking count or a has-bookings flag for each row if showing distinct Hide and Delete actions. |
| Client preview | Render the active services from the public booking flow. The concept omits checkout and availability requests. |

## Bookings integration

- `catalog.js` uses the first grapheme of a service name and assigns a pastel color by service ID. When adding a service it prefers a color unused by that initial. The eight colors can repeat. Renaming retains the assigned color.
- `schedule.js` holds the sample appointments. In the plugin use `ui/src/features/bookings/api.ts` and business-local times. Keep historical prices when the service stays the same. The weekly display needs all active bookings for the week with service duration and buffer, independent of the current list page.
- `bookings.js` implements the agenda and week view. The current endpoint supports status and search. Add date bounds, service filters and ordering on the server before pagination, and apply the same filters to the export.
- `booking-editor.js` corresponds to `BookingDrawer.tsx` and `NewBookingDrawer.tsx`. Use the existing slot picker and server availability checks, including the site’s global buffer. Use the dedicated cancellation and cash-payment actions. A completed payment blocks deletion. The mock also locks the service after payment to avoid repricing a paid example.

## Clients integration

- Open [Clients](./clients.html) to find clients by name, email or phone. Click a column heading to sort. The default places the nearest upcoming booking first. The CSV includes everyone matching the current search and filter across all pages.
- Select a row to copy contact details, open an appointment or see the full history. **Book again** fills in contact fields and suggests the last service when active. It leaves the date and time open for review and never copies notes. Use **New booking** for a first-time client.
- The existing integration points are `useClients` and `useClientBookings` in `ui/src/features/clients/api.ts`. Group bookings by case-insensitive email, use the contact details from the newest record and omit expired bookings. Show actual payments separately from service prices. Use bookings that hold a slot for last and next appointments.
- The prototype defines **Returning** as at least two confirmed bookings. **No next booking** shows clients without a future confirmed or pending booking. Add these filters and sorting before server pagination and use the same query for export. The client list, profile, and booking history reuse the booking dialog and data in `booking-editor.js` and `schedule.js`.

## Payments integration

- See [desktop](./payments.png), [optional top bar](./payments-topbar.png), [payment details](./payment-details.png) and [cash payment](./cash-payment.png). The default period is the last 30 days, including today.
- The paginated list in `ui/src/features/payments/api.ts` and `classes/App/Http/Controllers/PaymentController.php` needs related booking, service and client details to support this layout. Keep each payment's own ID. The prototype uses one sample payment per booking and fictional references.
- Apply the date bounds, status, method and search before pagination and export. Calculate the chart and method totals across the whole period. Use business-local dates, with the time of receipt for paid records and creation time for pending attempts. Keep the appointment date separate.
- Count completed payments less partial refunds, excluding fully refunded and failed transactions. Use the same time basis and refund adjustments as dashboard receipts. The examples use whole refunds. Only an eligible pending cash payment on a live booking can use the existing booking mark-paid action. The concept has no charge or refund controls.

## Settings integration

- `settings.js` defines the group, icon, title, view and searchable field names in `areas`. Add future controls to the relevant section and give them search terms clients or business owners actually use. Section links use URL fragments so review links can open an individual editor. The plugin can map these to its existing tab routing.
- Use `ui/src/features/settings/api.ts` for options, template defaults and schedule exceptions. The prototype keeps everything in a single local draft. The plugin saves options and date exceptions through separate requests. Keep failed edits available for correction if one request fails. Convert booleans to the plugin’s expected string values and weekly intervals to its weekday-keyed JSON with local start and end times.
- `preferences.js` stores the V8 examples in session storage. The sample clock stays on December 16, 2026 in business-local time. Changing the zone updates labels, without shifting existing fixtures. Custom hours replace weekly hours for a date, then time off removes blocked intervals. The booking editor uses these hours, notice and advance limits. Existing appointments stay in place.
- Use the plugin’s configured currency and payment state in production. This example relabels the sample amounts without exchanging currencies. Stripe setup is simulated. Read connection flags from the server, keep secrets write-only and never store payment credentials in browser storage.
- The four template examples follow `classes/Support/EmailTemplates.php`. Use the server’s translated defaults, preserve placeholder names and validate redirects on the server. Client previews illustrate the proposed experience. No email, checkout or live configuration requests take place.
