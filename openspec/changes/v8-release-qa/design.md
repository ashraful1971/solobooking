## Context

Base for comparison is `feat/redesign` (plugin 1.0.0). Since then the only schema changes are
`AddServiceTileColor` (C5) and `AddPaymentReceiptColumns` (C8); both are idempotent and back-fill.
C10 is implemented on a side branch and must be merged and archived before this change starts, so
file names and line-level facts below are re-checked in task 0.

Constraints: PHP 7.4 floor, no Stripe test keys, no real German translation, CLAUDE.md rules
(surgical changes, no new abstraction without a second user).

## Goals / Non-Goals

**Goals:** an upgradeable, installable, translatable 1.1.0 zip; every follow-up closed or deferred
with a reason; QA that can be re-run instead of one-off manual passes.

**Non-Goals:** see proposal.

## Decisions

**D1 — Version 1.1.0.** Minor release: same data, same API additions only. Rejected 2.0.0 (implies
breaking changes there are none of) and 1.0.1 (hides a full UI replacement). The number appears in
the header, constant, Stable tag, `ui/package.json`, `ui/package-lock.json` and `block.json`
(block asset cache busting); `check-version.sh` compares all but the lock file.

**D2 — Upgrade is tested twice.** (a) An integration test builds the 1.0.0 schema by running the
1.0.0 migration list, inserts fixture rows, sets `sb_db_version` = `1.0.0` and calls
`maybe_upgrade()`: repeatable in CI. (b) A release rehearsal installs a zip built from
`feat/redesign` on a clean site, creates data through the plugin, then `wp plugin install --force`
the 1.1.0 zip: proves the real code path (no activation hook on update). Rejected a committed SQL
dump: it drifts and hides which migration produced it.
The test must assert the upgrade did not fail silently: `maybe_upgrade()` catches and logs.
Activation actions do not run on update; task 2.3 checks that nothing added since 1.0.0 (options,
cron) relies on them.

**D3 — POT and text domain.** `bin/make-pot.sh` regenerates; the text-domain audit is PHPCS
(`WordPress.WP.I18n` with `solo-booking`) plus a grep for `__(`/`_n(`/`_x(`/`sprintf(__` calls in
`ui/src` without the domain. CI runs `make-pot.sh --check` (today only the release workflow does).

**D4 — legacy.css.** Its button, input and card classes have no users; `.sb-page` and `.sb-table*`
still do (`DataTable`, three feature pages). Move only the rules still matched into the owning
design-system stylesheet, delete `DataTable` if it has no importer, then delete the file, the
`--sb-bg…--sb-radius` aliases and the import. The `--sb-color-*`, `--sb-space-*` … design tokens are
**not** aliases and stay. Proof: visual regression and compare show no change.

**D5 — Font subsetting, committed output.** `bin/subset-fonts.sh` (fonttools `pyftsubset`, woff2)
documents how the committed files are made from upstream files; keeps Latin + Latin-1 + Latin
Extended A/B + Latin Extended Additional, general punctuation, arrows, currency signs (incl. ₹ €),
and the variable weight axis of Inter. Target: all three ≤ 330 KB (from ≈ 579 KB). Other scripts
fall back per glyph to the system font in the existing stack. Rejected: subsetting at build time
(adds a Python build dependency) and `unicode-range` splitting (more files for a single-site admin).
Check each licence's copyright line for a Reserved Font Name; a font with one is left unsubsetted.

**D6 — Dead code.** Remove, each only after a grep shows no importer: `components/ui/popover.tsx`,
`components/ui/calendar.tsx`, `hooks/useAnimatedClose.ts`, and then the npm dependencies left
without an importer (`react-day-picker`, `@radix-ui/react-popover` only if
`LayoutPreferencesMenu` no longer uses it, `react-icons`, `date-fns`). Query builder: remove
`order_by_nulls_last()` and `sumBy()` (added by C2, never called). Methods that predate the
redesign (`raw`, `sum`, `avg`, `min`, `where_date`) stay — not ours to remove.

**D7 — One source of hours, unchanged slots.** `BusinessHours` gets `sources( Period )` returning
`{ weekly, open, blocked }` (minute or `H:i` pairs, unmerged); its own projection and
`SlotService::buildGenerator` both read it, and `SlotService::loadExceptions` /
`defaultAvailability` are deleted. `SlotGenerator` and the block-as-busy-range handling are
untouched, so the slot grid stays anchored to the configured range start. Rejected feeding
`windowsFor()` (subtracted windows) into the generator: slots after a block would re-anchor to the
block's end — a behaviour change on the booking path. A characterisation test is written first and
must pass before and after (weekly, default, custom hours, partial and multi-day blocks,
overlapping custom entries, DST days, month edges).

**D8 — Currencies.** Money is 2-minor-digit everywhere and Stripe would charge 100× for JPY. The UI
offers only USD, EUR, GBP, AUD, CAD, CHF, INR (all 2-digit) but `POST options` accepts any string.
Validate against `Money::SYMBOLS` keys (case-insensitive, stored upper-case); reject others with a
field error. An already stored other value is left alone and only refused when submitted again with
a different value. Rejected full zero-decimal support: touches every money path for no current user.

**D9 — Phone header.** Fix in `shell.css` at ≤782px so the page header's top is within 4 px of V8 at
390×844 (measured by element position in a test, against the concept page with its simulated shell
offset removed).

**D10 — Folded menu: no container queries.** Breakpoints stay viewport-based, matching the V8
checkpoints and the `admin-design-system` geometry requirement; converting every screen is a
redesign. WordPress auto-folds at 783–960 px anyway. Add an overflow test at 961, 1024 and 1200
with the menu expanded and folded; fix only real overflow.

**D11 — Automated QA.** One spec, `admin-qa.spec.ts` (+ visitor cases), loops over every screen:
- reduced motion: no running animations;
- pseudo-locale: a test-only mu-plugin expands strings by ~40% with German-like characters (PHP via
  `gettext*` filters; JS via `load_script_translations` returning Jed data generated from the POT);
  no horizontal overflow, no clipped button text;
- RTL: the same mu-plugin sets `$wp_locale->text_direction = 'rtl'`;
- 200% zoom: 683×384 CSS px at `deviceScaleFactor` 2 (1366×768 at 200%);
- time zones: business `America/New_York`, browser `Asia/Tokyo`; dates and times match the business;
- classic theme: the theme-isolation spec also runs on Twenty Twenty-One.
This checks layout under long strings; it does **not** verify real German wording — noted in the
release report. Rejected shipping a machine-translated German file just for tests.

**D12 — Performance deferred.** Clients list (0.55–1.2 s at 16k distinct clients) and the bookings
index `EXPLAIN`: the target user is one solo business, far below that. Recorded in
`docs/redesign/C12-FOLLOWUPS.md` as post-release, with the C7 options (cache meta counts,
`email_key` column).

**D13 — Stripe deferred to the owner.** No test keys exist here. The C11 live connection check and
C10 card e2e stay unrun; stubbed-HTTP integration tests remain the coverage. The release report
lists the owner steps (test keys, webhook, 4242 and 4000000000000002 cards, deposit, refund).
`customer-card.spec.ts` is not written blind.

**D14 — Currency in the admin.** `lib/money.ts` holds the current currency (initialised from the
localized config) with `setCurrency()`, called after a successful settings save. Rejected a React
context: `formatMoney` is called outside components.

**D15 — Toast violation.** Fix in `components/ui/toast.tsx`/`Toaster` (Radix renders
`ol > li role=status`), keeping announcement and keyboard behaviour; remove the axe exclusion in
`admin-clients.spec.ts`. The exact markup is chosen against the failing axe rule.

**D16 — Screenshots** are captured by a committed Playwright script from the V8 seed (not by hand),
so they can be regenerated: visitor desktop, visitor phone, dashboard, bookings, services,
settings, clients, payments; numbered to match the readme list. Seed data is fictitious.

## API contract changes

- `POST options`: a `currency` outside the supported list → 400/422 (same status as other settings
  validation errors) with `errors.currency`; nothing is stored. No response fields change.

## Risks / Trade-offs

- [Upgrade fails silently and is retried every request] → D2 asserts `sb_db_version` = 1.1.0 and no
  logged error.
- [Subsetting drops a needed glyph] → D5 ranges + a test rendering a Latin-Extended client name.
- [legacy.css removal shifts layout] → visual regression before/after.
- [Slot refactor on a concurrency-critical path] → characterisation test first; `withSlotGuard`
  and `assertBookable` semantics untouched.
- [Pseudo-locale misses `Intl`-formatted text] → RTL/zoom/time-zone cases and the visual sweep.
- [Classic theme or Plugin Check download blocked by the network proxy] → CI job runs Plugin Check;
  anything not run is reported as not run, never marked done.

## Migration Plan

Update in place: WordPress replaces files, the first request runs the migrations, stores 1.1.0.
Rollback: reinstall 1.0.0 — the added columns are ignored by 1.0.0 code, `paid_amount` stays net of
refunds (1.0.0 has no refund-aware screens to double count). Verify in the rehearsal (task 5.3).

## Implementation notes (reconciled)

- D2: the upgrade test found that the 1.0.0 → 1.1.0 tile-colour back-fill bumped
  `booking_types.updated_at`; the migration now writes `updated_at = updated_at`. Rehearsal on a
  clean WordPress 7.2 (1.0.0 zip, data made through the 1.0.0 REST API and services, then
  `wp plugin install --force` of the 1.1.0 zip, `WP_DEBUG_LOG` on): migrations ran once, every old
  column equal row for row, tile colours distinct, `paid_at` from the Stripe/cash data,
  `refunded_amount` 1000 and `paid_amount` net 2000 on the partly refunded payment, admin screens and
  a visitor booking worked, no log entries. Rollback (reinstall 1.0.0 over 1.1.0) re-ran the 1.0.0
  migrations and its REST endpoints and booking page answered 200. `wp plugin uninstall` (or Delete
  in the Plugins screen) then left no `sb_*` table, option, transient, user meta, cron event or
  upload folder. Note: `wp plugin delete` removes files without running `uninstall.php` (WP-CLI
  behaviour, not a plugin bug).
- D6: also removed as unused: `organisms/DataTable.tsx`, `organisms/Drawer.tsx` (booking and client
  panels are dialogs), `components/ui/calendar.tsx`, `select.tsx`, the date-fns helpers in
  `lib/utils.ts`, and the packages react-day-picker, react-icons, date-fns, @radix-ui/react-icons,
  @radix-ui/react-select. `@radix-ui/react-popover` stays (page layout menu).
- D7: `BusinessHours::sources()` returns `H:i:s` string pairs per weekday plus `open` / `blocked`
  date ranges; `SlotService` feeds open ranges as custom availability and blocked ranges as busy
  time, so the slot grid stays anchored as before (characterisation test, 8 cases incl. DST).
- D8: the settings screen shows `errors.currency` under the Currency field.
- D9: no CSS change. At 390×844 the plugin's h1 sits 42.2 px below `#wpbody-content`, exactly as the
  concept's h1 sits below its workspace; the concept's simulated shell assumes WordPress's 32 px
  desktop admin bar where WordPress uses 46 px on phones. `admin-qa` asserts the 42.2 px (±4).
- D11 found and fixed: status badges spilled out of fixed agenda columns with long translations
  (badge text now truncates with an ellipsis); a selector in Services matched an English label.
- D15: the toast viewport and toasts render as `div`s (`asChild`), so axe's `list` rule passes;
  the admin-clients axe exclusion is gone. Remaining documented axe exclusions: dashboard faded
  calendar days (`[aria-pressed]`, contrast by design), the week panel's day tracks (`[data-date]`,
  longer accessible name than the visible day), and booking rows (`[data-booking]`) for the
  experimental label-in-name rule only, which counts the aria-hidden avatar initials as visible text.
- Final visual sweep (all pairs × 1920/1366/1024/820/390, and folded): at ≤600 px the page header
  missed V8's phone rule (`#tools` buttons 12 px text, 9 px padding), so Dashboard's New booking
  wrapped to a second row; and the title block wrapped under the icon tile on Settings. Both fixed in
  `PageHeader`; the header now matches V8 at 390. The 90 pairs also captured before C12 changed by
  ≤1.3 points; no visual baseline needed updating (fonts subset without pixel change).
- D16: the seed's DST-free `Etc/GMT±N` zone is swapped for a city with the same fixed offset while
  capturing, so the listing shows e.g. "Pago Pago (GMT-11)".

- 7.6 review: an independent reviewer (not the implementer) checked b48900e..fac4d66 and the whole
  branch against feat/redesign: upgrade path, uninstall residue, zip contents, secrets, REST permissions,
  PHP 7.4 syntax, raw SQL placement, removed code still referenced, font subset coverage. It re-ran the
  unit, integration, Jest and `admin-qa` suites, plus the version, POT and release checks. No blocker
  or should-fix. Two nits: the follow-up note on the phone header (corrected), and `PageHeader`
  picking text buttons by `whitespace-nowrap` (kept: fragile coupling, not a bug; revisit if header
  buttons change).

## Deferred (with reason)

- Clients list speed at very large sites and a bookings `EXPLAIN` pass (D12): fine at realistic sizes;
  needs real data before choosing a cache or column.
- Live Stripe test-mode check and the visitor card e2e (D13): need the owner's Stripe test keys and
  webhook forwarding; only stubbed HTTP is covered here.
- Zero-decimal currencies (JPY, KRW…): blocked on the server (D8) until money supports other minor
  units.
- Real German (or other long-language) wording: covered by the pseudo-locale run only.
- Container queries for the folded menu (D10).
- `lib/format.ts` reads `<html lang>` in the admin while the visitor form takes its locale from config;
  both are correct for their context, unifying them is a refactor without a user-facing change.
- Private font family names (`SoloInter`, `SoloCardo`) are shared by admin and visitor form; a theme
  that declares `@font-face` with exactly those names could restyle text. Unlikely; renaming is a
  breaking change for no reported case.

## Known deviations from V8

- Folded-menu layouts follow viewport breakpoints (D10), as the concept does.
- Composite differences that remain are data and clock (seeded dates, counts, zone label), the WP
  shell (46 px phone admin bar, auto-folded menu at 820), and states already recorded in C1–C11
  (e.g. the Stripe setup dialog shows the real key fields and webhook block where V8 shows a
  preview-only form, so it is taller at 390 and 820).

Deviations of C1–C11 stay recorded in their archived designs; new ones found in the final sweep are
appended here.
