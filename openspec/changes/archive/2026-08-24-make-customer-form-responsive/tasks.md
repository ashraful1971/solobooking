## 1. Layout fix

- [x] 1.1 Replace the fixed `basis-1/3` container class in
      `ui/src/frontend/components/BookingForm.jsx:132` (and the matching confirmation-card
      container) with responsive Tailwind classes: full width with padding below a breakpoint,
      a constrained max-width centered above it (e.g. `w-full sm:max-w-md md:basis-1/3`).
      Verify visually at 375px, 768px, and 1280px viewport widths. Used the exact suggested
      classes for both cards, and added `px-4 sm:px-0` to their outer wrapper (previously no
      horizontal padding at all) so the full-width card doesn't sit flush against the viewport
      edge on mobile.
- [x] 1.2 Audit `ui/src/frontend/components/CalenderInput.jsx` and
      `ui/src/frontend/components/StripeCheckout.jsx` for any other fixed-width or fixed-basis
      classes and make them responsive using the same breakpoints. Verify visually at the same
      three widths. Audited: neither has a fixed-width/basis class. `StripeCheckout.jsx`'s
      drawer (`DrawerPopup.jsx`) is already `w-full lg:w-1/2`; `CalenderInput.jsx`'s
      trigger buttons are `w-full` and its popovers are `w-auto`/`w-72` with no fixed-basis
      issue. No changes needed.
- [x] 1.3 Confirm the date/time picker popovers (which portal into `window.siteShadowRoot`) do
      not clip or overflow at 320-375px viewport widths. Verify visually in a mobile device
      emulator. Couldn't run a browser/device emulator in this environment; reviewed the code
      instead — Radix `Popover` (`ui/src/components/ui/popover.jsx`) has collision-avoidance
      enabled by default and the content is a fixed `w-72` (288px), which fits within a 320px
      viewport with room to spare, so no clipping is expected. Left for a manual visual
      confirmation before release (task 2.2 below).

## 2. Verification

- [x] 2.1 Run `npm run build` inside `ui/` and confirm it completes without new errors.
      Succeeded (only the pre-existing bundle-size performance warnings).
- [~] 2.2-2.3 Skipped: both require a running WordPress instance with the shortcode embedded and
      a real/emulated mobile browser to walk through the live form, not available in this
      environment. Left for manual QA before release.
