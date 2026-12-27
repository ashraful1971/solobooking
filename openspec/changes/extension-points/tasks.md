# Tasks

## 1. Backend: registration foundation

- [ ] 1.1 Add `HookName::REGISTER` (`solo_booking/register`), `RESOURCE` (`solo_booking/resource/`), `SLOTS`, `BOOKING_AMOUNT`, `EMAIL` and `EXPORT` (`solo_booking/export/`) constants with docblocks and `@since`. Verify: `composer lint` passes.
- [ ] 1.2 Define `SOLO_BOOKING_EXTEND_API` = `1` in `solo-booking.php`. Verify: unit test reads the constant.
- [ ] 1.3 Create `app/Extend/Registry.php` with `screen`, `routes`, `bind`, `migrations`, `setting`, `meta`, `emailPlaceholder`, `adminScript`, `adminStyle`, `formScript`, `formStyle`, the read-back getters, `lock()`, and `_doing_it_wrong` on clashes or after lock. Verify: unit tests cover each method, each clash (duplicate path, `/bookings`, core namespace, core settings key, duplicate meta key) and a late call.
- [ ] 1.4 Bind `Registry` as a singleton in `bootstrap/app.php`. In `Application::boot()`, add `plugins_loaded` priority 1 to fire `solo_booking/register` once and lock. Verify: unit test that the callback runs once with the registry, whether hooked before or after boot.
- [ ] 1.5 Add `app/Extend` to docs/CONVENTIONS.md folders, and an ArchitectureTest rule that every fired hook name in `app/` comes from `HookName`. Verify: `composer test` passes.

## 2. Backend: migrations, routes, menus, settings, assets

- [ ] 2.1 `Migrator` takes the record option name (default `sb_migrations`). Verify: unit test that two Migrators with different options record separately.
- [ ] 2.2 `maybeUpgrade()` runs each registered migration set after the core ones when `{id}_db_version` differs, logging failures per set without storing that version. Verify: integration tests cover first run, no rerun, a failing set leaves core working, and reinstall after deleting `{id}_migrations` re-runs.
- [ ] 2.3 `Route` keeps the namespace per route. `group()` accepts `namespace`. `RegisterRestApi` registers add-on groups. Verify: unit test that core routes stay under `solo-booking/v1` and an add-on route is under its own namespace. Integration test: 403 to anonymous behind `AuthMiddleware`.
- [ ] 2.4 Give core submenus fixed positions (10–60). Add `ExtensionScreen` menu and register `Registry::screens()` in `RegisterAdminMenu` after `config/menu.php`. Verify: integration test of the submenu order and capability filtering.
- [ ] 2.5 `StoreOptionsRequest` merges registered setting sanitizers. `OptionService` treats registered secrets as write-only and adds defaults for unsaved registered keys in `all()`. Verify: integration tests for the stored key, the 422 with nothing stored, the empty secret and the default listed.
- [ ] 2.6 `EnqueueScriptsAdmin` enqueues registered admin scripts (dependency `solo-booking-bundle`, translations) and styles (after `solo-booking-style`). `BookingForm` and the block path enqueue form scripts (dependency `solo-booking-frontend-script`) and localize `extension_styles`. Verify: integration test of the printed order and that nothing is printed on other pages.

## 3. Backend: booking meta

- [ ] 3.1 Add migrations `CreateBookingMetaTable` and `CreateBookingTypeMetaTable` (FK cascade, unique parent and key, `down()`), appended in `withMigrations`. Drop both in `uninstall.php`. Verify: integration tests show seven tables, cascade on delete, and uninstall leaves no `sb_` table.
- [ ] 3.2 Add the `HasMeta` concern (`meta()`, `getMeta`, `syncMeta` with `null` deleting) on `Booking` and `BookingType`. Verify: integration round trip, partial update and delete.
- [ ] 3.3 Add a `MetaInput` helper: drop unregistered and, for visitors, non-public keys, run sanitizers, map a `WP_Error` to `meta.<key>`. Wire it into `StoreBookingRequest`, `BookingTypeRequest` and `PublicBookingRequest`, carried on the DTOs. Verify: unit tests for an unregistered key, a private key from a visitor, a cleaned value and the 422 key.
- [ ] 3.4 Call `syncMeta()` inside the booking `SlotGuard` transactions (public create, admin create and update) and in the service save. Verify: integration test that a sanitizer error leaves neither the booking nor meta, and no slot hold.
- [ ] 3.5 Add `meta` (keys registered with `rest`, as an object) to `BookingResource` and `BookingTypeResource`, eager-loading in lists, and none on visitor resources. Verify: integration test of the admin responses, the hidden key and the manage response without `meta`.
- [ ] 3.6 Privacy: the exporter adds personal meta with labels; the eraser deletes personal meta only. Verify: integration tests for export and erase.

## 4. Backend: data filters

- [ ] 4.1 Add the `App\Http\Resources\Resource` base with `resolve()` and the `solo_booking/resource/<name>` filter. In core, `JsonResource` list, page and response paths call `resolve()`. Switch every app resource. Verify: unit test that a filter adds a field in single, list and page output; snapshot test that output is unchanged with no filter.
- [ ] 4.2 Add `SlotService::generate()` applying `solo_booking/slots`, used by `getMonthlySlots()` and `assertBookable()`. Verify: integration test that a removed slot is neither listed nor bookable (422).
- [ ] 4.3 Add `Pricing::amount()` applying `solo_booking/booking_amount` with fallback and logging, used in `PublicBookingService` and `BookingService`. Verify: unit tests for the discount and deposit math and an invalid return value.
- [ ] 4.4 Add `BookingMailer::deliver()` applying `solo_booking/email` (`false` skips). `sendReminder` returns bool and `ReminderService` fires `REMINDER_SENT` only when sent. Verify: integration tests for the appended footer and a stopped reminder.
- [ ] 4.5 Merge registered email placeholders into `placeholders()` and `email_placeholders`. Verify: integration test of the replaced value and the listed name.
- [ ] 4.6 Add `header` and `row` filters to the booking, client and payment exports. Verify: unit test of the added column and that a formula cell is disarmed.

## 5. UI: shared extension module

- [ ] 5.1 Add `@wordpress/hooks` as a dependency. Create `resources/js/lib/extend/` with `createExtensionPoints()` (fill store on `useSyncExternalStore`, ordering, unregister, private hooks), `<Slot>` (returns `null` when empty) and `<FillBoundary>`. Verify: Jest tests for ordering, late registration re-render, empty slot rendering nothing, a throwing fill logged and isolated, and isolation from `wp.hooks`.
- [ ] 5.2 Add screen and settings-section registries as plain stores in `lib/extend/`. Verify: Jest tests for registration and duplicate refusal.

## 6. UI: admin SDK and integration

- [ ] 6.1 Create `resources/js/sdk/admin.ts` building `window.soloBookingAdmin` (`apiVersion` from localized config, registration functions, components, layout, lib, hooks, `queryClient`, `packages`), imported first by `index.tsx`. Allow `sdk/` in the ESLint boundary config. Verify: Jest test that the SDK members are the same instances the app uses; `npm run lint:js` passes.
- [ ] 6.2 Change `config/routes.ts` to `getRoutes()` and `SCREEN_PATHS` to `screenPaths()`, with registered screens wrapped in `<Suspense>` (screen skeleton) and a screen error boundary with Retry. Verify: Jest tests for the lazy screen, a failed load with retry, an unknown-path redirect and menu sync for a registered path.
- [ ] 6.3 Place the slots `dashboard.main.after`, `bookings.toolbar`, `booking.details.after`, `service.details.after`, `client.profile.after` and `payments.side.after`. Verify: Jest render tests show each fill with its props.
- [ ] 6.4 Keep `meta` in the booking and service editors: `booking.editor.fields` and `service.editor.fields` slots, `setMeta`, unsaved-changes tracking, sending changed meta, and mapping 422 `meta.*` with focus. Verify: Jest tests for the save payload, server error and discard prompt.
- [ ] 6.5 Apply `solo-booking.booking.actions` in `BookingDetails`. Verify: Jest test that the button renders after the core actions and calls `onSelect` with the booking.
- [ ] 6.6 Settings: make `SectionId` a string, merge registered sections into `sections()`, render the section component with `{ values, setValue, errors }`, and keep search and unsaved markers working. Verify: Jest tests for save payload, search hit and 422 routing to the section.
- [ ] 6.7 Write `resources/js/sdk/types.d.ts` declaring both SDKs. Verify: `npm run typecheck` passes with a test file importing the types.

## 7. UI: visitor form SDK and integration

- [ ] 7.1 Create `resources/js/sdk/form.ts` building `window.soloBookingForm`, imported first by `frontend/frontend.tsx`. Verify: Jest test of SDK members and that it is separate from the admin instance.
- [ ] 7.2 In `frontend.tsx`, load `extension_styles` links after the core link and reveal after all load or fail (3s cap). Add the `extensions` layer in `styles/index.css`. Verify: Jest test of reveal timing with one failing link.
- [ ] 7.3 Add the slots `form.services.after`, `form.time.after`, `form.details.fields`, `form.details.after`, `form.payment.before`, `form.confirmation.after` and `form.manage.after`, with `design` in props. Verify: Jest render tests per view.
- [ ] 7.4 `useBookingFlow` keeps `meta` across steps, applies `solo-booking.form.validate` before submit, sends `meta`, and maps 422 `meta.*` into errors with focus. Verify: `useBookingFlow.test.tsx` cases for submit payload, a blocking validate filter, a server error and meta kept after going back.

## 8. Docs and fixture add-on

- [ ] 8.1 Write `docs/EXTENDING.md`: the registry methods, every PHP hook with its arguments, every JS filter and slot with its props, the SDK members, the webpack externals map, CSS layer rules (admin and form), the versioning policy, uninstall duties, and a minimal example add-on. Link it from README.md and CLAUDE.md. Verify: a docs test asserts every `HookName` constant and every slot name in source appears in EXTENDING.md.
- [ ] 8.2 Add the fixture plugin `tests/e2e/fixtures/solo-booking-test-addon/`, which registers a screen, a route, a setting, booking meta (public and personal), a fill in each admin and form slot, a booking action, a settings section and form styles. Install it in `bin/e2e-setup.sh`. Verify: the plugin activates without notices.

## 9. Tests: end to end

- [ ] 9.1 Add the e2e spec `extension-admin.spec.ts`: the add-on screen opens from the submenu (lazy), fills render, booking editor meta saves and shows its 422, the booking action, settings section save and search, and a throwing fill isolated. Verify: `npm run e2e -- --trace off extension-admin` passes.
- [ ] 9.2 Add the e2e spec `extension-form.spec.ts`: the public meta field is booked and stored, the validate filter blocks, the server error shows on the field, add-on styles apply inside the shadow root and are immune to theme CSS, and the form is usable at 390px and with the keyboard. Verify: `npm run e2e -- --trace off extension-form` passes.
- [ ] 9.3 Run the existing e2e suites with the fixture add-on inactive to confirm no change. Verify: full `npm run e2e -- --trace off` passes.

## 10. Verification

- [ ] 10.1 Full PHP suites: `composer test`, `composer test:integration`, `composer lint`. All pass.
- [ ] 10.2 Full UI checks: `npm run typecheck && npm run build && npm run lint:js && npm test`. All pass.
- [ ] 10.3 Visual comparison at 1920x972, 1366x768, 1024, 820 and 390 (`npm run visual:regress` with the add-on inactive). No baseline diffs.
- [ ] 10.4 Code review of the diff (`/code-review`), with findings fixed or answered.
- [ ] 10.5 `openspec validate extension-points --strict` passes.
