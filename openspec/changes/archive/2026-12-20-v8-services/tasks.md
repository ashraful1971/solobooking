## 0. Baseline

- [x] 0.1 Record current state: `composer test:integration`, `cd ui && npm run typecheck && npx wp-scripts test-unit-js`, `npx playwright test admin-services` green on the branch before changes (note any pre-existing failure here)
- [x] 0.2 Capture V8 reference shots for `services.html` (default, `#editor` open, client preview) via the C1 harness `tests/visual/pairs.ts` entries added in 3.14

## 1. Backend (PHP)

- [x] 1.1 `Support\TileColor` (final, `PALETTE`, `initial(string)`, `pick(int $id, string $name, array $others)`) reproducing `catalog.js` `serviceColor`; PHP 7.4, no raw SQL → verify: unit test 4.1
- [x] 1.2 Migration `AddServiceTileColor` (guarded `ADD COLUMN tile_color varchar(16) DEFAULT NULL`, backfill `NULL` rows in id order through `TileColor::pick`, `down()` drops it); register last in `with_migrations` in `solo-booking.php` → verify: test 4.6
- [x] 1.3 `Models\BookingType`: `tile_color` in `$fillable`/docs, `$sortable = ['created' => 'id']`, `scopeStatus(all|active|hidden)`, `scopeMatching(term)` (`search(['name'], …)`), static `counts()` (`countBy('active')` → `all/active/hidden`), `@method` docblocks → verify: tests 4.2–4.4
- [x] 1.4 `Http\Requests\BookingTypeListRequest` (status `in:all,active,hidden`, search `max:100`, sort/direction normalisation, `page`, `per_page` clamped 1…100, default 10) and `name` `max:255` in `BookingTypeRequest` → verify: tests 4.2, 4.5
- [x] 1.5 `BookingTypeService`: `create()` inserts then assigns `tile_color` (skip when the column is absent); `update()` never changes it; `delete()` returns the outcome; `listContext()` → `counts` + `context {default_buffer (SlotService::defaultBufferMinutes), owner_name (Option 'name')}` → verify: tests 4.3–4.5
- [x] 1.6 `BookingTypeController::index` = validated request → `BookingType::query()->status()->matching()->with_count('bookings')->sort_by()->paginate()` merged with `listContext()`; `destroy` returns `data: {archived}`; no logic in the controller → verify: tests 4.2–4.4
- [x] 1.7 Check `public-booking-api` spec/tests for exact `all_booking_types` field assertions; adjust only if `tile_color` breaks them
- [x] 1.8 `bin/e2e-setup.sh` (and the C1 visual seed) run `wp option delete sb_db_version` so migrations re-run on existing dev sites; the V8 seed creates the five services through `BookingTypeService::create` so colours match V8 → verify: seeded colours peach, lilac, aqua, honey, blue
- [x] 1.9 `composer lint` clean (PHP 7.4 compat)

## 2. UI — shared pieces

- [x] 2.1 (dropped: reuses `.sb-coast-art`) `components/atoms/CoastalBanner.tsx` (warm base, `coast.webp` with PNG fallback, `children` overlay, `className`; token-only, logical properties) → verify: typecheck + lint
- [x] 2.2 Tokens: `--sb-palette-{peach,blue,mint,orchid}-{bg,fg}` (`#ffe4d3/#ac5026`, `#e7eef7/#516e91`, `#e4f2dd/#3a6a42`, `#f6e4f1/#884c75`; lilac/aqua/rose/honey reuse the avatar pairs) + `@theme` names `tile-<name>` / `tile-<name>-ink` → verify: build
- [x] 2.3 `lib/money.ts`: `remainingCents(price, depositType, depositValue)` using `depositCents`; `types/api.ts`: `BookingType.tile_color`, `bookings_count`, `BookingTypeListResponse` (`counts`, `context`)
- [x] 2.4 `ConfirmDialog`: additive controlled mode (`open`, `onOpenChange`) and `busy`/error `Notice` slot only if C1 shipped it trigger-only → verify: existing call sites unchanged

## 3. UI — Services feature (`ui/src/features/booking-types/`)

- [x] 3.1 `lib/tile.ts`: `tileInitial` (Intl.Segmenter first grapheme, fallback `Array.from`, V8 upper-case rule), `TILE_COLORS`, `tileColorOf`
- [x] 3.2 `lib/pricing.ts`: `effectiveBuffer`, `calendarMinutes`, `serviceMeta`, `depositBreakdown`
- [x] 3.3 `lib/draft.ts`: `toDraft`, `draftToPayload`, `validateDraft`, `estimate`, `duplicateName`, option lists with the current value
- [x] 3.4 `lib/filters.ts`: `matchesFilters`, `selectionAfter`, `summaryText`
- [x] 3.5 `api.ts`: `useServiceList(params)` (key per design, `keepPreviousData`), `useServicePreview()`, `useSaveBookingType`/`useToggleBookingType`/`useDeleteBookingType` with the invalidation map (bookingTypes, bookings, dashboard, slots); toggle payload built by `draftToPayload`-style picker (editable fields only); delete result `{archived}`
- [x] 3.6 `components/ServiceTile.tsx`, `ServiceRow.tsx` (grid, pick button, `Switch` "Active: {name}", `Menu`), `ServiceList.tsx` (tabs, search, labels, states, `Pagination` when `lastPage > 1`)
- [x] 3.7 `components/TimeOnCalendar.tsx` (bars with `sb-grow-bar`, legend, final width under reduced motion) and `ServiceDetails.tsx` (banner, badge, deposit `dl`, hidden note, actions, live region)
- [x] 3.8 `components/ServiceEditorDialog.tsx` (modes new/edit/duplicate, server error `Notice`, inline errors, estimate, focus first invalid)
- [x] 3.9 `components/ClientPreviewDialog.tsx` (single-open accordion, loading/error/empty, no availability requests)
- [x] 3.10 `index.tsx`: `PageLayout` header, filters/selection state, debounced search, post-save filter reset, focus-return rules, toasts with V8 copy, delete confirm
- [x] 3.11 Responsive CSS per design table (Tailwind variants `max-laptop`/`max-tablet`/`max-phone`/`short` + arbitrary `max-[1251px]`, `max-[871px]`, `min-[1001px]:max-[1130px]`), 40px hit areas at ≤782px
- [x] 3.12 Motion per design table using C1 keyframes; no inline static styles (lint rule)
- [x] 3.13 Delete `BookingTypeCard.tsx`, `BookingTypeModal.tsx`; `grep -r "BookingTypeCard\|BookingTypeModal" ui/src` empty; remove now-unused legacy classes usage from this feature
- [x] 3.14 `tests/visual/pairs.ts`: services default, editor open (edit), client preview, ≤1000 details state, empty state

## 4. Tests

- [x] 4.1 PHP unit `tests/Unit/TileColorTest.php`: V8 sequence, same-initial avoidance, wrap, id < 1, multibyte/emoji initial, empty name
- [x] 4.2 Integration `tests/Integration/BookingTypeListTest.php` (new): auth (anonymous, subscriber → refused); `status` filters before pagination with correct `total`/`has_more`; `search` literal `%`/`_`; `per_page` cap and defaults; `sort`/`direction` stable paging; invalid `status`/long `search` → 422; unchanged default response for legacy callers
- [x] 4.3 Integration: `bookings_count` counts all statuses incl. expired/cancelled; `counts` ignore filters; `context` values
- [x] 4.4 Integration: `DELETE` returns `archived` true/false and keeps/removes the row; 404 unknown id
- [x] 4.5 Integration: create assigns a palette `tile_color` (V8 sequence + same-initial case), update/rename/toggle keep it, request cannot set it, name > 255 → 422, slot cache still flushed
- [x] 4.6 Integration: migration `up()` twice (column once, backfill in id order, existing colours kept), `down()` removes the column; fresh install has the column
- [x] 4.7 Jest `lib/tile.test.ts` (graphemes: "é", "👩‍💻 Studio", "ß", Latin/CJK, empty → "?", fallback colour for null/unknown), `lib/pricing.test.ts` (effective buffer, deposit/remaining percent & fixed & free, rounding, meta line), `lib/draft.test.ts` (validation matrix, payload for None/percent/fixed/free, load stored `(fixed,0)`, duplicate name truncation), `lib/filters.test.ts` (`matchesFilters`, `selectionAfter`, `summaryText`), `lib/money.test.ts` (`remainingCents`)
- [x] 4.8 Playwright rewrite `tests/e2e/admin-services.spec.ts` for the new UI: create → appears on visitor form; switch off/on reflected on the visitor form; absurd price inline error; server-rejected deposit message keeps dialog (existing journeys updated: "New service", "Create service", Deposit select, switch "Active: …")
- [x] 4.9 Playwright new `tests/e2e/admin-services-catalogue.spec.ts`: tabs + search + empty/no-match + Clear filters; selection and details maths; duplicate as hidden draft (original unchanged); booked service has no Delete and can be hidden (seed a booking via `tests/e2e/fixtures`), unbooked deleted after confirm; client preview lists only active services and issues no slots/book requests; keyboard (menu arrows/Esc, dialog trap, focus return); route-intercepted 500 on list (error + Retry) and on save (alert, draft kept); reduced-motion emulation; responsive checks at 1366, 1024, 820, 390 (no horizontal scroll, ≥40px targets at 390); axe scan of page and both dialogs
- [x] 4.10 Update other e2e specs that open the services screen or rely on its markup (`grep -rn "booking_types\|New Service" tests/e2e`) and `tests/e2e/fixtures` if they assume the card grid

## 5. Verification

- [x] 5.1 `composer lint && composer test && composer test:integration` green
- [x] 5.2 `cd ui && npm run typecheck && npm run build && npm run lint:js && npx wp-scripts test-unit-js` green
- [x] 5.3 `npx playwright test` (whole suite) green
- [x] 5.4 Visual comparison with the C1 harness at 1920×972, 1366×768, 1024, 820 and 390 against `services.html` (default, editor, client preview, empty state); review report, fix real differences, record the remainder under "Known deviations" in design.md
- [x] 5.5 Manual keyboard + reduced-motion + long-translation (pseudo-locale) pass on the Services screen; visitor form unaffected (C1 baseline `npm run visual:regress` passes unchanged) — keyboard + visual:regress covered by e2e and review; reduced-motion + pseudo-locale pass moved to C12 (C12-FOLLOWUPS.md)
- [x] 5.6 Code review pass (correctness + CLAUDE.md: scopes not raw SQL, PHP 7.4, no inline static styles, text domain), findings fixed
- [x] 5.7 `openspec validate v8-services --strict` passes; archive with `openspec archive`, commit and push to `feat/coast-v8`
