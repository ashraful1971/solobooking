# Design: Extension points

## Context

See proposal.md for why. The current state that shapes the approach:

- `Application::boot()` registers hooks and shortcodes from fixed lists in `bootstrap/app.php`. Nothing
  fires after it, and `maybeUpgrade()` runs on `plugins_loaded` (priority 10).
- `Migrator` records the short class names of run migrations in the single option `sb_migrations`.
- `Route` has one static namespace (`Route::setNamespace('solo-booking/v1')`), which every route uses
  when it is registered on `rest_api_init`.
- `RegisterAdminMenu` loads `config/menu.php`. Core submenus have no position.
- Admin: `index.tsx` renders on `domReady` from the footer bundle `solo-booking-bundle`. Its routes
  are a static array (`config/routes.ts`), and `SCREEN_PATHS` drives the WordPress menu sync.
  `@tanstack/react-query`, `react-router`, Radix and `cva` are bundled in. React comes from
  `wp-element`.
- The Settings screen has a static registry (`features/settings/registry.ts`) with a `SectionId` union.
- Visitor form: `frontend/frontend.tsx` mounts on `domReady` into a closed shadow root. One `<link>`
  is loaded, then the form is revealed. The script handle is `solo-booking-frontend-script`.
- `window.soloBooking` is already the localized config object in both apps. It stays as it is.
- Frontend boundaries: `features → shared → layout → components → hooks → lib`. `frontend/` shares
  only `lib/` and `types/`.

## Goals / Non-Goals

**Goals**
- An add-on author learns two things: the PHP `Registry` and the JS SDK. Everything else is a filter
  or a slot listed in one document.
- No behaviour change when no add-on is active. Every slot is empty and every filter returns its
  input.
- The names are frozen from 1.0.0. New points can be added later without raising the API version.

**Non-Goals**
- An abstraction over WordPress hooks. Add-ons use `add_filter` / `add_action` directly, with
  `HookName` constants.
- Letting add-ons replace core screens or components. They add things; they don't override.

## Decisions

### D1. One registration action with a `Registry` object

`Application::boot()` adds `plugins_loaded` priority 1. At that point the plugin fires
`do_action( HookName::REGISTER, $registry )` and then locks the registry. `maybeUpgrade` (priority
10) then runs the core migrations, followed by each add-on's.

```php
add_action( 'solo_booking/register', function ( \Techimium\SoloBooking\App\Extend\Registry $sb ) {
	$sb->screen( '/reports', __( 'Reports', 'solo-booking-pro' ), 'manage_options', 35 );
	$sb->routes( 'solo-booking-pro/v1', function () { require __DIR__ . '/routes/api.php'; } );
	$sb->bind( PaymentGateway::class, ProGateway::class );
	$sb->migrations( 'solo_booking_pro', '1.0.0', [ CreateCouponsTable::class ] );
	$sb->setting( 'pro_reminder_sms', [ 'default' => false, 'sanitize' => 'rest_sanitize_boolean' ] );
	$sb->meta( 'booking', 'pro_zoom', [ 'label' => 'Zoom link', 'sanitize' => 'esc_url_raw', 'rest' => true ] );
	$sb->emailPlaceholder( 'coupon_code', __( 'Coupon', 'solo-booking-pro' ), fn ( $booking ) => … );
	$sb->adminScript( 'solo-booking-pro', $url . 'build/admin.js', [ 'text_domain' => 'solo-booking-pro', 'translations' => $langDir ] );
	$sb->adminStyle( 'solo-booking-pro', $url . 'build/admin.css' );
	$sb->formScript( 'solo-booking-pro-form', $url . 'build/form.js' );
	$sb->formStyle( $url . 'build/form.css' );
} );
```

`Registry` lives in `app/Extend/Registry.php` (a new folder, added to CONVENTIONS.md). It is a
container singleton. Each method checks its input and refuses clashes with `_doing_it_wrong`. Core
reads it back through getters: `screens()`, `routeGroups()`, `migrationSets()`, `settings()`,
`meta( $type )`, `placeholders()`, `assets( $place )`.

*Rejected: one filter per list* (`solo_booking/admin_menus`, `solo_booking/migrations`, …).
- It spreads the API across a dozen names.
- It can't detect a clash, such as a duplicate path or key, or a core key being overwritten.
- It doesn't control timing: a filter runs whenever core happens to read the list.

The registry gives one discoverable surface, checks every entry, and keeps one clear moment where
registration happens.

*Rejected: a `solo_booking/loaded` action that passes `$app`.* It exposes the whole container and
everything in it as public API, which is impossible to keep stable. `bind()` is the only part of
the container an add-on gets.

### D2. Add-on migrations are tracked per add-on

- `Migrator::__construct( string $option = self::OPTION )` takes the name of the option that
  records which migrations ran.
- `migrations( $id, $version, $classes )` stores a set.
- `maybeUpgrade` then, for each set whose `{id}_db_version` differs, runs
  `new Migrator( "{$id}_migrations" )`, catching and logging failures one set at a time.

The core check is unchanged.

*Rejected: appending add-on migrations to the core list.*
- They would never run when only the add-on updates, because `sb_db_version` follows the core
  version.
- Their names would stay recorded in `sb_migrations` after the add-on's uninstall, so a reinstall
  would not recreate its tables.

### D3. Routes keep their own namespace

`Route` captures the namespace on each route when it is created. `group()` accepts a `namespace`
option. `Registry::routes( $ns, $cb )` wraps the callback in `Route::group( [ 'namespace' => $ns ] )`
and refuses `solo-booking/v1`. `RegisterRestApi` registers the core routes and the add-on routes
the same way.

*Rejected: add-ons call `register_rest_route` themselves.* They would lose the middleware, form
requests and controller injection that make routes cheap to write.

### D4. Screens: PHP owns the menu entry, JS owns the component

A WordPress submenu can only come from PHP, and the component can only come from JS, so each side
declares its own half:
- `Registry::screen()` makes a generic `ExtensionScreen` menu, added after `config/menu.php`.
- Core submenus get fixed positions 10, 20, … 60, so add-on positions can fall between them.
- In JS, `registerScreen()` adds a route.
- `SCREEN_PATHS` becomes `screenPaths()`, which returns the core paths plus the registered ones, so
  menu sync and unknown-path redirects keep working.

*Rejected: a JS-only screen with a menu injected into the DOM.* It is fragile against WordPress
menu markup, and has no capability check.

### D5. Resources filter through an app-level base class

New `App\Http\Resources\Resource extends Core\Http\JsonResource`, with
`resolve(): array` returning `apply_filters( HookName::RESOURCE . static::name(), $this->toArray(), $this->resource )`.
- `name()` is the short class name without `Resource`, in snake_case.
- In core, `collection()`, `page()`, `response()` and `jsonSerialize()` call `resolve()`. Its
  default implementation returns `toArray()`.
- Every app resource switches to `extends Resource`.

This keeps `core/` free of plugin hook names, as ArchitectureTest requires.

### D6. Data filters live at one point each

| Filter | Single point |
|---|---|
| `solo_booking/slots` | New private `SlotService::generate()`, used by `getMonthlySlots()` (before caching) and `assertBookable()` |
| `solo_booking/booking_amount` | New `Pricing::amount( BookingType, array $meta, string $source ): int`, called by `PublicBookingService` and `BookingService` instead of `$bookingType->price`. A bad return value logs and falls back to the price. |
| `solo_booking/email` | New private `BookingMailer::deliver( $kind, $booking, … )` that every send goes through. Returning `false` skips the send, and the method returns `bool`, so `ReminderService` fires `REMINDER_SENT` only when sent. |
| `solo_booking/export/{name}/header`, `…/row` | `header()` / `row()` of `BookingExport`, `ClientExport` and `PaymentExport`. Cells still pass through `Csv::cell`. |

Email placeholders come from the registry and are merged into `BookingMailer::placeholders()`. The
names list in `OptionResource` gets the registered names appended.

*Rejected: filters inside `SlotGenerator`, `Core\WordPress\Mailer` and `Csv`.* Those are generic or
too low-level: they don't know the service, the email kind or the record.

### D7. Meta storage

Two migrations, `CreateBookingMetaTable` and `CreateBookingTypeMetaTable`, are appended after
`CreatePaymentsTable`. Each table has:
- `id`
- `<parent>_id`, a foreign key with `ON DELETE CASCADE`
- `meta_key varchar(191)`
- `meta_value longtext`
- a unique key on (`<parent>_id`, `meta_key`)

That means one value per key. Values are stored with `maybe_serialize`.

A model concern `HasMeta` adds `meta()` (`hasMany`), `getMeta( $key )` and
`syncMeta( array $values )`. `syncMeta` upserts the keys it is given and deletes the `null` ones.
Admin lists eager-load `with( 'meta' )`.

Request handling:
- `StoreBookingRequest`, `BookingTypeRequest` and `PublicBookingRequest` accept `meta`.
- A shared `MetaInput` helper drops unregistered keys, or non-public keys for visitors, then runs
  each sanitizer. A `WP_Error` becomes a 422 error under `meta.<key>`.
- The cleaned array rides on the DTO.
- Services call `syncMeta()` inside the same `SlotGuard` transaction as the booking write. Service
  meta is written in the service save. A failure therefore leaves nothing behind.

Resources:
- `BookingResource` and `BookingTypeResource` add `meta`: the registered keys marked `rest`, cast to
  an object.
- Visitor resources don't add it.

Privacy:
- The `RegisterPrivacyHooks` exporter adds the personal keys, with their labels, to each booking's
  item.
- The eraser deletes those rows.

*Rejected: one polymorphic `sb_meta` table.* It can't have real foreign keys, so cascades would
have to be written by hand.

*Rejected: a JSON `extra` column on each table.* A single key can't be indexed or queried.

*Rejected: WordPress's own `add_metadata()` API.* It needs tables named `{prefix}{type}meta` with
WordPress's columns, and has no foreign keys.

### D8. Settings keys

`StoreOptionsRequest::rules()` and `filters()` merge in `Registry::settings()`. A registered key's
`sanitize` callback replaces `clean()`; a `WP_Error` adds to `$errors`, so it is validated before
anything is stored.

In `OptionService`:
- `save()` treats registered secrets like `OptionName::SECRETS`.
- `all()` adds registered keys that aren't saved yet with their default value, so `GET options`
  always lists them.

### D9. One slot/fill/hooks module for both apps

New `resources/js/lib/extend/`, which both apps may import:
- `createExtensionPoints()` returns a store of fills keyed by slot name, read through
  `useSyncExternalStore`. Late registration therefore re-renders.
- It also returns a private hooks instance from `@wordpress/hooks`' `createHooks()`. This adds the
  small `wp-hooks` script as a dependency.
- `<Slot name props>` renders sorted fills, each inside `<FillBoundary id>`, an error boundary that
  logs `[solo-booking] fill "<id>" in "<slot>" failed` and renders nothing.
- An empty slot returns `null`, with no wrapper element.

The admin app creates its own instance and the form creates another, so form scripts can't affect
the admin.

*Rejected: `@wordpress/components` SlotFill.* It pulls in a large package and its CSS, and slots
can't render fills across the shadow root boundary without extra wiring.

*Rejected: `@wordpress/plugins`' `registerPlugin`.* It is built for the block editor, and it
re-renders whole plugin trees rather than per-place fills.

### D10. SDK globals and load order

`resources/js/sdk/admin.ts` builds `window.soloBookingAdmin`, and `resources/js/sdk/form.ts` builds
`window.soloBookingForm`. Each is imported first by its entry (`index.tsx`, `frontend/frontend.tsx`).
`sdk/` sits at entry level, outside the boundary chain, so it may import components, layout and
lib. Screen and settings-section registries are plain stores in `lib/extend/`, which
`config/routes.ts` and `features/settings` read. So no feature imports `sdk/`.

Load order:
- WordPress prints add-on scripts after their dependency, the bundle, and all of them in the
  footer.
- The apps already mount on `domReady`, after every footer script has run.
- So top-level registrations are in place before the first render, with no extra signalling.

The admin SDK contains:

```ts
soloBookingAdmin = {
  apiVersion, registerScreen, registerFill, unregisterFill,
  addFilter, removeFilter, applyFilters, registerSettingsSection,
  components: { …atoms, …molecules, …organisms }, layout: { PageLayout },
  lib: { api, queryKeys, money, format, dates, toast }, hooks: { … },
  queryClient,
  packages: { '@tanstack/react-query', 'react-router', '@radix-ui/react-dialog', …, 'class-variance-authority' },
};
```

An add-on's webpack config maps these with `externals`, as documented in EXTENDING.md:

```js
externals: {
  '@solo-booking/admin': 'soloBookingAdmin',
  '@tanstack/react-query': [ 'soloBookingAdmin', 'packages', '@tanstack/react-query' ],
  'react-router': [ 'soloBookingAdmin', 'packages', 'react-router' ],
}
```

Add-on screens use `React.lazy( () => import( './Reports' ) )`, and webpack's
`publicPath: 'auto'` loads the chunk from the add-on's own folder. Core wraps every route element
in `<Suspense fallback={ <ScreenSkeleton/> }>` and a screen error boundary with Retry.

`resources/js/sdk/types.d.ts` declares both SDKs, for add-ons to copy.

*Rejected: splitting a separate `solo-booking-sdk` script.* It means one more request and a second
entry with no benefit: the app bundle has to load on these pages anyway.

*Rejected: putting the SDK on `window.soloBooking`.* That object is the localized config, and
`wp_localize_script` replaces it.

### D11. Admin integration points

- **Routes:** `config/routes.ts` exports `getRoutes()`, which returns core plus registered.
  `index.tsx` maps them.
- **Settings:** `SectionId` becomes `string`.
  - `sections()` returns core plus registered sections.
  - `SettingsScreen` renders `section.component` for registered ones, passing
    `{ values, setValue, errors }` from the existing draft reducer, keyed by field key.
  - Search and unsaved markers already work from `fields`.
- **Editors:**
  - The booking and service forms keep `meta` in their values.
  - `<Slot name="booking.editor.fields">` and `<Slot name="service.editor.fields">` sit after the
    question fields.
  - Changed meta is sent with the save, and 422 `meta.*` errors are mapped back.
- **Detail slots:** placed at the end of `BookingDetails`, `ServiceDetails`, `ClientProfile`,
  `PaymentsSide`, the dashboard main column and the bookings toolbar.
- **Actions:** `BookingDetails` renders
  `applyFilters( 'solo-booking.booking.actions', [], booking )` as buttons after the core ones.
- **Styles:**
  - Add-on CSS is enqueued after `solo-booking-style`.
  - EXTENDING.md documents the admin layer order (`theme, base, components, utilities`), and that
    add-on rules must sit in `@layer components` or `@layer utilities`, scoped to `#solo-booking`
    or `#solo-booking-portal`, using design tokens (`var(--…)`).

### D12. Visitor form integration

- **PHP:** `BookingForm` (shortcode) and the block render path localize
  `soloBooking.extension_styles` (the registered form style URLs), and enqueue registered form
  scripts with `solo-booking-frontend-script` as their dependency.
- **`frontend.tsx`:** appends one `<link>` per add-on style after the core link, and reveals the
  form once every link has loaded or failed (the same 3s cap).
- **`styles/index.css`:** the layer order becomes `reset, base, components, designs, extensions`.
- **`useBookingFlow`:** keeps `meta` in its state.
  - `setMeta` is passed to fills.
  - The details submit runs `applyFilters( 'solo-booking.form.validate', errors, { details, meta } )`.
  - The request body gets `meta`.
  - 422 `meta.*` errors map into `errors`.
- **Slots:** placed at the end of each view, with `form.details.fields` after the question fields
  and before the submit row.

### API contract changes

| Endpoint | Change |
|---|---|
| `POST/PUT bookings`, `POST/PUT booking_types` | Request: optional `meta` object (key → value, `null` deletes). Response: `meta` object. |
| `GET bookings`, `GET bookings/{id}`, `GET booking_types…` | Response: `meta` object (keys registered with `rest`). |
| `POST` public booking | Request: optional `meta` (only public keys are kept). 422: `errors["meta.<key>"]`. |
| `GET options` | Includes registered settings keys (secrets empty). `email_placeholders` appends registered names. |
| `POST options` | Accepts registered keys. 422 on their sanitizer errors. |
| Any resource | Can gain fields via `solo_booking/resource/<name>`. Nothing changes when nothing is hooked. |
| Add-on namespaces | New namespaces under `/wp-json/<addon>/v1/…`. |

## Risks / Trade-offs

- **[Risk] The public API freezes internals** such as component props and `lib` signatures exposed
  in the SDK.
  → Expose only what is listed in `sdk/types.d.ts`, and document that anything else is private.
  Changing a listed member means raising `SOLO_BOOKING_EXTEND_API`.
- **[Risk] An add-on filter makes the slot list inconsistent with the cache.**
  → The filter runs before caching. EXTENDING.md says to call `SlotService::flushCache()` when the
  add-on's inputs change.
- **[Risk] A slow or broken add-on stylesheet delays the visitor form.**
  → Same 3s reveal cap, and errors reveal immediately.
- **[Risk] A version mismatch, such as Pro built for a newer API.**
  → Pro checks `SOLO_BOOKING_EXTEND_API`, shows its own notice and skips registering.
- **[Trade-off] `wp-hooks` becomes a dependency of the visitor form script.** It is about 2 kB gzip
  and shared with other plugins when already on the page.
- **[Trade-off] Short migration class names must be unique within one add-on's set**, not across
  sets, because each set has its own record.

## Migration Plan

- The plugin is unreleased, so there is no data migration. The two new `Create*` migrations run
  through the normal upgrade check on existing dev sites.
- `uninstall.php` adds the two tables.
- Rollback means reverting the change. Nothing outside the plugin's tables and options is written.

## Open Questions

- Whether to publish the SDK types and externals map as an npm package once a second add-on exists.
  This changes no names.

## Known deviations from V8

None. No screen changes visually: empty slots render nothing.
