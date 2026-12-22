# Cross-change contracts (V8 redesign)

Binding decisions between OpenSpec changes. When a change's own artifacts disagree with this
file, this file wins: reconcile the change before implementing it (task 0 of each change).

| Contract | Owner | Consumers | Decision |
|---|---|---|---|
| Setup truth | C4 `v8-onboarding` | C3, C5, C6, C9 | `GET /setup` is the only source of setup flags and booking page data (`edit_url` from a read, never from publishing). `GET /dashboard` no longer carries `setup`. Query key `setup`. Services, Settings and admin create-booking mutations invalidate it. Owner-state derivation and the guided return (`?step=service\|hours\|payments`) live in `ui/src/shared/setup/`. "Has bookings" = any non-`expired` booking. |
| Dashboard state seam | C3 `v8-dashboard` | C4 | The C3 dashboard renders the established layout. C4's `SetupGate` chooses between the setup hero, first booking, established and incomplete-with-bookings warning, wrapping C3's page. |
| Booking editor | C6 `v8-bookings` | C3, C7, C8 | `ui/src/shared/booking-editor` exports `BookingDialog({bookingId, booking?, onClose, onChanged?})` and `NewBookingDialog({open, onClose, prefill?, onCreated?})` (dialogs, not drawers, as in V8), with an optional prefill `{name,email,phone,booking_type_id,date?,start_time?}`. Notes are never prefilled, and an inactive service is ignored. `date`/`start_time` preselect the day and slot when that slot is still offered (dashboard gap rows); C6's `initialDate` folds into `prefill.date`. Also exports `SlotPicker`, the mutation hooks and `invalidateBookingData`. The mark-paid toast reads "Cash payment recorded". Bookings honours `?new=1`. |
| Form design | C9 `v8-settings` | C10, C11 | Option `form_design` ∈ coast\|bloom\|tempo (Coast fallback), validator `Enums/FormDesign`, UI list `ui/src/lib/formDesigns.ts`. |
| Visitor design seam | C10 `v8-visitor-forms` | C11 | Effective design in `soloBooking.design` + `data-design` on `#solo-booking`. C11 adds the block/shortcode override, resolved server-side in one `BookingForm::design()`. |
| Stripe setup | C11 `v8-integrations` | C9, C4 | Stripe dialog, status object in `GET /options`, check and disconnect endpoints belong to C11. C9's Payments section leaves a mount point and keeps Stripe keys out of its draft. |
| Embed copy | C11 | C4 | `ui/src/lib/embed.ts` (block name, shortcode, guidance strings). |
| Service tile colour | C5 `v8-services` | C3, C6, C7, C8, C10 | Stored `tile_color` on booking types (backfilled, `Support\TileColor`). The UI falls back to `palette[(id-1)%8]`. Every service tile and avatar tint reads it. |
| Payments receipt columns | C8 `v8-payments` | C3 | `payments.paid_at` and `payments.refunded_amount` columns. C3's receipts use them once C8 lands. Until then C3 uses the existing JSON-based rule. |
| Refunds | C8 `v8-payments` | C3, C7, mailer, bookings export | `payments.refunded_amount` is the single record of a refund (full refund: status `refunded`, `refunded_amount = amount`). `bookings.paid_amount` is always net (0 after a full refund), kept by the webhook's locked `recordRefund` and back-filled by `AddPaymentReceiptColumns`. No screen subtracts `refunded_amount` from `paid_amount`: Payments and the dashboard use `Payment::netAmount()` over `receivedIn()` (receipt time `paid_at` only); Clients, the bookings export and the mailer use `paid_amount`. |
| Migrations on dev sites | all | — | Migrations re-run only when the version changes. Dev, e2e and visual setup scripts delete `sb_db_version` after pulling. C12 bumps the plugin version. |
| Business hours | C3 `v8-dashboard` | C9 | `BusinessHours` service (weekly hours, custom hours replace, time off subtracted) is the one place effective hours are computed. C9's 7-day preview reuses it. |
| Dashboard labels | C3 | — | The running session reads "In progress", as in the concept's preview.js. View breakdown opens the V8 daily dialog plus an "Open payments" link (`/payments?range=…`) that C8 reads. |
| Period presets | C3 adds `last_month` | C8 | C8 reuses C3's preset and does not add it again. |

**Convention:** feature-sized cross-screen modules live in `ui/src/shared/<module>` and must not import from `ui/src/features`.
