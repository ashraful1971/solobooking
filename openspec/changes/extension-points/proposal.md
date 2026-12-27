# Proposal: Extension points

## Why

A Pro add-on (and any other add-on) needs to add screens, fields, settings, data and behaviour to
Solo Booking without forking it. Today it can't:
- Nothing fires after boot.
- There is no `apply_filters` anywhere.
- Admin menus, REST routes and migrations are fixed lists.
- The admin routes are a static import.
- The visitor form is a closed Shadow DOM with no way in.

These names become a public contract the day an add-on ships against them. So they should be
designed once, small and consistent, before 1.0.0 is released. Adding a new extension point later
is allowed; renaming or removing one is not.

## What Changes

- **One PHP registration hook.** `solo_booking/register` passes a `Registry` object. An add-on
  declares everything there:
  - admin screens and their WordPress submenu entries
  - REST routes in its own namespace
  - container bindings
  - its own migrations, tracked separately from the core migrations
  - settings keys with a sanitizer
  - booking and service meta keys
  - admin and visitor-form scripts and styles
- **A short, fixed list of PHP filters** for changing core data, named in `HookName`:
  - every REST resource (`solo_booking/resource/{name}`)
  - the offered slots
  - the booking amount
  - outgoing emails and their template variables
  - the CSV exports
- **Booking meta and service meta.** New `sb_booking_meta` and `sb_booking_type_meta` tables. Only
  keys registered through the `Registry` are stored, sanitized and returned under `meta` in the REST
  responses, and optionally written from the visitor form. Personal keys are covered by WordPress's
  privacy export and erasure.
- **Admin SDK, `window.soloBookingAdmin`**, set up by the existing admin bundle before the app
  renders:
  - `registerScreen()` for routes. An add-on screen can be lazy-loaded.
  - named slots, filled with `registerFill()`
  - `addFilter` / `applyFilters` on a private hooks instance
  - `registerSettingsSection()`
  - the free components, layout, `lib` helpers, shared React context (the query client, the router)
    and the third-party packages, so an add-on bundle maps them with webpack `externals` instead
    of shipping copies

  Each fill renders inside an error boundary: a broken add-on cannot take a core screen down.
- **Visitor form SDK, `window.soloBookingForm`**:
  - named slots in every step
  - extra fields that write registered public booking meta, with server errors shown on the field
  - a validation filter
  - add-on stylesheets loaded inside the shadow root, in a new `extensions` cascade layer
- **Stable naming and versioning.**
  - PHP hooks: `solo_booking/<thing>`
  - JS filters: `solo-booking.<area>.<thing>`
  - slot names: `<area>.<place>`
  - one constant, `SOLO_BOOKING_EXTEND_API` (starts at `1`), raised only for a breaking change
- **`docs/EXTENDING.md`**, the single reference listing every hook, filter and slot, with a
  minimal example add-on.

## Non-goals

- A published npm package of the SDK or its types. The externals map and the `.d.ts` are documented
  and copied by the add-on for now.
- New visitor form designs from add-ons. Designs stay core CSS shells.
- Live price changes in the visitor form, such as showing a discount before the visitor books.
  The server filter decides what is charged; a quote endpoint is a later change.
- Building any Pro feature. This change only adds the points it plugs into.
- Google Calendar sync and other deferred roadmap items.

## Capabilities

### New Capabilities
- `extension-registry`: The PHP registration API:
  - the `solo_booking/register` action and the `Registry`
  - screens and menus, routes, bindings, settings keys, assets
  - add-on migrations with their own tracking
  - the API version
- `extension-hooks`: The PHP filters that change core data (resources, slots, amount, emails,
  exports) and the existing lifecycle actions, all named in `HookName`.
- `booking-meta`: The meta tables, key registration, sanitizing, REST input and output, and privacy
  export and erasure.
- `admin-extensions`: The admin SDK: screens, slots and fills, filters, settings sections, shared
  modules, error isolation and load order.
- `booking-form-extensions`: The visitor form SDK: step slots, meta fields, the validation filter
  and add-on styles inside the shadow root.

### Modified Capabilities
- `plugin-lifecycle`: The schema has seven tables (the two meta tables added).
- `admin-settings-api`: Settings keys registered by add-ons are writable too, validated by their own
  sanitizer.

## Impact

**PHP**
- `core/Foundation/Application.php`: fire `solo_booking/register` and run add-on migrations after
  the core ones.
- `core/Database/Migrator.php`: takes the name of the option that records which migrations ran.
- `core/Routing/Route.php`: each route keeps its own namespace.
- `core/Http/JsonResource.php`: the resource filter.
- New `app/Extend/Registry.php` and `app/Models/Concerns/HasMeta.php`, two migrations, and the
  `HookName` additions.
- Filters added in `SlotService`, `PublicBookingService`, `BookingService`, `Core\WordPress\Mailer`
  and the three exports.
- `RegisterAdminMenu`, `RegisterRestApi`, `EnqueueScriptsAdmin`, the form enqueue,
  `StoreOptionsRequest` and `OptionService`.
- `RegisterPrivacyHooks`: export and erase personal meta.

**UI**
- `resources/js/index.tsx`: install the SDK before render.
- New `resources/js/lib/extend/`: slots, fills, hooks and an error boundary, shared by both apps.
- `config/routes.ts` and `config/paths.ts` become filterable.
- The settings registry accepts add-on sections; `SectionId` becomes a string.
- `<Slot>` added at each named place in the admin screens and in each visitor form step.
- `frontend/frontend.tsx`: load add-on styles before revealing the form, and send `meta` with the
  booking.
- `frontend/styles/index.css`: new `extensions` layer.

**Tests**
- PHP unit tests for the `Registry`, `Migrator` options, filters and meta.
- Integration tests: meta round trip, add-on migrations, privacy.
- Jest tests for slots, fills, filters and the error boundary.
- A Playwright e2e test with a fixture add-on plugin that uses every point.
- `ArchitectureTest`: every hook name comes from `HookName`.

**Migrations and uninstall**
- Two new `Create*` migrations, appended at the end of the list.
- `uninstall.php` drops `sb_booking_meta` and `sb_booking_type_meta`.
- An add-on drops its own tables, options and meta keys in its own uninstall.

**V8 reference:** none. No visual change; slots render nothing when nothing fills them.
