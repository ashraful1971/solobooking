# Visitor booking form

The customer-facing form (shortcode `[solo-booking]` and the Booking form block). It renders into a
closed shadow root with its own stylesheet (`build/frontend.css`), so the site theme and other
plugins cannot style it. Fonts are registered in document scope (`solo-booking-fonts`) under
plugin-only family names (`SoloInter`, `SoloCardo`).

## Folders

| Folder | Holds | Rules |
|---|---|---|
| `flow/` | Pure logic: the step reducer (`machine.ts`), slots, zones, billing, validation, `.ics`, reconciliation | No React, no fetch, no DOM. Every module has a Jest test. |
| `api/` | `client.ts` (REST calls, nonce refresh) and `queries.ts` (TanStack Query hooks + invalidation) | The only place that talks to the server. |
| `hooks/` | `useBookingFlow` (reducer + queries + submit/pay/redirect), `useStepFocus` | Glue between `flow/` and `api/`. |
| `views/` | One component per step (services, time, details, card, confirmation, manage) | Views don't fetch; they get data and callbacks from `useBookingFlow`. |
| `components/` | atoms / molecules / organisms | Presentational; never read `config` or call the API. |
| `designs/` | `coast`, `bloom`, `tempo`: shell, spec (`index.ts`) and scoped CSS | No business rules; a design only changes layout, copy headings and tokens. |
| `styles/` | Cascade layers `reset, base, components, designs`, tokens on `.app`, container queries | px only (the theme's root font size must not matter), logical properties only. |

## Styling rules

- Everything lives in `@layer`s inside the shadow root; `.container { all: initial }` stops inheritance
  from the page, and `:host` declarations are `!important` so a theme's `!important` rules on the
  mount lose (shadow-tree important beats page important).
- Size with `px`, never `rem`/`em` for layout; never set `direction` (RTL pages mirror through logical
  properties and `:dir(rtl)`).
- Breakpoints are container queries on `solo`, not media queries, because the theme decides how
  wide the form is.

## Adding a design

1. Add the id to `app/Constants/FormDesign` (PHP) and `FORM_DESIGNS` (`resources/js/lib/formDesigns.ts`).
2. Create `designs/<id>/<id>.css` scoped to `.app.<id>` inside `@layer designs`, and import it in
   `styles/index.css`.
3. Add a `DesignSpec` to `designs/index.ts` (shell, schedule `month|week`, headings, mark style, accent).
4. Extend the e2e loops (`customer-a11y`, `customer-theme-isolation`, `customer-mobile`) and the
   visual pairs/baselines.
