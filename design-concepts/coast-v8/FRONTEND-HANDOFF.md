# Solo Booking · V8 visitor forms

Open [Compare forms](./frontend.html) on the local WordPress site. Change designs, choose a state, then use the monitor button to test a full page, an article column or a phone. The theme test adds deliberately intrusive styles to the surrounding page. **Visitor view** opens the chosen starting example without review controls.

| Layout | Visitor experience | Best fit | Visual references |
| --- | --- | --- | --- |
| [Coast](./booking.html?style=coast) | A personal introduction and a three-step flow. The desktop panel becomes a compact banner and summary at smaller widths. | Default for independent consultants. Service descriptions, duration and price are visible before choosing a slot. | [Desktop](./visitor-coast.png) · [Phone](./visitor-coast-mobile.png) |
| [Bloom](./booking.html?style=bloom) | A centered, warm service menu with botanical marks. Pastel tiles become a single list in narrow columns. | Personal care, creative and wellness businesses with several distinct services. | [Desktop](./visitor-bloom.png) · [Phone](./visitor-bloom-mobile.png) |
| [Tempo](./booking.html?style=tempo) | Opens on the first active service with a week of dates. Change opens the full service menu. | Repeat bookings and a business with one primary offer. Ensure the name, price and duration stay visible. | [Desktop](./visitor-tempo.png) · [Phone](./visitor-tempo-mobile.png) |

## Owner experience

[Settings → Booking form](./settings.html#booking-form) has a visual choice of all three designs. **Try this design** uses the selected style and saved business data. **Save changes** persists the choice for this tab. [Booking page](./index.html?open=page) → **Preview page** links to the [saved visitor view](./booking.html). The comparison page can temporarily override a style without modifying the owner’s settings. The gallery’s isolated sample businesses keep independent preferences.

The setting `form_design` is a proposal. Add a validated option for `coast`, `bloom` or `tempo` with a Coast fallback. Pass it through the frontend config used by both the existing block and shortcode. Only show the design selector to the owner. Avoid separate implementations of form validation, availability or checkout for each design.

## Implementation map

Start in `wp-content/plugins/solobooking/ui/src/frontend`. This concept does not modify those sources.

- **Mount and styling** — Keep the shadow root in `frontend.tsx`. Replace the fixed narrow wrapper with a fluid container. `visitor.css` sets the typography, local colors and component resets inside the shadow root. Use container queries against the available embed width. The host theme still controls its own surrounding space. Register only the scoped font faces in `visitor-fonts.css` outside the shadow root and ship the two local font files and their licenses. The background, toolbar and theme test in `showcase.css` belong to the review site only.
- **Service and schedule** — Keep `components/BookingForm.tsx`, `SchedulePicker.tsx` and the service and monthly slot hooks as the source of truth. Auto-select a single service. For Tempo, allow changing the initial service. Reuse the same slot records for the week strip, month grid and next-day suggestions. A change of service clears the chosen date and time. Editing a time preserves all contact fields. Show a time zone and use the plugin locale, week start, currency, timezone mode and real booking limits.
- **Time zones** — Maintain the original service ID, business-local date and start-time range for submission. Group displayed times by their converted local date with `lib/timezone.ts`. Changing zones can change the calendar day. Confirm both times when they differ. The example offers a short list of zones including the browser and business zones.
- **Details** — Keep the API fields `booking_type_id`, `date`, `start_time`, `name`, `phone`, `email`, `description`, `payment_method` and `customer_tz`. Preserve field labels, autocomplete and inline validation. Focus the first invalid field. Refresh authoritative availability after a conflict. Do not discard the contact draft. On mobile check keyboard visibility and scroll to the active step.
- **Payments** — Derive the deposit using `ui/src/lib/money.ts` and enabled methods using `frontend/lib/payments.ts`. Skip method selection when no payment is due. Distinguish paying at the appointment from an online deposit and the remaining balance. Use `lib/api.ts` for real submissions and the existing `StripeCheckout.tsx` for card collection, errors and confirmation. Prevent double submissions. Reconcile the actual booking status before showing success. The example card and delay are for design review only.
- **Confirmation and management** — Use `ConfirmationScreen.tsx` with the configured success message or allowed redirect. The optional calendar export uses UTC instants. Use `ManageBooking.tsx` and the existing token and server cancellation eligibility for real self-service. The example links directly to a simulated management screen for review. Never infer permission to cancel from client-side time calculations alone.
- **Visual assets** — Reuse `assets/coast.png` for Coast. The local SVG marks in `visitor.js` cycle by stable service ID. They are decorative. The labels carry the meaning. Prefer a real owner identity where the plugin supplies one. The example studio, icon marks and contact information are fixtures.

## Review checkpoints

Use [the first date](./frontend.html?scene=time), [your details](./frontend.html?scene=details), [card checkout](./frontend.html?scene=card), [confirmation](./frontend.html?scene=success) and [cancellation](./frontend.html?scene=manage). Try [one service](./frontend.html?scene=single), [a free service](./frontend.html?scene=free), [no times](./frontend.html?scene=unavailable), [a taken slot](./frontend.html?scene=conflict), [a declined card](./frontend.html?scene=declined), [unavailable payment methods](./frontend.html?scene=blocked) and [failed loading](./frontend.html?scene=error).

The prototype uses the admin concept’s December 2026 calendar, sample appointments and saved options in this tab. The standard sample business has both cash and a simulated card method. Visitor submissions stay inside the current preview. They create no reservations in WordPress or the sample admin list. No emails, charges or external redirects occur. Use only fictional data. **Add to calendar** downloads a real example `.ics` file labeled Preview.

Run `node design-concepts/coast-v8/verify-visitor.cjs` from the project root with the existing Playwright dependency and Chromium. Set `WP_ORIGIN` or `CHROMIUM_PATH` if needed. Run `node design-concepts/coast-v8/verify.cjs` for the copied admin flows. Test production separately on real themes and mobile browsers, including translated text, right-to-left layouts, screen readers, DST transitions, server errors and payment lifecycle events.
