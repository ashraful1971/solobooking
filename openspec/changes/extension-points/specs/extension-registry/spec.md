# Spec Delta

## Purpose

Gives add-ons such as Solo Booking Pro one documented place to declare what they add to the plugin
(screens, routes, bindings, migrations, settings, meta keys and assets) through a stable, versioned
PHP API.

## ADDED Requirements

### Requirement: One registration action
The plugin SHALL fire the action `solo_booking/register` exactly once per request, early during `plugins_loaded` and before any migration check. It SHALL pass one registration object. An add-on SHALL declare everything it adds through that object inside the action.

#### Scenario: Add-on loaded before or after the plugin
- **WHEN** an add-on hooks `solo_booking/register` from its main file, whether WordPress loads it before or after Solo Booking
- **THEN** its callback runs once and receives the registration object

#### Scenario: Plugin inactive
- **WHEN** Solo Booking is not active
- **THEN** the action never fires and the add-on's callback does not run

#### Scenario: Registering too late
- **WHEN** code calls a registration method after `solo_booking/register` has finished
- **THEN** the call is ignored and a `_doing_it_wrong` notice names the method

### Requirement: Extension API version
The plugin SHALL define the constant `SOLO_BOOKING_EXTEND_API` as an integer, starting at `1`. It SHALL raise the constant only when an existing hook, filter, slot, SDK member or registration method changes or is removed in a breaking way. Adding a new one SHALL NOT raise it.

#### Scenario: Add-on checks compatibility
- **WHEN** an add-on built for API `1` runs on a plugin version that only added new points
- **THEN** `SOLO_BOOKING_EXTEND_API` is still `1`

### Requirement: Add-on admin screens
The registration object SHALL accept an admin screen with a path, a menu label, a capability and a position. The plugin SHALL add a WordPress submenu entry under Solo Booking that links to `admin.php?page=solo-booking#<path>`, shown only to users with that capability. A path that a core screen or an earlier registration already uses SHALL be rejected.

#### Scenario: Screen registered
- **WHEN** an add-on registers path `/reports`, label "Reports", capability `manage_options`, position 35
- **THEN** an administrator sees "Reports" in the Solo Booking submenu between the entries with positions below and above 35, and it links to `#/reports`

#### Scenario: Duplicate path
- **WHEN** an add-on registers path `/bookings`
- **THEN** no menu entry is added and a `_doing_it_wrong` notice names the path

#### Scenario: User without capability
- **WHEN** a user without the screen's capability opens the admin
- **THEN** the entry is not shown

### Requirement: Add-on REST routes
The registration object SHALL accept a REST namespace and a callback that declares routes with the plugin's router, including middleware, form requests and controllers. Those routes SHALL be served under the add-on's namespace. The namespace `solo-booking/v1` SHALL be reserved for core.

#### Scenario: Add-on route served
- **WHEN** an add-on registers namespace `solo-booking-pro/v1` with `GET /coupons` behind the admin middleware
- **THEN** `GET /wp-json/solo-booking-pro/v1/coupons` answers an administrator and answers 403 to an anonymous request

#### Scenario: Core namespace refused
- **WHEN** an add-on registers routes under `solo-booking/v1`
- **THEN** none of them is registered and a `_doing_it_wrong` notice is raised

#### Scenario: Core routes unchanged
- **WHEN** an add-on registers routes
- **THEN** every core route still answers under `solo-booking/v1`

### Requirement: Container bindings
The registration object SHALL let an add-on bind an interface or class to its own implementation. From then on, anything resolved from the plugin's container SHALL receive the add-on's implementation.

#### Scenario: Payment gateway replaced
- **WHEN** an add-on binds the payment gateway contract to its own class
- **THEN** booking services resolved afterwards use the add-on's class

### Requirement: Add-on migrations
The registration object SHALL accept an add-on id, its schema version and an ordered list of migrations. When the stored version for that id differs, the plugin SHALL run those migrations after the core migrations, recording them under that id's own records, apart from the core records.

#### Scenario: First request with the add-on
- **WHEN** an add-on with id `solo_booking_pro`, version `1.0.0` and two migrations is active for the first time
- **THEN** both run after the core migrations, they are recorded under `solo_booking_pro`, and its stored version becomes `1.0.0`

#### Scenario: Add-on reinstalled after its uninstall
- **WHEN** the add-on's uninstall deleted its tables and its own records, and the add-on is installed again
- **THEN** its migrations run again and recreate its tables, and the core records are untouched

#### Scenario: Add-on migration fails
- **WHEN** one of the add-on's migrations throws
- **THEN** the error is logged, the add-on's version is not stored, core keeps working and the next request tries again

#### Scenario: Core update without add-on changes
- **WHEN** the plugin version changes and the add-on's version does not
- **THEN** add-on migrations do not run again

### Requirement: Add-on settings keys
The registration object SHALL accept a settings key with a sanitizer, a default value and whether it is a secret. Registered keys SHALL be read and written through the plugin's options endpoint like core keys. A key that clashes with a core key or an earlier registration SHALL be rejected.

#### Scenario: Key registered
- **WHEN** an add-on registers `pro_reminder_sms` with default `false`
- **THEN** `GET options` includes it with value `false` until it is saved

#### Scenario: Secret key
- **WHEN** an add-on registers `pro_sms_token` as a secret and it is saved
- **THEN** `GET options` returns it as an empty string

#### Scenario: Core key clash
- **WHEN** an add-on registers `currency`
- **THEN** the registration is ignored and a `_doing_it_wrong` notice names the key

### Requirement: Add-on assets
The registration object SHALL accept admin scripts and styles, and visitor-form scripts and styles. Admin assets SHALL load only on Solo Booking admin pages and after the admin bundle. Visitor-form scripts SHALL load only where the booking form is rendered and after the form bundle. A script MAY name a text domain and a translations path for its strings.

#### Scenario: Admin script order
- **WHEN** an add-on registers an admin script
- **THEN** on a Solo Booking admin page it is printed after the admin bundle and before the admin app renders, and it is not printed on other admin pages

#### Scenario: Visitor form script
- **WHEN** a page with the booking form loads and an add-on registered a visitor-form script
- **THEN** the script is printed after the form bundle; on a page without the form it is not printed

#### Scenario: Translations
- **WHEN** an add-on script names text domain `solo-booking-pro` and a languages path
- **THEN** that script's strings are translated from the add-on's files
