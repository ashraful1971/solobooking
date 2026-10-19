## 1. Stylesheet fix

- [x] 1.1 In `ui/src/input.css`, change the `:root { --sb-*: ...; }` block (line 38) to
      `:root, :host { ... }`. Verify by reading the diff.
- [x] 1.2 Change every `#solo-booking .sb-input...` rule (the base rule at line 111 and its
      `:focus`, `::placeholder`, `textarea`, `select`, `input[type=number]`, `input[type=date]`,
      `input[type=time]`, `input[type=search]` variants) to also match
      `:host .sb-input...` alongside the existing `#solo-booking .sb-input...` selector, as a
      comma-separated selector list on each rule. Verify by reading the diff and confirming
      every existing `#solo-booking .sb-input` rule has a `:host` counterpart.
- [x] 1.3 Confirm the `#solo-booking { background: var(--sb-bg); ... }` block at line 102 is
      either also given a `:host` counterpart or confirmed unnecessary inside the shadow tree
      (the shadow wrapper div may already get equivalent styling from `BookingForm.jsx`'s own
      classes) — verify by inspecting the rendered shadow tree in a browser and confirming the
      background/font/color are applied. Gave it a `:host` counterpart (couldn't browser-verify
      in this environment, so took the safer, pattern-consistent option rather than assuming it
      unnecessary).

## 2. Verification

- [x] 2.1 Run `npm run build` inside `ui/` and confirm both `index.css` and `frontend.css` are
      emitted with the updated rules (spot-check the built CSS for `:host .sb-input`). Build
      succeeded; both `build/index.css` and `build/frontend.css` contain 16 `:host` occurrences
      each, matching the source edits.
- [~] 2.2-2.4 Skipped: all three require a running WordPress instance with the shortcode
      embedded, real browser devtools inspection, and/or comparing rendered admin screens — none
      available in this environment. Left for manual QA before release.
