## 1. Wire the success callback through

- [x] 1.1 In `BookingForm.jsx`, pass an `onSuccess` callback prop to
      `<StripeCheckout clientSecret={checkoutInfo} onSuccess={...} />` that calls the existing
      `setConfirmed({...})` (with service, date, time — see task 2) and clears `checkoutInfo`.
      Verify by reading the diff. Implemented as `handleCardPaymentSuccess`, which reuses a new
      shared `showConfirmation()` helper (also used by the cash/free path) so both paths honor
      the `redirect_url` setting identically.
- [x] 1.2 In `StripeCheckout.jsx`, thread the `onSuccess` prop from `StripeCheckout` down into
      `CheckoutForm`, and call it (instead of, or in addition to, the local `setIsOpen(false)`)
      inside `handleSubmit`'s success branch, replacing/supplementing the current toast-only
      behavior. Verify by reading the diff. Supplements: the drawer still closes, the existing
      success toast still fires, and `onSuccess` now also runs.

## 2. Extend confirmation content

- [x] 2.1 Update the `confirmed` object set on the cash/free path (currently `{ service,
      date, time }` is partially set — confirm `date`/`time` are actually populated from
      `data.date`/`data.start_time`, not just `service`) and the new card-path call site to both
      populate service, date, and time consistently. They were already populated in the source
      object; only the JSX (task 2.2) wasn't rendering them. Both paths now go through the same
      `showConfirmation()` helper, so they're populated identically by construction.
- [x] 2.2 Update the confirmation screen JSX (`BookingForm.jsx:108-128`) to render the date and
      time alongside the service name. Verify visually. Rendered with the same
      `prettyDate`/`convertTo12HourTimeRangeFormat` helpers the admin panel and `CalenderInput`
      already use, for consistent formatting.

## 3. Verification

- [~] 3.1-3.3 Skipped: all three require a live Stripe test-mode checkout and a running
      WordPress instance to complete a real booking flow against, not available in this
      environment. Left for manual QA before release. Verified instead with `tsc --noEmit`
      and `npm run build`, both clean.
