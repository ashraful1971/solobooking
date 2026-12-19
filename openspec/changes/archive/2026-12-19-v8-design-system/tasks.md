## 0. Baselines before changing anything

- [x] 0.1 Add `playwright.visual.config.ts` + `tests/visual/regression.spec.ts` with a visitor-form baseline at 1366×768 and 390×844; run `npx playwright test -c playwright.visual.config.ts --update-snapshots` on the current code and commit the PNGs → verify: rerun passes with no diff
- [x] 0.2 Record the current e2e state: `npm run e2e` green (note any pre-existing failure in this file)

## 1. Backend (PHP)

- [x] 1.1 `App/Services/LayoutPreferences`: defaults, `forUser(int)`, `update(int, array)` merging known boolean keys into `sb_layout_preferences` user meta → verify: integration test 4.1
- [x] 1.2 `App/Http/Controllers/PreferenceController::update` (validates booleans → 422, delegates to the service) and `Route::post('/preferences', …)` inside the `AuthMiddleware` group in `routes/api.php` → verify: integration test 4.1
- [x] 1.3 `EnqueueScriptsAdmin`: add `preferences` to the localized `soloBooking` config; register + enqueue `solo-booking-fonts` (`build/fonts.css`) on plugin screens; enqueue the new admin CSS handle unchanged → verify: page source shows both styles only on `page=solo-booking`
- [x] 1.4 `admin_body_class` hook (new `Hooks/Filters` subscriber or in the enqueue hook) adding `sb-admin-screen` on plugin screens only → verify: body class present on plugin screen, absent on Posts
- [x] 1.5 `Shortcodes/BookingForm` (and block render path) enqueue `solo-booking-fonts` → verify: fonts.css requested on a page with the form
- [x] 1.6 `uninstall.php`: `delete_metadata( 'user', 0, 'sb_layout_preferences', '', true )` → verify: integration test 4.2
- [x] 1.7 `composer lint` clean (PHP 7.4 compat)

## 2. Design system foundation (UI)

- [x] 2.1 Copy fonts to `ui/src/design-system/fonts/` (Inter.woff2, Cardo.woff2 from the concept; Literata72pt-Medium.woff2 from Twenty Twenty-Five) with `Inter-LICENSE.txt`, `Cardo-LICENSE.txt`, new `Literata-LICENSE.txt` (copyright line + OFL 1.1 text) → verify: files present, licences complete
- [x] 2.2 `design-system/fonts.css` (`SoloInter` 100–900, `SoloLiterata` 500, `SoloCardo`, `font-display: swap`) + webpack entry `fonts` emitting `build/fonts.css`, `build/fonts/*.woff2` (hashed) and licence copies → verify: `npm run build` output listing
- [x] 2.3 Re-encode `coast.png` to `design-system/assets/coast.webp` + `coast.png` fallback (< 300 KB each); copy `tides.svg`, `shore.svg` → verify: `ls -l` sizes
- [x] 2.4 `design-system/tokens.css`: primitives, semantic tokens, density tokens under the V8 media queries, elevation, z-index, motion (design D2) → verify: Jest/visual not needed; reviewed against `style.css` values
- [x] 2.5 `@theme inline` mapping + breakpoints `phone/wp/tablet/laptop/desktop` + `short` custom variant (D5) → verify: a test utility class `max-tablet:hidden` compiles to `(width < 1001px)`
- [x] 2.6 `design-system/reset.css` (scoped preflight, layer base) and `barrier.css` (unlayered `revert-layer`, D1) → verify: e2e 5.3
- [x] 2.7 `design-system/motion.css` (keyframes, OS + `data-sb-motion=reduce` kill switch) and `lib/motion.ts` `useReducedMotion()` → verify: Jest 4.4, e2e 5.6
- [x] 2.8 `design-system/legacy.css` restyling `.sb-btn*`, `.sb-input`, `.sb-card`, `.sb-page*`, `.sb-table*`, `.sb-grid-*`, `.sb-settings-*`, `.sb-search*` to tokens, no `!important`/ids → verify: existing screens render without WP form styles (screenshots in 6.3)
- [x] 2.9 `design-system/admin.css` composing the layers (D1); `index.tsx` imports it; delete `ui/src/input.css` (dead `body.sb-app` rules, global scrollbar, `:root` tokens, `@utility container` go with it) → verify: `grep -r "input.css" ui/src` empty; build passes
- [x] 2.10 `frontend/frontend.css` own entry: full Tailwind + `tokens.css` + existing `:host` fallbacks + the two inherited `:host` rules; `frontend.tsx` drops `../input.css` → verify: baseline 0.1 passes unchanged
- [x] 2.11 ESLint: `react/forbid-dom-props` (`style`) for `src/components/**` and `src/layout/**` → verify: `npm run lint:js` fails on a sample static style, passes after
- [x] 2.12 Add deps `@radix-ui/react-dialog`, `@radix-ui/react-tooltip`, `@radix-ui/react-dropdown-menu`; `PortalContainer` context + `#solo-booking-portal` host created in `index.tsx`; `components/ui` wrappers pass `container` → verify: dialog DOM lives under `#solo-booking-portal`
- [x] 2.13 Delete unused `ui/src/components/ui/drawer.tsx` and remove the `vaul` dependency (`npm uninstall vaul` in `ui/`) → verify: `grep -r "vaul\|ui/drawer" ui/src` empty; build passes

## 3. Components and layout (UI)

- [x] 3.1 Atoms: `Icon` (new glyphs, RTL-mirrored set), `Button`, `IconButton`, `Badge`, `CountBadge`, `Avatar`, `DateTile`, `PageMark`, `Panel`, `Switch`, `Input`, `Textarea`, `Select`, `Kbd`, `Spinner`, `Skeleton`, `CoastalBackdrop` per the inventory; remove `ui/button`, `atoms/Toggle`, `ui/input`, `ui/textarea` and update their call sites → verify: typecheck + lint
- [x] 3.2 Molecules: `Tooltip`, `FormField`, `SearchField`, `FilterTabs` (replaces `TabBar`), `SectionHeading` (replaces `SectionHeader`), `StatusBadge` (old `Badge status=` call sites migrated), `Notice`, `CopyField`, `Pagination`, `Menu`, `EmptyState`/`NoResults`/`ErrorState`/`LoadingState` → verify: typecheck + lint
- [x] 3.3 Organisms: `PageHeader`, `LayoutPreferencesMenu`, `Dialog`, `ConfirmDialog` (tone danger), `Drawer` (replaces `SideDrawer`, Radix Dialog based, full width ≤782), restyled `Toaster`/toast (role status, error tone), `DataTable`/`DataRow` (gutter-reach hover) → verify: typecheck + lint
- [x] 3.4 `layout/AppShell` (root classes/attributes from preferences, backdrop, workspace, portal, Toaster) replacing `AppLayout`; root bleed, min-height and workspace geometry (D3) → verify: e2e 5.1, 5.7
- [x] 3.5 `layout/preferences/{context.tsx,api.ts}` (seeded from `soloBooking.preferences`, optimistic save, revert + toast on failure) and `PageLayout` (`preferenceRows`, title "Dashboard layout"/"Page layout") → verify: e2e 5.5
- [x] 3.6 `layout/useWpMenuSync` + pure `routeToSubmenuHref()` + document title (D10) → verify: Jest 4.3, e2e 5.2
- [x] 3.7 Every screen uses `PageLayout` with its `DateTile`/`PageMark` and current actions (headers only; bodies untouched); Dashboard reads `statistics`/`section_icons` to hide its stat cards / heading icons → verify: all screens render at 1366×768
- [x] 3.8 Update `ui/src/types/global.d.ts` for `soloBooking.preferences` → verify: typecheck

## 4. Tests — unit and integration

- [x] 4.1 Integration `tests/Integration/PreferencesEndpointTest.php` (new file only): defaults, partial update, 422 non-boolean, unknown key ignored, per-user isolation, anonymous + subscriber refused
- [x] 4.2 Integration: uninstall removes `sb_layout_preferences` for all users (extend existing uninstall test via a new test method/file)
- [x] 4.3 Jest `layout/menu.test.ts`: every route and `/options` map to the right submenu href; title format
- [x] 4.4 Jest `lib/motion.test.ts` + `layout/preferences/merge.test.ts`: OS/preference resolution; optimistic merge and revert
- [x] 4.5 Jest `components` helpers with logic (`Avatar` tone from seed is stable, `Pagination` range text, `DateTile` Intl output for en-US and an RTL locale)

## 5. Tests — e2e (Playwright, `tests/e2e/admin-design-system.spec.ts`)

- [x] 5.1 Native shell: admin bar + menu visible; folded menu; 390 menu toggle; no scrollbar on short page
- [x] 5.2 Menu sync: in-app navigation marks the right submenu item `current` + `aria-current`, title updates, `#/options` → Settings
- [x] 5.3 No leak in: computed styles of input/select/textarea/switch/button/h1/a inside the root equal token values with WP `forms.css` loaded; no leak out: admin bar, menu, a synthetic admin notice with `hidden/block/flex/fixed` children and footer have identical computed styles with the plugin stylesheet disabled vs enabled; plugin CSS absent on Posts
- [x] 5.4 Fonts: root font family/size; `document.fonts.check('14px SoloInter')`; a page-injected `@font-face Inter` does not change rendering; no external font requests
- [x] 5.5 Preferences: dashboard vs other screen rows; toggle coastal/icons applies instantly; persists after reload and in a fresh context; second admin unaffected; route-intercepted 500 reverts with announced error toast; Escape/outside click close with focus return; menu within viewport at 390
- [x] 5.6 Reduced motion: emulated OS reduce and the owner toggle both yield `animation-name: none` / zero transition on app and portal content
- [x] 5.7 Geometry: workspace width/margins/panel radius+padding at 1920×972, 1366×768; header wrap at 820; 14px margins + ≥40px controls at 390
- [x] 5.8 Keyboard: focus ring visible on button/tab/switch/search/pagination; icon-button tooltip on focus; dialog focus trap, Escape, focus return; menu arrow keys
- [x] 5.9 Overlay layering: dialog backdrop above admin bar (`elementFromPoint`)
- [x] 5.10 RTL: with `dir=rtl` header actions on the left and chevrons mirrored; no element sets `direction`
- [x] 5.11 Token override: setting the semantic primary token on the root recolours the primary button
- [x] 5.12 Update existing specs only where restyled components changed roles/names (e.g. TabBar → FilterTabs `aria-pressed`, drawer close button); list each change in this task when done — none needed: all 32 existing specs pass unchanged (roles and names kept)

## 6. Visual comparison harness

- [x] 6.1 `tests/visual/fixtures/v8-seed.php`: Bennett Design Studio / Maya Bennett profile, options, five catalog services, twenty schedule bookings (+ payments) relative to business-local today; timezone chosen so local time is 07:00–09:00 (D12) → verify: run twice idempotently, dashboard shows Jordan Ellis as next
- [x] 6.2 `tests/visual/pairs.ts` + `capture.spec.ts`: six screens + dialog/preferences states × five viewports, frozen clock, animations off, fonts ready
- [x] 6.3 In-browser composite + diff (`report.html`, `report.json`) into gitignored `tests/visual/.output/`; `npm run visual:compare` script → verify: report lists every pair with a diff %
- [x] 6.4 Regression baselines for shared chrome (header, preferences menu open, dialog, toast, focused button) under `regression.spec.ts`; `npm run visual:regress` → verify: passes twice in a row
- [x] 6.5 `tests/visual/.gitignore` ignores `.output/`; `.distignore` already excludes `/tests`

## 7. Release and docs

- [x] 7.1 `readme.txt` credits Inter, Literata, Cardo (OFL 1.1, sources) → verify: `bin/build-release.sh` zip contains `build/fonts/*-LICENSE.txt`
- [x] 7.2 `bin/make-pot.sh` picks up new strings ("Dashboard layout", "Page layout", "Couldn't save layout preference", …)
- [x] 7.3 CLAUDE.md: Directory layout (`design-system/`, `layout/`), Key decisions (CSS layers + barrier, no static inline styles in components/layout, logical properties) — replace the "Tailwind prefix removed — Shadow DOM isolates" line's scope note accordingly
- [x] 7.4 `design.md` "Known deviations from V8" updated with anything found in 8.5

## 8. Verification

- [x] 8.1 `composer lint && composer test && composer test:integration` green
- [x] 8.2 `cd ui && npm run typecheck && npm run build && npm run lint:js && npx wp-scripts test-unit-js` green
- [x] 8.3 Full Playwright e2e suite green (`npm run e2e`), including the new spec
- [x] 8.4 `npm run visual:regress` green (visitor form unchanged; chrome baselines reviewed)
- [x] 8.5 `npm run visual:compare` at 1920×972, 1366×768, 1024×768, 820×1180, 390×844, sidebar expanded and folded; review composites for shared chrome (header, panels, buttons, tabs, toasts, dialogs) and record deviations in design.md
- [x] 8.6 Code review pass (correctness + CLAUDE.md rules, no unlayered CSS besides the barrier, no new static inline styles in components/layout); fix findings
- [x] 8.7 `openspec validate v8-design-system --strict` passes

## Workflow follow-up

- Archive with `openspec archive v8-design-system`, commit and push to `feat/coast-v8` (lead's call).
- C3–C11 remove their screens' `.sb-*` legacy usages and inline styles; C12 deletes `design-system/legacy.css`.
