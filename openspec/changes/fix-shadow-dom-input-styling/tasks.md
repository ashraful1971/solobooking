## 1. Stylesheet fix

- [ ] 1.1 In `ui/src/input.css`, change the `:root { --sb-*: ...; }` block (line 38) to
      `:root, :host { ... }`. Verify by reading the diff.
- [ ] 1.2 Change every `#solo-booking .sb-input...` rule (the base rule at line 111 and its
      `:focus`, `::placeholder`, `textarea`, `select`, `input[type=number]`, `input[type=date]`,
      `input[type=time]`, `input[type=search]` variants) to also match
      `:host .sb-input...` alongside the existing `#solo-booking .sb-input...` selector, as a
      comma-separated selector list on each rule. Verify by reading the diff and confirming
      every existing `#solo-booking .sb-input` rule has a `:host` counterpart.
- [ ] 1.3 Confirm the `#solo-booking { background: var(--sb-bg); ... }` block at line 102 is
      either also given a `:host` counterpart or confirmed unnecessary inside the shadow tree
      (the shadow wrapper div may already get equivalent styling from `BookingForm.jsx`'s own
      classes) — verify by inspecting the rendered shadow tree in a browser and confirming the
      background/font/color are applied.

## 2. Verification

- [ ] 2.1 Run `npm run build` inside `ui/` and confirm both `index.css` and `frontend.css` are
      emitted with the updated rules (spot-check the built CSS for `:host .sb-input`).
- [ ] 2.2 Load a page with the `[solo-booking]` shortcode and, using browser devtools, inspect
      the shadow root directly — confirm the service `<select>` now renders with the intended
      border/padding/font, and that `getComputedStyle` on an element using a `--sb-*` token
      resolves to the token's intended value rather than an empty/initial value.
- [ ] 2.3 Do a full visual pass over the rest of the customer form (calendar/time picker, text
      inputs, payment method selector, submit button, confirmation screen) inside the shadow
      tree to confirm nothing else was silently depending on the broken token/class scoping.
- [ ] 2.4 Load the admin panel and visually compare every screen against a pre-change screenshot
      (or just careful visual review) to confirm zero regression from the `:host` additions.
