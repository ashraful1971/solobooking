## Why

The customer-facing booking form is deliberately rendered inside a Shadow DOM
(`ui/src/frontend/frontend.tsx:11`, host `<div id="solo-booking">`) for style isolation from
the host theme, with its compiled stylesheet injected as a `<link>` *inside* the shadow root
(`frontend.tsx:16-19`). The shared design-token stylesheet (`ui/src/input.css`), compiled into
that same `frontend.css`, defines every `--sb-*` color/spacing token under a plain `:root`
selector (`input.css:38`) and every shared input style under `#solo-booking .sb-input`
(`input.css:102,111`, explicitly commented "Scoped under #solo-booking to beat WP admin
specificity"). Both selectors are written for the admin panel's light-DOM context, where
`:root` matches the real page `<html>` and `#solo-booking` matches the container div in the
same tree. Neither works inside a shadow tree: `:root` never matches a `ShadowRoot`, and an ID
selector inside a shadow-scoped stylesheet cannot reach the host element by its light-DOM id
(`:host` is required for that). Concretely, this means the customer form's service `<select>`
(`ui/src/components/SelectInput.jsx:9`, `className="sb-input"`) renders as a raw, unstyled
browser control next to the Tailwind-styled shadcn inputs beside it — the first form field a
customer sees — and every `--sb-*` token referenced anywhere inside the shadow tree resolves to
nothing, since the rule that would define them never matches there either.

## What Changes

- The shared token and `.sb-input` rules in `input.css` are updated to also match inside a
  Shadow DOM (via `:host`), while continuing to work unchanged in the admin panel's light-DOM
  context — the same compiled stylesheet is loaded in both places today and must keep working
  in both.
- No visual change to the admin panel. The customer form's service dropdown (and anything else
  relying on `.sb-input` or an `--sb-*` token inside the shadow tree) picks up its intended
  styling for the first time.

## Capabilities

### New Capabilities
- `customer-booking-form`: (if not already introduced by a prior applied change) — adds the
  requirement that shared design tokens and input styling actually apply inside the Shadow DOM
  the form renders in.

## Impact

- `ui/src/input.css`
- No component code changes expected — this is a stylesheet-selector fix
