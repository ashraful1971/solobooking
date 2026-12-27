## Why

Coast V8 (`design-concepts/coast-v8/`) redesigns every admin screen on one shared visual system, and
the six page changes (C3–C11) cannot start until that system exists. The current admin styling
cannot carry it: it is 303 inline `style={{}}` attributes, `#solo-booking` / `!important` hacks
that fight WordPress admin CSS, a global Tailwind preflight and scrollbar rule, unlayered `:root`
tokens, dead rules that hide the WP menu, `system-ui` at WP's inherited 13px, no reduced-motion
handling, and a WP submenu highlight that never follows the hash route
(docs/redesign/V8-AUDIT.md §1, §11).

## What Changes

- **Design system** in `ui/src/design-system/`: primitive + semantic `--sb-*` tokens (colour,
  type, spacing, radius, shadow, z-index, motion, breakpoints) mapped into Tailwind v4 `@theme`;
  a scoped admin reset; a WP-style barrier so WP admin form/button styles no longer leak in;
  motion tokens and keyframes that honour `prefers-reduced-motion` and the owner's Reduce motion
  preference; coastal artwork assets (`tides.svg`, `shore.svg`, `coast.png` re-encoded to WebP +
  PNG fallback < 300 KB).
- **Bundled fonts** (Inter, Literata Medium, Cardo; SIL OFL 1.1 licences shipped) registered in
  document scope as `SoloInter`, `SoloLiterata`, `SoloCardo`, independent of the active theme.
- **Native WP shell**: the plugin keeps the WP admin bar, sidebar, folded and mobile menus. Dead
  `body.sb-app` rules, the global `::-webkit-scrollbar` rule and the 100vh root (permanent
  scrollbar) are removed. The WP submenu highlight and document title follow the in-app route.
  **BREAKING (visual)**: every admin screen adopts V8 type (Inter 14px), colours and geometry.
- **Atomic components** restyled/replaced to V8 in `ui/src/components/{atoms,molecules,organisms}`
  (button, icon button, badge, avatar, panel, page header with date/mark tile, filter tabs,
  search, switch, inputs, dialog, drawer, menu, popover, tooltip, toast, notice, empty / no
  results / error-retry / loading, pagination, coastal backdrop, layout-preferences menu). Shadcn
  wrappers in `components/ui` become the Radix layer underneath. A temporary legacy bridge
  restyles the `.sb-btn` / `.sb-input` / `.sb-card` classes so screens not yet redesigned keep
  working and look consistent.
- **Layout preferences** (sliders icon in each page header): Booking statistics and Section icons
  (dashboard), Coastal background and Reduce motion (all screens), stored per user in user meta,
  delivered in the localized admin config, saved via `POST solo-booking/v1/preferences`.
- **Visitor form**: stops importing the admin stylesheet; it gets its own CSS entry that imports
  the shared tokens and keeps its current look unchanged (the per-design restyle is C10).
- **Inline-style policy**: components and layout use tokens/utilities only; a lint rule forbids
  static `style` props there; page changes migrate their own screens.
- **Visual comparison harness** in `tests/visual/`: V8-equivalent fixture seeding, plugin vs
  concept screenshots at 1920×972, 1366×768, 1024×768, 820×1180, 390×844, side-by-side
  composites and a pixel-diff report (review aid), plus a small opt-in set of screenshot
  baselines for shared chrome and the unchanged visitor form.

## Non-goals

- Redesigning individual screen layouts (dashboard hero, agenda, calendar, services catalogue,
  bookings week, clients, payments, settings, onboarding) — C3–C11.
- The plugin top bar variant (D5), the concept's simulated WP shell (`shell.js`), sample clock and
  review switchers.
- Restyling the visitor form or its three designs (C10); block/shortcode design attributes (C11).
- Dark mode.

## Capabilities

### New Capabilities
- `admin-design-system`: how the admin app renders inside the native WP shell — style scoping in
  both directions, tokens, bundled fonts, workspace geometry and breakpoints, shared component
  look and interaction states, focus visibility, reduced motion, RTL, route-aware WP menu.
- `admin-layout-preferences`: per-user layout preferences (statistics, coastal background,
  section icons, reduce motion) — popover, persistence endpoint, failure handling.

### Modified Capabilities
- `customer-booking-form`: token requirement now names the shared design-system tokens; the
  "Admin panel styling is unaffected" requirement is replaced by "visitor form styling is
  independent of the admin stylesheet".
- `plugin-lifecycle`: uninstall also removes the layout-preferences user meta.
- `release-compliance`: bundled fonts ship with their licences and are credited in `readme.txt`.

## Impact

- **PHP**: `Hooks/Actions/EnqueueScriptsAdmin` (fonts stylesheet, `preferences` in the localized
  config, `admin_body_class` hook for the canvas colour), new `PreferenceController` +
  `LayoutPreferences` service, one admin route in `routes/api.php`, `Shortcodes/BookingForm`
  enqueues the fonts stylesheet, `uninstall.php` deletes the user meta. No migration, no table.
  Does not touch `classes/Core`, `classes/App/Models` or `classes/Support` (concurrent C2).
- **UI**: new `ui/src/design-system/`, `ui/src/layout/` (AppShell, PageLayout, preferences),
  `components/{atoms,molecules,organisms}` restyled/added, `input.css` replaced by
  `design-system/admin.css`, new `frontend/frontend.css` entry, webpack `fonts` entry + font /
  licence / image assets, ESLint inline-style rule. New deps: `@radix-ui/react-dialog`,
  `@radix-ui/react-tooltip`, `@radix-ui/react-dropdown-menu`; removed: `vaul` and the unused `components/ui/drawer.tsx`.
- **Tests**: PHP integration for the preferences endpoint and uninstall; Jest for pure helpers
  (route→menu mapping, preference merge, motion resolution); Playwright e2e for shell/scoping,
  fonts, focus, reduced motion, preferences, RTL; `tests/visual/` harness and baselines. Existing
  e2e selectors updated only where restyled components changed their accessible names/roles.
- **Release**: `build/fonts/*` + licences ship; `readme.txt` credits fonts; uninstall cleans meta.
- **V8 references**: `style.css`, `motion.css`, `admin.css` (states/notices/toast/skeleton),
  `services.css` (filters, search, switch, fields), `payments.css` (badges, menus),
  `bookings.css` (paging, dialogs), `shell.js` / `motion.js` (preferences, calm motion — behaviour
  only), `assets/`; PNG checkpoints `dashboard.png`, `services.png`, `bookings.png`,
  `clients.png`, `payments.png`, `settings.png`, `loading.png`, `retry-load.png`,
  `save-failed.png`, `empty-bookings.png`.
