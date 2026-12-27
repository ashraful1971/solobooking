## Why

The cash/free booking path shows a real confirmation screen (`BookingForm.jsx`'s `confirmed`
state, rendered at lines 108-128). The card-payment path never reaches it: after Stripe
confirms payment, `StripeCheckout`'s `CheckoutForm.handleSubmit()` calls `successCallback()`,
which in `StripeCheckout` only does `setIsOpen(false)` — closing its own drawer
(`ui/src/frontend/components/StripeCheckout.jsx:16,62-67`). `BookingForm` renders
`<StripeCheckout clientSecret={checkoutInfo} />` with no callback prop at all
(`ui/src/frontend/components/BookingForm.jsx:222`), so nothing tells `BookingForm` the payment
succeeded. The customer sees a toast ("Booking has been confirmed.") and the drawer closing —
underneath, the original booking form is still on screen, still filled in with their name,
email, and the fields they typed, as if nothing happened. For the one flow that involves
actually taking a customer's money, this reads as broken and undermines trust at exactly the
wrong moment.

## What Changes

- After a successful Stripe payment, the customer is taken to the same confirmation screen the
  cash/free path already shows, not left looking at their own submitted form.
- The confirmation screen (for both the cash/free and now card paths) is extended to show the
  booking's date and time in addition to the service name, since a "you're booked!" message
  with no date or time is not a useful confirmation.
- No change to the Stripe payment flow itself (`confirmPayment`, error handling, the drawer
  UI) — only what happens after a successful payment.

## Capabilities

### New Capabilities
- `customer-booking-form`: (if not already introduced by a prior applied change) — adds the
  requirement that every successful booking, regardless of payment method, ends on a visible
  confirmation state showing what was booked.

## Impact

- `ui/src/frontend/components/BookingForm.jsx` (pass a success callback into `StripeCheckout`,
  reuse/extend the existing `confirmed` state and rendering)
- `ui/src/frontend/components/StripeCheckout.jsx` (call the passed-in callback instead of only
  closing its own drawer)
