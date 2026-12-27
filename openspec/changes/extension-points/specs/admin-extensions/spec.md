# Spec Delta

## Purpose

Lets add-on scripts extend the React admin app: add screens, place UI in named slots, change
documented values through filters and add settings sections. Add-ons reuse the free plugin's
components and shared state, so their bundles carry only their own code.

## ADDED Requirements

### Requirement: Admin SDK is available before the app renders
On Solo Booking admin pages, the admin bundle SHALL define `window.soloBookingAdmin` before any add-on admin script runs. It SHALL render the app only after the page's scripts have run. The SDK SHALL expose `apiVersion`, equal to `SOLO_BOOKING_EXTEND_API`. The existing `window.soloBooking` configuration object SHALL keep its current shape.

#### Scenario: Registration at load time
- **WHEN** an add-on admin script calls `soloBookingAdmin.registerFill(...)` at the top level
- **THEN** the fill is present on the first render, with no flash of the screen without it

#### Scenario: Version check
- **WHEN** an add-on reads `soloBookingAdmin.apiVersion`
- **THEN** it equals the PHP constant `SOLO_BOOKING_EXTEND_API`

### Requirement: Add-on screens
`registerScreen({ path, label, component, match? })` SHALL add a route inside the admin shell, with the same header, layout preferences, page title and focus handling as core screens. `component` MAY be lazy-loaded. While it loads, the shell SHALL show its standard loading state. Opening the path SHALL mark the matching WordPress submenu entry as current.

#### Scenario: Screen opens
- **WHEN** an add-on registered `/reports` in PHP and in JS and the owner clicks "Reports"
- **THEN** the add-on component renders inside the shell, the document title is "Reports ‹ …", and "Reports" is the current submenu item

#### Scenario: Lazy screen
- **WHEN** the component is lazy and its file has not loaded yet
- **THEN** the standard loading skeleton shows until it loads, and the add-on's file is requested only when the screen is opened

#### Scenario: Lazy screen fails to load
- **WHEN** the add-on's file fails to download
- **THEN** the screen shows the standard error state with a Retry button, and the rest of the admin keeps working

#### Scenario: Unknown path
- **WHEN** the URL is `#/reports` and no screen registered that path
- **THEN** the admin redirects to the dashboard, as for any unknown path

#### Scenario: Keyboard and focus
- **WHEN** the owner navigates to an add-on screen with the keyboard
- **THEN** focus moves to the screen heading, as it does for core screens

### Requirement: Named slots
Core screens SHALL render a slot at each of these places, passing the listed props. Each slot name is stable:
- `dashboard.main.after`
- `bookings.toolbar`
- `booking.details.after` ({ booking })
- `booking.editor.fields` ({ booking, meta, setMeta, errors })
- `service.details.after` ({ service })
- `service.editor.fields` ({ service, meta, setMeta, errors })
- `client.profile.after` ({ client })
- `payments.side.after`

#### Scenario: Empty slot
- **WHEN** nothing fills a slot
- **THEN** it renders no element, and the screen's markup and visuals are unchanged

#### Scenario: Fill with props
- **WHEN** an add-on fills `booking.details.after` with a component that shows `booking.meta.pro_zoom`
- **THEN** the booking dialog shows it after the core sections, for whichever booking is open

#### Scenario: Responsive
- **WHEN** a screen with a filled slot is shown at 390px wide
- **THEN** the fill gets the full width of its column and causes no horizontal scrolling of the shell

### Requirement: Fills are ordered and removable
`registerFill(slot, { id, component, order })` SHALL add a fill. Fills in one slot SHALL render by ascending `order` (default 10), then by registration order. `unregisterFill(slot, id)` SHALL remove one. Registering or removing a fill after the app has rendered SHALL update the slot without a reload. Fills SHALL come after the core content in DOM and tab order.

#### Scenario: Order
- **WHEN** fills A (order 20) and B (order 5) are registered in that order
- **THEN** B renders before A

#### Scenario: Late registration
- **WHEN** a fill is registered after the app rendered
- **THEN** it appears in its slot right away

#### Scenario: Tab order
- **WHEN** the owner tabs through a slot with two fills
- **THEN** focus reaches the core controls first, then the fills in their rendered order

### Requirement: A failing fill cannot break a screen
Each fill and each add-on screen SHALL render inside its own error boundary. When one throws, only that fill SHALL disappear, or only that screen SHALL show the standard error state. The error SHALL be logged to the console with the fill's id.

#### Scenario: Fill throws
- **WHEN** a fill in `booking.details.after` throws during render
- **THEN** the booking dialog still shows every core section and other fills, and the console names the failing fill's id

### Requirement: Meta fields in editors
The `booking.editor.fields` and `service.editor.fields` fills SHALL receive the record's current `meta`, a `setMeta(key, value)` function and the `errors` map for meta keys. The editor SHALL send the meta that was changed with its normal save. It SHALL count meta changes as unsaved changes and show a 422 meta error on its key.

#### Scenario: Save with meta
- **WHEN** a fill calls `setMeta('pro_zoom', 'https://zoom.us/j/1')` and the owner saves
- **THEN** the save request carries `meta: { "pro_zoom": "https://zoom.us/j/1" }` and the dialog closes on success

#### Scenario: Server rejects the value
- **WHEN** the save answers 422 with `errors["meta.pro_zoom"]`
- **THEN** the dialog stays open, the fill receives `errors.pro_zoom` with the message, and focus moves to the first invalid field

#### Scenario: Unsaved changes
- **WHEN** a fill changed meta and the owner tries to close the editor
- **THEN** the editor asks to discard changes, as for core fields

### Requirement: Filters
The SDK SHALL expose `addFilter(name, namespace, callback, priority)`, `removeFilter(name, namespace)` and `applyFilters(name, value, ...args)` on an instance of its own, separate from WordPress's global hooks. Core SHALL apply `solo-booking.booking.actions` to the extra action buttons `{ id, label, onSelect }` in the booking details, passing the booking. Filter names SHALL follow `solo-booking.<area>.<thing>`.

#### Scenario: Booking action added
- **WHEN** an add-on adds `{ id: 'pro-sms', label: 'Send SMS', onSelect }` to `solo-booking.booking.actions`
- **THEN** the booking details show a "Send SMS" button after the core action buttons, and pressing it calls `onSelect` with the booking

#### Scenario: Isolated from WordPress hooks
- **WHEN** another plugin adds a filter with the same name to `wp.hooks`
- **THEN** it has no effect on Solo Booking

### Requirement: Add-on settings sections
`registerSettingsSection({ id, group, label, icon, intro, fields, component })` SHALL add a section to the Settings screen's navigation, search and unsaved-changes tracking. Its component receives values, a setter and errors for its fields. Each field key SHALL be a settings key registered in PHP. The shared Save button SHALL save them together with core settings in one request.

#### Scenario: Section saved
- **WHEN** the owner changes `pro_reminder_sms` in an add-on section and presses Save
- **THEN** one `POST options` request carries it with any core changes, and the section shows no unsaved marker afterwards

#### Scenario: Search
- **WHEN** the owner searches for a word from the add-on field's search terms
- **THEN** the add-on field appears in the results and opens its section

#### Scenario: Validation error
- **WHEN** the save answers 422 for `pro_reminder_sms`
- **THEN** the Settings screen opens the add-on section and shows the message on that field

### Requirement: Shared modules for add-on bundles
The SDK SHALL expose:
- the admin components (atoms, molecules, organisms)
- the page layout
- the API client, query keys, and the money, date and formatting helpers
- the shared hooks
- the app's query client
- the packages the app bundles, under `packages`, keyed by package name (`@tanstack/react-query`, `react-router`, the Radix packages, `class-variance-authority`)

These SHALL be the same instances the app uses.

#### Scenario: Shared query cache
- **WHEN** an add-on screen uses `packages['@tanstack/react-query'].useQueryClient()` and invalidates the core bookings query key
- **THEN** the core bookings list refetches

#### Scenario: Shared router
- **WHEN** an add-on fill calls the shared router's `navigate('/bookings')`
- **THEN** the admin moves to the Bookings screen without a page reload

#### Scenario: Core component reused
- **WHEN** an add-on renders the shared `Button` with `variant="primary"`
- **THEN** it looks and behaves exactly like core primary buttons

### Requirement: Add-on styles stay inside the admin layers
Add-on admin stylesheets SHALL load after the core admin stylesheet. When they use the documented cascade layers and the `#solo-booking` / `#solo-booking-portal` scope, they SHALL get the same isolation from WordPress admin CSS as core styles. Animations in fills that use the shared motion helpers SHALL respect reduced motion.

#### Scenario: Isolation
- **WHEN** WordPress admin CSS styles `button` globally and an add-on fill renders a shared `Button`
- **THEN** the fill's button looks the same as a core button

#### Scenario: Reduced motion
- **WHEN** the system asks for reduced motion and an add-on screen is loading
- **THEN** the loading skeleton does not animate, as on core screens
