## 1. Layout fix

- [ ] 1.1 Replace the fixed `basis-1/3` container class in
      `ui/src/frontend/components/BookingForm.jsx:132` (and the matching confirmation-card
      container) with responsive Tailwind classes: full width with padding below a breakpoint,
      a constrained max-width centered above it (e.g. `w-full sm:max-w-md md:basis-1/3`).
      Verify visually at 375px, 768px, and 1280px viewport widths.
- [ ] 1.2 Audit `ui/src/frontend/components/CalenderInput.jsx` and
      `ui/src/frontend/components/StripeCheckout.jsx` for any other fixed-width or fixed-basis
      classes and make them responsive using the same breakpoints. Verify visually at the same
      three widths.
- [ ] 1.3 Confirm the date/time picker popovers (which portal into `window.siteShadowRoot`) do
      not clip or overflow at 320-375px viewport widths. Verify visually in a mobile device
      emulator.

## 2. Verification

- [ ] 2.1 Run `npm run build` inside `ui/` and confirm it completes without new errors.
- [ ] 2.2 Manually load a page with the `[solo-booking]` shortcode in a mobile viewport
      emulator (or a real device) and complete a full booking end to end — service selection,
      date/time, contact fields, payment method, confirmation — confirming nothing is clipped,
      overlapping, or requires horizontal scrolling at any step.
- [ ] 2.3 Manually repeat the same walkthrough at a desktop viewport width and confirm the
      layout is visually unchanged from before this change.
