## Context

See proposal.md (Why). Current state that shapes the approach:

- The admin app mounts in `<div id="solo-booking">` (printed by `Menus/Root`) inside
  `#wpbody-content`; WP admin bar and sidebar are already visible (the `body.sb-app` rules that
  would hide them are dead). `#wpcontent` adds `padding-left: 20px` (10px at ≤782px).
- `ui/src/input.css` is imported by **both** the admin and the visitor bundle. It pulls the full
  Tailwind (global preflight), declares tokens on `:root, :host`, a global scrollbar rule, and
  legacy classes (`.sb-btn*`, `.sb-input`, `.sb-card`, `.sb-page*`, `.sb-table*`, `.sb-grid-*`).
- Layered CSS always loses to unlayered CSS. WP admin CSS (`forms.css`, `common.css`) is
  unlayered, so every Tailwind utility loses to e.g. `input[type=text]` — the reason for today's
  inline styles and `!important`.
- Radix portals (AlertDialog, Popover, Select) render into `document.body`, outside the app root.
- Features use `.sb-input` (39×), `.sb-btn*` (~45×), and 303 inline `style={{}}`.
- Concurrent change C2 (`eloquent-query-layer`) owns `classes/Core`, `classes/App/Models`,
  `classes/Support/{Period,Series}.php`; C1 touches none of them.

## Goals / Non-Goals

**Goals:** one token source for admin and visitor; admin CSS that neither leaks out into WP chrome
nor lets WP admin styles in, without `!important`; V8 look for all shared components so existing
screens adopt it without per-screen rewrites; a component vocabulary C3–C11 build on; a repeatable
plugin-vs-V8 visual comparison.

**Non-Goals:** per-screen layouts; visitor restyle; dark mode; container-query-based admin
layout (see D5).

## Decisions

### D1. CSS architecture: cascade layers + scoped reset + revert-layer barrier

Admin stylesheet `design-system/admin.css` (the only CSS the admin entry imports):

```css
@layer theme, base, components, utilities;
@import "tailwindcss/theme.css" layer(theme);   /* no global preflight */
@import "./tokens.css";                          /* @layer theme */
@import "./reset.css";                           /* @layer base, scoped */
@import "./motion.css";                          /* @layer base + utilities */
@import "./legacy.css";                          /* @layer components, temporary */
@layer utilities { :where(#solo-booking, #solo-booking-portal) { @tailwind utilities; } }
@import "./barrier.css";                         /* UNLAYERED, last */
```

- **Scope** = `:where(#solo-booking, #solo-booking-portal)`; the portal host is a body-level div
  with the same scoping (see D4). Utilities nested under `:where()` keep their (0,1,0)
  specificity but only match inside the scope, so our `.hidden`, `.fixed`, `.block` can never hit
  WP chrome or third-party notices on the page. (Verified: Tailwind 4.2 emits nested utilities
  under the scope selector; native CSS nesting — WP's supported browsers all have it.)
- **Reset** = our own ~40-line scoped preflight (`:where(scope) :where(*, ::before, ::after)`
  box-sizing/margin/border, form controls inherit font, `img, svg` block, button appearance,
  list reset). Tailwind's preflight is not imported anywhere in the admin bundle.
- **Barrier** (the only unlayered rule we ship):
  `:is(#solo-booking, #solo-booking-portal) :is(*, ::before, ::after, ::placeholder) { all: revert-layer; }`
  Unlayered, specificity (1,0,1) — it beats WP's unlayered selectors (all id-less for these
  elements) and `revert-layer` hands each property back to our layers (or the UA default).
  Verified in Chromium: an `input[type=text]` inside the scope ignores WP-style padding/border/
  shadow and takes our layered values; outside the scope WP styles still apply; SVG presentation
  attributes, `hidden`, `<img width>` and inline `style` keep working.
- Consequence/rule: **every CSS the admin bundle ships must be layered** (third-party CSS is
  imported with `layer(components)`); unlayered rules inside the scope are neutralised.
- **Out-leak guard**: no selector outside the scope except `@font-face` (fonts entry), the
  `:root` token block (custom properties only, `--sb-*` and Tailwind `--color-*` etc. — inert),
  and `body.sb-admin-screen { background-color: var(--sb-color-canvas) }` (D3).

*Rejected:* Tailwind `important` flag (all utilities `!important`: blocks inline dynamic
values, escalates every future override); Tailwind `prefix(sb)` (CLAUDE.md decision "no prefix";
also does not stop WP leaking in); `#solo-booking`-boosted utilities via PostCSS
(specificity arms race with WP id selectors, still needs `!important` for `forms.css`);
iframe/shadow root for the admin app (breaks WP admin integration, notices, media modals).

### D2. Tokens: primitive → semantic → Tailwind `@theme inline`

`design-system/tokens.css` (shared by admin and visitor) declares on `:root, :host`:

- **Primitives** (`--sb-palette-*`): ink `#202925`, slate-500 `#68716d`, line `#e8e9e6`,
  green-700 `#176655`, green-900 `#183f37`, green-800 `#214c43`, green-hover `#255b4f`,
  focus `#217561`, canvas `#f6f6f3`, white, orange-600 `#d8562d`, coral-400 `#ee8057`,
  coral-500 `#df653c`, sand-100 `#fcf4e7`, mint-50 `#eaf6f0`, mint-700 `#247158`,
  mint-dot `#40a47e`, amber-50 `#fff2dc`, amber-700 `#955519`, amber-dot `#e79d33`,
  violet-50 `#f2effb`, violet-700 `#725696`, violet-dot `#a18acc`, red-50 `#fcf0ee`,
  red-700 `#a14a42`, red-dot `#d77062`, toast `#203a34`, toast-bad `#894425`, avatar pairs
  lilac/aqua/rose/honey (`style.css` `.lilac` …), notice-info `#eff6ef`/`#39584c`,
  notice-warn `#fff2e4`/`#85431d`.
- **Semantic** (`--sb-color-*`, what components use): `text`, `text-muted`, `text-faint`,
  `canvas`, `surface`, `surface-raised`, `surface-hover` (`#f3f7f4`), `surface-heading`
  (gradient pair), `border`, `border-strong` (`#dedfdb`), `border-field` (`#d8ddd8`), `outline`
  (`#2a302414`), `accent` (green), `primary` / `primary-hover` / `primary-text`, `focus`,
  `tone-{success,warning,info,danger,neutral}-{bg,fg,dot}`, `toast-{bg,bg-error,icon}`,
  `notice-{info,warning}-{bg,fg}`, `date-tile-band-{from,to}`, `backdrop`.
- **Type**: `--sb-font-sans: "SoloInter", Inter, system-ui, sans-serif`;
  `--sb-font-editorial: "SoloLiterata", Georgia, serif`; `--sb-font-display: "SoloCardo", serif`
  (visitor); sizes `--sb-text-{xs 11.5, sm 12.5, body 13.5, base 14, lg 16, xl 17, 2xl 25,
  editorial 31}px`, weights (variable Inter: 470/540/595/630/640), `--sb-tracking-base -0.014em`,
  `--sb-tracking-tight -0.045em`.
- **Space/shape**: `--sb-gutter 22px`, `--sb-inset 26px`, `--sb-panel-top 23px`,
  `--sb-heading-height 61px`, `--sb-workspace-max 1350px`, `--sb-workspace-margin 44px`,
  radii `--sb-radius-{xs 7, sm 8, field 9, control 10, popover 13, dialog 16, panel 18}px`.
  Density tokens are re-declared under `@media (max-width:1350px)`, `(max-width:1200px)`,
  `(max-width:782px)` and `(max-height:840px)` exactly as `style.css` does — components never
  repeat the media queries for density.
- **Elevation**: `--sb-shadow-{control,panel,popover,dialog,toast}` from `style.css`.
- **Z-index**: `--sb-z-popover 20`, `--sb-z-overlay 100000` (above WP admin bar 99999),
  `--sb-z-toast 100001`.
- **Motion**: `--sb-duration-{fast 140ms, base 160ms, medium 200ms, slow 240ms, bar 280ms}`,
  `--sb-ease-out: ease-out`, `--sb-ease-emphasis: cubic-bezier(.22,.72,.25,1)`,
  `--sb-ease-spring: cubic-bezier(.25,.75,.35,1.25)`.

`@theme inline` maps semantic tokens to Tailwind names (`--color-ink`, `--color-muted`,
`--color-surface`, `--color-primary`, `--font-sans`, `--font-editorial`, `--radius-panel`, …), so
components write `bg-surface text-ink rounded-panel` and a design/theme overrides **semantic**
`--sb-*` values at runtime (`inline` keeps utilities pointing at the variables). Tailwind's default
palette stays available (visitor form still uses `zinc-*` until C10). C10 overrides semantic
tokens per visitor design under `[data-sb-design=…]`.

*Rejected:* tokens only in Tailwind `@theme` (not consumable by plain CSS in the shadow root);
renaming the old `--sb-*` tokens in place (they are warm-orange; mixing meanings).

### D3. Native WP shell geometry

- `layout/AppShell` renders, inside `#solo-booking`: `CoastalBackdrop` (absolute, `z-index:0`,
  `aria-hidden`), then `<main class="sb-workspace">` (`position:relative; z-index:1`).
- Root bleeds to the content edge with `margin-inline-start: -20px` (≤782: `-10px`) so the
  workspace width equals V8's `#coast` (viewport − sidebar); workspace `width:
  calc(100% - 2 * var(--sb-workspace-margin)); max-width: 1350px; margin-inline: auto;
  padding-block: clamp(32px, 5vh, 60px)`.
- Root `min-height: calc(100vh - var(--wp-admin--admin-bar--height, 32px) - 65px)` (65px =
  `#wpbody-content` bottom padding) → no permanent scrollbar on short pages.
- `admin_body_class` adds `sb-admin-screen` on plugin screens only; one rule paints the body
  canvas `#f6f6f3` (V8 sets `html, body.wp-admin` background). WP footer and admin notices stay
  native (notices render above the workspace, as WP prints them before the page callback).
- Folded (`.folded`) and auto-folded menus need no plugin CSS: WP moves `#wpcontent`.

### D4. Portals and layering

`index.tsx` creates `<div id="solo-booking-portal">` as a `body` child and a `PortalContainer`
context; every Radix wrapper in `components/ui` passes it as `container`. Overlays use
`--sb-z-overlay`, so dialogs/drawers dim the WP admin bar and sidebar like V8's top-layer
`<dialog>`. *Rejected:* portal inside `#solo-booking` (any stacking context in the workspace
would trap overlays under WP chrome); native `<dialog>` (Radix already gives focus trap/return
and we already depend on it).

### D5. Breakpoints: viewport media queries matching V8

V8 is authored with viewport `max-width` queries and the PNG checkpoints are taken that way, so
we keep viewport queries (comparisons line up; folded menu simply has more room, as in the
concept). Named in `@theme` as `--breakpoint-*` = V8 value + 1px so Tailwind `max-*` variants
equal V8's `max-width`:

| Token | Tailwind variant | V8 query | Meaning |
|---|---|---|---|
| `--breakpoint-phone: 601px` | `max-phone:` | `max-width:600px` | phone |
| `--breakpoint-wp: 783px` | `max-wp:` | `max-width:782px` | WP mobile admin |
| `--breakpoint-tablet: 1001px` | `max-tablet:` / `tablet:` | `max-width:1000px` / `min-width:1001px` | single column |
| `--breakpoint-laptop: 1201px` | `max-laptop:` | `max-width:1200px` | compact columns |
| `--breakpoint-desktop: 1351px` | `max-desktop:` | `max-width:1350px` | tighter margins |

Plus `@custom-variant short (@media (max-height: 840px))`. Page-specific V8 breakpoints (1250,
1100, 870, 760, 630, 530, 395, 375) stay local to their page change as arbitrary variants
(`max-[1251px]:`) — registered only if two screens share them. Existing Tailwind `sm/md/lg`
remain for untouched screens. *Rejected:* container queries on the workspace (more correct for
the folded menu but diverges from every V8 checkpoint; revisit in C12 if needed).

### D6. Fonts

Source files live in `ui/src/design-system/fonts/` (Inter variable 100–900 and Cardo from
`design-concepts/coast-v8/assets/fonts/`, Literata 72pt Medium from Twenty Twenty-Five), each with
an OFL licence text (Literata: "Copyright 2017 The Literata Project Authors" + OFL 1.1). A webpack
CSS-only entry `fonts` (`design-system/fonts.css`, `@font-face` for `SoloInter`, `SoloLiterata`
(500), `SoloCardo`, `font-display: swap`) emits `build/fonts.css` + hashed `build/fonts/*.woff2`;
`CopyWebpackPlugin` copies the licence files to `build/fonts/`. PHP enqueues `solo-booking-fonts`
on plugin admin screens and wherever the booking form renders (shadow roots ignore `@font-face`,
document-scope faces apply inside them). Unique family names mean a theme's own "Inter" can neither
replace nor be replaced by ours. *Rejected:* `assets/fonts/` at plugin root — `/assets` is excluded
from the release by `.distignore` (legacy dead CSS lives there) and fonts would not be
cache-busted; Google Fonts CDN — third-party request, privacy.

### D7. Motion and reduced motion

`design-system/motion.css` holds the shared keyframes (`sb-enter`, `sb-appear`, `sb-grow-bar`,
`sb-ink-check`, `sb-pulse`, `sb-shimmer`, `sb-spin`) and one kill switch:

```css
@media (prefers-reduced-motion: reduce) { :where(scope) *, … ::before, ::after { animation: none !important; transition: none !important; } }
:where([data-sb-motion=reduce]) *, … { same }
```

(`!important` here is deliberate and the only one: it must beat component inline animation
styles.) `AppShell` sets `data-sb-motion="reduce"` on `#solo-booking` and the portal host when
the preference is on. `useReducedMotion()` = OS media query OR preference — every JS animation
(WAAPI, count-up, step-through) checks it. Spinners/skeletons fall back to a static state.

*Refinement of the brief:* the preference is a boolean **Reduce motion** (V8's checkbox), not
normal/reduced/system. A "normal" that overrode the OS setting would be an accessibility
regression; one that did not is identical to "system".

### D8. Components: atomic, presentational, token-styled

- `components/atoms|molecules|organisms`: no data fetching, no `soloBooking` globals, typed
  props, `className` passthrough merged with `cn()`. Variants via `class-variance-authority`
  (already a dependency).
- `components/ui` (shadcn) stays the Radix layer; atoms/organisms wrap it. Superseded wrappers are
  replaced in place, not duplicated (`ui/button` → `atoms/Button`).
- Connected app chrome lives in `ui/src/layout/` (atomic "template" level): `AppShell`,
  `PageLayout` (PageHeader + connected preferences menu), `preferences/{api.ts,context.tsx}`,
  `useWpMenuSync`.
- **Inline-style policy**: `react/forbid-dom-props` (`style`) errors in `src/components/**` and
  `src/layout/**`; a dynamic value is passed as a CSS custom property behind an
  `eslint-disable-next-line … -- dynamic` comment. Features keep their inline styles until their
  page change rewrites them; new feature code follows the same rule.
- **Logical properties only** (`ms-*/me-*/ps-*/pe-*/start-*/end-*`, `margin-inline`,
  `inset-inline`) and directional icons mirror under `[dir=rtl]`; `direction` is never set.
- **Legacy bridge** `design-system/legacy.css` (layer components) restyles `.sb-btn*`,
  `.sb-input`, `.sb-card`, `.sb-page`, `.sb-page-header`, `.sb-table*`, `.sb-grid-*`,
  `.sb-settings-*`, `.sb-search*` to V8 tokens (no `!important`, no id selectors). Each page change
  removes its usages; C12 deletes the file (check: `grep -r "sb-btn\|sb-input" ui/src` empty).

### D9. Layout preferences

- Storage: user meta `sb_layout_preferences` (array). Shape and defaults:
  `{ statistics: true, coastal: true, section_icons: true, reduce_motion: false }`.
  *Refinement:* `section_icons` is included because V8's dashboard popover shows it; it is one
  root attribute (`data-sb-icons=off`) consumed by `SectionHeading`.
- Server: `App/Services/LayoutPreferences` (`forUser(int): array`, `update(int, array): array` —
  merges known keys over defaults, drops unknown), thin `App/Http/Controllers/PreferenceController`
  validating booleans, route under the existing `AuthMiddleware` group.
- Delivery: `soloBooking.preferences` in the localized admin config (no GET round-trip, no flash).
- UI: `useLayoutPreferences()` reads the context seeded from config; `useSavePreference()` updates
  optimistically, POSTs, reverts and shows an error toast on failure. Rows per screen are declared
  by `PageLayout` (`preferenceRows`): dashboard = statistics, coastal, section_icons, reduce_motion
  (title "Dashboard layout"); other screens = coastal, reduce_motion ("Page layout").
- *Rejected:* `localStorage` (per-browser, owner expects it to follow them); site option (wrong
  scope — per user).

### D10. Route-aware WP menu and title

`useWpMenuSync(pathname)` (pure mapping `routeToSubmenuHref()` unit-tested) toggles WP's
`current` class and `aria-current="page"` on the matching `#toplevel_page_solo-booking .wp-submenu`
item, and sets `document.title` to `"<Screen> ‹ Solo Booking ‹ <original suffix>"`. It touches only
those attributes on WP's own nodes. Legacy `#/options` maps to Settings.

### D11. Visitor bundle separation

`frontend.tsx` imports `./frontend.css` only: `@import "tailwindcss"` (full Tailwind inside the
shadow root, where preflight is harmless), `../design-system/tokens.css`, the existing `:host`
`@property` fallbacks, and the two `:host` rules it inherited from `input.css` (font-family
system stack, colour). Visual output stays the same (baseline-verified). `input.css` is deleted.

### D12. Visual comparison harness (review aid) + regression baselines

`tests/visual/` (own `playwright.visual.config.ts`, not part of `npm run e2e`):

1. **Fixture** `tests/visual/fixtures/v8-seed.php` via WP-CLI `eval-file` (same pattern as
   `tests/e2e/fixtures/reset.php`): business "Bennett Design Studio", owner "Maya Bennett", bio,
   USD, cash + card flags as V8, Mon–Fri 9:00–17:00, the five `catalog.js` services (duration,
   price, buffer, deposit, active) and the twenty `schedule.js` bookings with statuses/payments;
   concept day 16 = business-local today, offsets ±n days, same wall times.
2. **Clock alignment** (no product code): the server's "now" cannot be frozen, so the fixture
   sets `business_timezone` to the first zone from a fixed list of DST-free whole-hour IANA zones
   in which the current local time is between 07:00 and 09:00; the browser runs in that zone with
   `page.clock.install()` at today 09:15 local. Every V8 booking today (09:30+) is then "upcoming"
   for the server too, and countdowns read as in V8. The settings screen shows that zone instead
   of New York (listed deviation of the harness).
3. **Capture**: for each pair in `tests/visual/pairs.ts` (route ↔ concept URL, optional setup
   action such as opening a dialog) and each viewport (1920×972, 1366×768, 1024×768, 820×1180,
   390×844), screenshot both with animations disabled and fonts loaded.
4. **Report**: composites and diffs are produced in the browser (canvas) — no new npm
   dependencies: left V8, middle plugin, right diff heat-map; `report.html` + `report.json`
   (`{ pair, viewport, diffPercent }`) in `tests/visual/.output/` (gitignored). Never fails the run.
5. **Baselines** (`toHaveScreenshot`, chromium-linux, `maxDiffPixelRatio 0.01`): element shots of
   shared chrome on the seeded site — page header (+ preferences menu open), a dialog, a toast,
   focused button and the **visitor form** (proves D11 changed nothing). Opt-in
   `npm run visual:regress`; baselines updated deliberately (`--update-snapshots`) when a change
   alters shared chrome. *Rejected:* a component-gallery route (extra product surface shipped to
   users); making V8 diffs a pass/fail gate (page layouts differ until C3–C11 land).

## API contract changes

- **New** `POST /wp-json/solo-booking/v1/preferences` (admin, `manage_options`, REST nonce).
  Request JSON: any subset of `statistics`, `coastal`, `section_icons`, `reduce_motion` (booleans).
  Response 200: the full preference object. 422 when a provided key is not boolean; unknown keys
  ignored.
- **Changed** localized admin config `soloBooking`: adds `preferences` (object above);
  nothing else.
- No change to existing endpoints.

## Component inventory

Names are stable; C3–C11 import these. "Replaces" = removed/renamed in C1 with call sites updated.

| Component | Layer | V8 source | Replaces | Props sketch |
|---|---|---|---|---|
| `Icon` | atom | `data-icon` set (shell.js icons) | `atoms/Icon` (extended) | `name, size?, className?` (adds sliders, link, list, bell, play, eye, search, chevrons; mirrored set for RTL) |
| `Button` | atom | `#coast button`, `.primary`, `.plain`, `.mini`, `.next button` | `ui/button`, `.sb-btn*` | `variant: 'primary'\|'secondary'\|'plain'\|'danger'`, `size: 'md'(38)\|'sm'(35)\|'xs'(29)`, `icon?, trailingIcon?, loading?, asChild?` |
| `IconButton` | atom | `.icon`, `.switcher`, `.page-tools button:last-child` | `.sb-icon-btn` | `label` (required → aria-label + Tooltip), `icon, variant: 'outline'\|'ghost', size, pressed?` |
| `Badge` | atom | `.badge`, `.green`, `.amber`, `.returned`, `.failed` | `atoms/Badge` (status logic moves out) | `tone: 'success'\|'warning'\|'info'\|'danger'\|'neutral', dot?=true, children` |
| `CountBadge` | atom | `.counter` | — | `count` |
| `Avatar` | atom | `.av` + `.lilac/.aqua/.mist/.rose/.honey` | `atoms/Avatar` | `name, tone?` (else stable from `seed`), `seed?, size: 'md'(37)\|'sm'` |
| `DateTile` | atom | `.paper` (weekday band + day) | — | `date: Date` (Intl, locale) |
| `PageMark` | atom | `.paper.service-mark` SVGs | — | `name: 'services'\|'clients'\|'payments'\|'settings'` |
| `Panel` | atom | `.panel`, `.next` (warm) | `.sb-card`, `.sb-settings-panel` | `as?, tone: 'default'\|'warm', padded?=true, className` |
| `Switch` | atom | `[role=switch]`, `#settings input` | `atoms/Toggle`, `ui/switch` | `checked, onCheckedChange, label, labelHidden?, size: 'md'\|'sm', disabled?` |
| `Input`, `Textarea`, `Select` | atom | `.field :is(input,textarea,select)` | `.sb-input`, `ui/input`, `ui/textarea` | native props + `invalid?`; `Select` = styled native select with chevron |
| `Kbd` | atom | `.key-hint kbd` | — | `children` |
| `Spinner` | atom | — (token-styled) | `atoms/Spinner` | `size?, label?` |
| `Skeleton` | atom | `.wash`, `.wash.disk/.art/.heading/.short` | `atoms/Skeleton` | `shape: 'line'\|'disk'\|'art'\|'heading', width?` |
| `CoastalBackdrop` | atom | `#coast:before/:after`, `tides.svg`, `shore.svg` | — | `visible` |
| `Tooltip` | molecule | `#detail-tip`, `title=` | — | `content, side?, children` (hover + focus, Esc) |
| `FormField` | molecule | `.field`, `.field > span`, `.inline-problem` | `molecules/FormField` (restyled) | `label, hint?, error?, required?, children` (ids/aria wired) |
| `SearchField` | molecule | `.search` | `.sb-search`, `.sb-search-box` | `value, onChange, label, placeholder?` |
| `FilterTabs` | molecule | `.filters` (aria-pressed, underline) | `molecules/TabBar` | `label, items: {value,label,count?}[], value, onChange` |
| `SectionHeading` | molecule | `.section-heading`, `.pending/.resolved .section-heading` | `molecules/SectionHeader` | `title, icon?, count?, tone: 'default'\|'attention'\|'resolved', actions?, as?` |
| `StatusBadge` | molecule | `.badge` per status | old `Badge status=` | `status` (booking/payment/service status → tone + translated label) |
| `Notice` | molecule | `.inline-problem`, `.setup-return`, `#setup-warning`, `.page-problem` | inline notices | `tone: 'info'\|'warning'\|'danger', children, action?, live?: 'polite'\|'assertive'` |
| `CopyField` | molecule | `.copy-band` | — | `value, label, copyLabel?, onCopied?` (clipboard → copied state; failure → selects text + hint) |
| `Pagination` | molecule | `#paging`, `#page-count`, `#page-no` | `molecules/Pagination` (restyled) | `page, lastPage, total?, perPage?, onChange` |
| `Menu` | molecule | `#ranges`, `#period-menu`, `.more` | — | `trigger, items: {label, onSelect, checked?, tone?}[], label` |
| `EmptyState` / `NoResults` / `ErrorState` / `LoadingState` | molecule | `.empty`, `.quiet-art .coast-mark`, `retry-load.png`, `.loading-note` + `.skeleton` | `molecules/StateViews` (restyled, `NoResults`, `LoadingState` added) | `EmptyState{icon,title,description,action?}`, `NoResults{onClear}`, `ErrorState{message?,onRetry}`, `LoadingState{label,children(skeleton)}` |
| `PageHeader` | organism | `header`, `.paper`, `h1`, `#summary`, `.actions` | `molecules/PageHeader` | `title, tile: ReactNode, summary?, actions?, tools?` (summary `aria-live=polite`) |
| `LayoutPreferencesMenu` | organism | `.preferences`, `.switcher`, `#settings` | — | `title, rows: {key,label,checked}[], onChange(key,value), busy?` |
| `Dialog` | organism | `#coast dialog`, `::backdrop` | — (new; Radix Dialog) | `open, onOpenChange, title, description?, size: 'sm'(410)\|'md'(530)\|'lg'(695), footer?, children` |
| `ConfirmDialog` | organism | confirm dialogs (`save-failed.png`, delete/discard) | `molecules/ConfirmDialog` | `title, description, confirmLabel, tone: 'default'\|'danger', onConfirm, busy?, children(trigger)` |
| `Drawer` | organism | — (plugin pattern, V8 tokens) | `molecules/SideDrawer` | `open, onOpenChange, title, actions?, children`; full width ≤782 |
| `Toaster` / `useToast` | organism | `#toast`, `.bad-news` | `ui/toast` restyled; API kept | `toast({ title, variant: 'default'\|'destructive' })` |
| `DataTable` / `DataRow` | organism | `.labels`, row grids, hover reach | `molecules/DataTable` (restyled) | unchanged props |
| `AppShell` | layout | `#coast`, `.workspace` | `layout/AppLayout` | `children` (connected: prefs, portal, menu sync) |
| `PageLayout` | layout | page `header` + workspace | per-screen header markup | `title, tile, summary?, actions?, preferenceRows, children` |

Kept but not restyled in C1 (screen-specific, replaced by their page change): `StatCard`,
`Sparkline` (C3), `SaveRow` (C9, only its Button changes). `ui/calendar`, `ui/select`,
`ui/popover`, `ui/alert-dialog` stay as Radix layer, restyled through tokens.

## Risks / Trade-offs

- [WP `!important` admin rules beat the barrier] → none target generic controls today; the e2e
  no-leak test asserts computed styles of each control type inside the root with WP `forms.css`
  loaded.
- [A future dependency ships unlayered CSS and gets neutralised] → documented rule; import with
  `layer()`; e2e scoping test catches visual breakage.
- [CSS nesting in output] → supported by every browser WP 6.x/7.x supports; Lightning CSS can
  lower it later if needed.
- [Legacy bridge keeps old classes alive] → explicit removal in each page change + C12 grep check.
- [Fonts add ~520 KB (Inter 327, Cardo 146, Literata ~50) first load] → `swap`, long-cache hashed
  files, admin only loads on plugin screens; subsetting tracked for C12.
- [Viewport breakpoints ignore folded menu width] → matches V8; revisit in C12.
- [Harness timezone trick changes a visible setting] → only on the disposable visual site; noted.

## Migration Plan

Front-end only plus one additive endpoint and user meta — no schema migration. Rollback = revert
the change; leftover `sb_layout_preferences` meta is harmless and removed on uninstall.

## Known deviations from V8

- Root is the native WP `#wpbody-content`; WP footer and admin notices remain visible.
- Plugin top bar preference not offered (D5 of the roadmap).
- Reduce motion follows the OS setting even when the preference is off (V8 does the same; no
  "force motion" option).
- Touch targets stay ≥ 40px at ≤782px (existing `admin-responsive` rule) where V8 phone controls
  are 35–38px.
- Booking details/new booking remain drawers until C6 switches to `Dialog` (D6 of the roadmap).
- Concept `#detail-tip` hover-only chart tips become keyboard-accessible `Tooltip`s.

Found during implementation (8.5 comparison, `tests/visual/.output/compare/`):

- Page bodies differ by design until C3–C11 (diff 6–30% per screen, 47–70% for the New booking
  state, which is still a drawer); the shared chrome (date tile/page mark, title, actions,
  preferences popover, panels, buttons, fields, switches) lines up with V8 at every breakpoint.
- Header summaries (`#summary`) are empty until each page change supplies them.
- At ≤782px the workspace's top padding follows `--sb-workspace-pad-block` (≈42px at 844 high)
  where the concept sits ~20px higher.
- The visual site's settings show an `Etc/GMT±N` time zone (harness clock trick, D12).
- `PortalContainer` is a plain helper (`lib/portal.ts`: `portalContainer()`), not a React context:
  the host is a fixed body-level node, so a context added nothing.
- `Menu` has no consumer in C1; its arrow-key behaviour (5.8) comes from Radix and is e2e-tested
  by the first page that uses it (C3 period menu). Pagination focus rings are covered there too
  (the fixture has one page of bookings).
- Mid-panel settings sub-headings (Reminders, Cancellations, Email content) use `SectionHeading`
  with a top border until C9 splits them into their own panels.
- `StatCard`/`Sparkline` moved to `features/dashboard/components/` (dashboard-only, rewritten by C3).
