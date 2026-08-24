## Context

`ui/input.css` is compiled twice by webpack into two separate output bundles from the same
source: `index.css` (imported by `ui/src/index.tsx`, the admin panel entry, loaded normally in
the WordPress admin page's light DOM) and `frontend.css` (imported by
`ui/src/frontend/frontend.tsx`, the customer form entry, injected as a `<link>` *inside* the
Shadow DOM the form renders into — `frontend.tsx:16-19`). Both bundles contain the same
`:root { --sb-*: ...; }` token block and `#solo-booking .sb-input { ... }` rules. In the admin
context both selectors resolve correctly against the real page. Inside a shadow tree, neither
does: `:root` only ever matches the document root element, never a `ShadowRoot`, and a shadow
tree's own stylesheet cannot select an ancestor in the light DOM by ID — `:host` is the only
selector that reaches the shadow host from inside. See `proposal.md` for the resulting visible
bug (unstyled `<select>`, unresolved tokens).

## Goals / Non-Goals

**Goals:**
- Make the one shared `input.css` source work correctly when compiled into both an admin
  (light-DOM) bundle and a customer-form (shadow-DOM) bundle, without maintaining two divergent
  token files.
- Zero visual change in the admin panel.

**Non-Goals:**
- Not restructuring the token system (e.g. moving to CSS-in-JS or component-scoped styles) —
  this is a selector-scoping fix, not a design-system rework.
- Not changing which components use `.sb-input` vs. Tailwind/shadcn styling — that inconsistency
  is a separate, larger concern noted in the release audit and out of scope here.

## Decisions

**Decision: extend the existing selectors with `:host`, rather than duplicating the stylesheet
per context.** Change `:root { --sb-*: ...; }` to `:root, :host { --sb-*: ...; }`, and change
`#solo-booking .sb-input { ... }` (and its sibling rules for textarea/select/number/date/search
variants) to `#solo-booking .sb-input, :host .sb-input { ... }`. `:root` and `:host` are both
valid, side-by-side selectors in one rule; in the light-DOM/admin bundle, `:host` simply never
matches anything and is harmless, while `:root` does its normal job. Inside the shadow-DOM
bundle, `:host` matches the shadow host element (styling the shadow tree's root context and
enabling inheritance of the custom properties into the tree) while `:root` harmlessly matches
nothing. One source file, two valid compiled outputs, no build-time branching needed.
Alternative considered: keep `input.css` admin-only and give the frontend entry a separate,
duplicated token file — rejected, since the two would drift the moment either changes, silently
reintroducing exactly this kind of bug.

**Decision: leave the `#solo-booking .sb-input` clause in place alongside the new `:host
.sb-input` clause, rather than replacing it.** The comment at `input.css:110` explains the
original `#solo-booking` prefix exists to out-specificity WordPress admin core CSS — that
concern is real and unrelated to the shadow-DOM issue; removing it could reintroduce admin
styling bugs the prefix was added to prevent. The two clauses solve two different problems and
both are needed.

## Risks / Trade-offs

- [Risk] `:host` support requires a browser with Shadow DOM CSS support — already assumed by
  the existing (currently broken) Shadow DOM architecture, so this introduces no new browser
  support requirement. → No mitigation needed.
- [Risk] Manually re-checking every place a `--sb-*` token or `.sb-input` class is used inside
  the customer form, to confirm nothing else was silently relying on the broken state (e.g. code
  that added an inline fallback color to work around the missing token). → Mitigation: task list
  includes a full visual pass over the customer form, not just the reported `<select>`.
