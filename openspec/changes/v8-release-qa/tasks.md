## 0. Preconditions

- [x] 0.1 C10 `v8-visitor-forms` is merged into `feat/coast-v8` and archived, side branches/worktrees are gone → verify: `openspec list` shows only `v8-release-qa`
- [ ] 0.2 Baseline run on the merged branch (`composer lint`, `composer test`, `composer test:integration`, UI typecheck/build/lint/Jest, `npm run e2e`, `npm run visual:regress`) → verify: all green; any pre-existing failure written down before changing code
- [x] 0.3 Record baseline sizes of `build/*.js`, `build/*.css`, `build/fonts/*.woff2` here and in a zip built from `feat/redesign` → verify: numbers noted for 6.5
- [ ] 0.4 Re-check the facts in design D4, D6, D7 and D11 against the merged code and adjust this change if they moved → verify: `openspec validate v8-release-qa --strict`

## 1. Backend

- [x] 1.1 Characterisation test for offered slots (design D7 case list), written and green **before** 1.2 → verify: test passes on unchanged code
- [x] 1.2 `BusinessHours::sources( Period )`; `SlotService` uses it; delete `loadExceptions` and `defaultAvailability` → verify: 1.1, `BusinessHoursTest`, slot, buffer and cache tests unchanged and green
- [x] 1.3 `OptionService::validate` currency whitelist from `Money::SYMBOLS`, upper-case on save, unchanged stored value allowed → verify: 3.2
- [x] 1.4 Remove `QueryBuilder::order_by_nulls_last` and `sumBy` and their tests, after `grep -rnE "order_by_nulls_last|sumBy" classes routes` shows only definitions → verify: PHP suites green

## 2. Release metadata and i18n

- [x] 2.1 Version 1.1.0 in header, constant, Stable tag, `ui/package.json` + lock, `block.json` → verify: `grep -rn "1\.0\.0"` over shipped files and `ui/*.json` shows only history (changelog) and third-party entries
- [x] 2.2 `bin/check-version.sh` also checks `ui/package.json` and `block.json` → verify: exit 1 after editing each one, exit 0 restored
- [x] 2.3 Audit `git diff feat/redesign` for options, cron events or setup that only activation creates; each has a read-time default or is scheduled on load → verify: list in the report; a test for any fix
- [x] 2.4 Text-domain audit (design D3): PHPCS i18n sniff and a grep of `ui/src` gettext calls; translator comments on placeholder strings → verify: zero calls without `'solo-booking'`, no hardcoded visible English found in new `.tsx`
- [x] 2.5 Add `bin/make-pot.sh --check` to `ci.yml` (needs `npm ci` in ui and WP-CLI) → verify: fails on a deliberately added string

## 3. Tests — PHP

- [ ] 3.1 `UpgradeFrom100Test`: 1.0.0 schema via the 1.0.0 migration list, fixture rows (spec scenario), `maybe_upgrade()`; second run no-op; forced failure keeps `1.0.0` → verify: integration suite green
- [ ] 3.2 Settings API: `JPY` rejected atomically, `eur` stored `EUR`, unchanged legacy value accepted → verify: green
- [ ] 3.3 `UninstallTest`: seed every stored item found by grepping `set_transient|update_option|update_user_meta|wp_schedule` (incl. `form_design` in `sb_options`, `tile_color`/receipt columns go with their tables) → verify: green; `uninstall.php` changed only if a leftover is found

## 4. UI

- [ ] 4.1 Move the still-matched `.sb-page` / `.sb-table*` rules out of `legacy.css` (or delete `DataTable` if unused), delete the file, its import and the `--sb-*` aliases, fix stale comments → verify: `grep -rn "legacy\|sb-btn\|sb-input" ui/src` empty; no `var()` of a removed alias; `visual:regress` unchanged
- [ ] 4.2 Delete unused `popover.tsx`, `calendar.tsx`, `useAnimatedClose.ts` and unimported dependencies (D6) → verify: typecheck, build, lint, Jest green; `npm ls` clean
- [ ] 4.3 `bin/subset-fonts.sh`, subset fonts, check Reserved Font Name lines, note the change in the readme credits → verify: total ≤ 330 KB; glyph scenario screenshot reviewed; script excluded from the zip
- [ ] 4.4 `setCurrency()` in `lib/money.ts` (D14), used by settings save; show the server's `currency` error → verify: Jest; `grep -rn "soloBooking\.[a-zA-Z_]* = " ui/src` empty outside tests; e2e: prices change after save without reload
- [ ] 4.5 Fix the toast markup (D15) and remove the axe exclusion → verify: `admin-clients.spec.ts` green, toast still announced and closable by keyboard
- [ ] 4.6 Phone header offset (D9) → verify: 5.1 header assertion
- [ ] 4.7 Re-check the services selected-panel live region and onboarding long step titles (notes left for C12) → verify: no axe violation, titles wrap in 5.1; any change listed

## 5. Tests — QA automation and release rehearsal

- [ ] 5.1 `tests/e2e/fixtures/qa-locale.php` (mu-plugin: pseudo-locale, RTL, switched by option, removed after) and `admin-qa.spec.ts` looping every screen and main dialog: reduced motion, pseudo-locale, RTL, 200% zoom, folded/expanded widths, header offset → verify: green; fix failures found, each listed
- [ ] 5.2 Same cases for Coast, Bloom, Tempo and manage view; business `America/New_York` with browser `Asia/Tokyo` for admin agenda, week panel, slot picker and visitor times; theme isolation on Twenty Twenty-One → verify: green, or "not run" with the reason if the theme cannot be downloaded
- [ ] 5.3 Release rehearsal on a clean WP: zip from `feat/redesign`, create data, `wp plugin install --force` the 1.1.0 zip (D2b), use admin and booking page, check rollback note, then deactivate and delete; `WP_DEBUG_LOG` on → verify: back-fills correct, no plugin errors, nothing left (spec scenario)
- [ ] 5.4 Plugin Check on the unpacked zip (local `wp plugin check`, else CI job) → verify: 0 errors; warnings listed
- [ ] 5.5 axe on every admin screen, overlay, toast and visitor step at 1366 and 390 (extend `admin-qa` / `customer-a11y`) → verify: 0 serious/critical; any exclusion documented with reason

## 6. Docs and listing

- [ ] 6.1 `readme.txt`: 1.1.0 changelog and upgrade notice, updated description/features, FAQ (design setting and `design` attribute, Stripe setup), supported currencies, installation wording for V8 Settings → verify: spec scenarios; `check-version.sh`
- [ ] 6.2 `tests/visual/wporg-screenshots.spec.ts` capturing D16's set from the V8 seed into `.wordpress-org/`; readme captions match; remove extras → verify: each PNG opened and reviewed; no personal data
- [ ] 6.3 CLAUDE.md (stack, directory layout, design-system, visitor form is no longer Tailwind, `classes/App/...` paths, roadmap table) and README.md where stale → verify: every named path exists
- [ ] 6.4 Delete `docs/redesign/RESUME.md`; mark C12-FOLLOWUPS items done or deferred (D12, D13); keep CONTRACTS.md and V8-ROADMAP.md → verify: `git status`
- [ ] 6.5 Regenerate `languages/solo-booking.pot` after all string changes → verify: `bin/make-pot.sh --check` passes

## 7. Verification

- [ ] 7.1 `composer lint` (incl. PHPCompatibilityWP 7.4), `composer test`, `composer test:integration`; `php -l` on shipped files with a PHP 7.4 binary if available (else CI matrix) → verify: green
- [ ] 7.2 `cd ui && npm run typecheck && npm run build && npm run lint:js && npx wp-scripts test-unit-js`; `npm run e2e` (whole suite) → verify: green
- [ ] 7.3 `npm run visual:compare` for all pairs at 1920×972, 1366×768, 1024, 820, 390 (and `VISUAL_FOLDED=1` at 1024); review the report; new deviations added to design.md → verify: every pair reviewed
- [ ] 7.4 Update visual baselines only for intended changes (fonts, header), then `npm run visual:regress` → verify: green, diffs reviewed
- [ ] 7.5 Bundle size report: per-file raw and gzip for JS, CSS, fonts and zip versus 0.3 → verify: table in the final report; unexplained growth investigated
- [ ] 7.6 Independent code review (a reviewer who did not implement) of `git diff feat/redesign...HEAD`: correctness, security (capabilities, nonces, public endpoints, secrets, escaping, SQL), concurrency, money, CLAUDE.md rules; C10 files explicitly → verify: findings listed, each fixed or deferred with a reason; 7.1–7.2 re-run after fixes
- [ ] 7.7 Final zip from the reviewed commit: `bin/build-release.sh`, smoke install → verify: `dist/solo-booking-1.1.0.zip`
- [ ] 7.8 Release report for the owner: what was not verified (live Stripe steps from D13, real German wording, anything "not run") → verify: included in the hand-off
- [ ] 7.9 `openspec validate v8-release-qa --strict` passes
