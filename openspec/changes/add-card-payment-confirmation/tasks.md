## 1. Wire the success callback through

- [ ] 1.1 In `BookingForm.jsx`, pass an `onSuccess` callback prop to
      `<StripeCheckout clientSecret={checkoutInfo} onSuccess={...} />` that calls the existing
      `setConfirmed({...})` (with service, date, time — see task 2) and clears `checkoutInfo`.
      Verify by reading the diff.
- [ ] 1.2 In `StripeCheckout.jsx`, thread the `onSuccess` prop from `StripeCheckout` down into
      `CheckoutForm`, and call it (instead of, or in addition to, the local `setIsOpen(false)`)
      inside `handleSubmit`'s success branch, replacing/supplementing the current toast-only
      behavior. Verify by reading the diff.

## 2. Extend confirmation content

- [ ] 2.1 Update the `confirmed` object set on the cash/free path (currently `{ service,
      date, time }` is partially set — confirm `date`/`time` are actually populated from
      `data.date`/`data.start_time`, not just `service`) and the new card-path call site to both
      populate service, date, and time consistently.
- [ ] 2.2 Update the confirmation screen JSX (`BookingForm.jsx:108-128`) to render the date and
      time alongside the service name. Verify visually.

## 3. Verification

- [ ] 3.1 Manually complete a full card-payment booking against Stripe test mode and confirm
      the confirmation screen appears with correct service/date/time after payment succeeds,
      with no leftover form or drawer visible.
- [ ] 3.2 Manually complete a cash booking and a free booking and confirm the confirmation
      screen still appears correctly with the added date/time, with no regression from before
      this change.
- [ ] 3.3 Manually trigger a card payment failure (e.g. Stripe test card `4000000000000002`)
      and confirm the existing error toast still appears and the customer remains on the
      payment form to retry — this path must be unaffected by this change.
