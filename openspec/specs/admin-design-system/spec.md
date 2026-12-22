# admin-design-system Specification

## Purpose

TBD - created by archiving change v8-design-system. Update Purpose after archive.

## Requirements

### Requirement: Admin app renders inside the native WordPress shell
Every plugin admin screen SHALL render inside the native WordPress admin: the WP admin bar,
sidebar menu, folded menu, mobile menu toggle, admin notices and footer SHALL stay visible and
working, and the plugin SHALL NOT hide or restyle them. A screen whose content is shorter than
the viewport SHALL NOT show a vertical page scrollbar.

#### Scenario: Sidebar and admin bar stay visible
- **WHEN** the owner opens any plugin screen at 1366×768
- **THEN** `#wpadminbar` and `#adminmenuwrap` are displayed and the plugin workspace starts to the right of the sidebar

#### Scenario: Folded menu
- **WHEN** the owner collapses the WP menu on a plugin screen at 1366×768
- **THEN** the sidebar is folded, the workspace re-centres in the wider content area and no element overlaps the sidebar

#### Scenario: Phone menu toggle
- **WHEN** the owner opens a plugin screen at 390×844 and taps the WP menu toggle
- **THEN** the native WP menu opens and the plugin workspace has no horizontal page scroll

#### Scenario: Short page has no scrollbar
- **WHEN** a plugin screen renders content shorter than the viewport at 1920×972
- **THEN** `document.documentElement.scrollHeight` is not greater than the viewport height

### Requirement: WordPress menu highlight and title follow the in-app route
When the in-app route changes, the plugin SHALL mark the matching Solo Booking submenu item as
current (WP `current` class and `aria-current="page"`) and unmark the others, and SHALL set the
document title to the screen name followed by "Solo Booking".

#### Scenario: Navigate from the dashboard to bookings
- **WHEN** the owner is on the Dashboard and activates an in-app link to Bookings
- **THEN** only the Bookings submenu item is current, it has `aria-current="page"`, and the document title starts with "Bookings"

#### Scenario: Legacy settings URL
- **WHEN** the owner opens `#/options`
- **THEN** the Settings screen shows and the Settings submenu item is current

### Requirement: Plugin admin styles do not leak into WordPress chrome
Plugin admin CSS SHALL only style elements inside the plugin app root and its overlay host, except
font registration, inert custom properties and the plugin screen's page background colour. Plugin
CSS SHALL load only on plugin admin screens.

#### Scenario: WP chrome computed styles unchanged
- **WHEN** a plugin screen is rendered with and without the plugin stylesheet
- **THEN** the computed styles of the admin bar, sidebar menu items, an admin notice (including one containing elements with classes such as `hidden`, `block`, `flex`, `fixed`) and the footer are identical, apart from the body background colour

#### Scenario: Page scrollbar untouched
- **WHEN** a plugin screen is rendered
- **THEN** no stylesheet rule from the plugin targets `::-webkit-scrollbar` outside the app root

#### Scenario: Other admin screens
- **WHEN** the owner opens Posts or Settings → General
- **THEN** no plugin stylesheet or font stylesheet is loaded on that page

### Requirement: WordPress admin styles do not leak into the plugin
Controls and text inside the plugin app root and its overlays SHALL take their appearance only from
the plugin design system, even though WordPress admin form and common styles are loaded on the
page.

#### Scenario: Text input inside the app
- **WHEN** a plugin text input, select, textarea, checkbox-based switch and button render on a plugin screen with WP `forms.css` loaded
- **THEN** their border colour, padding, height, radius, font family, font size and box shadow equal the design-system token values, not WP's

#### Scenario: Headings and links inside the app
- **WHEN** a plugin `h1`, `h2`, `p` and `a` render inside the app root
- **THEN** their font size, weight, margin and colour equal the design-system values

### Requirement: Design tokens are the single source of visual values
Colours, typography, spacing, radii, shadows, z-index and motion values used by shared components
SHALL come from the design-system tokens, so that changing a semantic token changes every component
that uses it. Shared components and app layout SHALL NOT use static inline style values.

#### Scenario: Overriding a semantic token
- **WHEN** a test overrides the semantic primary colour token on the app root
- **THEN** the primary button and the selected filter tab underline render in the new colour without other changes

#### Scenario: Inline styles in shared components are rejected
- **WHEN** a component under `components/` or `layout/` passes a static `style` prop
- **THEN** `npm run lint:js` fails

### Requirement: Bundled fonts independent of the active theme
The admin app SHALL render body text in the bundled Inter at 14px and editorial headings in the
bundled Literata Medium, loaded from the plugin's own files under plugin-unique family names, with
no request to a third-party font host, regardless of fonts the active theme or other plugins
register.

#### Scenario: Fonts load on a plugin screen
- **WHEN** a plugin screen has rendered
- **THEN** the app root's computed font family starts with the plugin's Inter family, font size is 14px, and `document.fonts.check` reports that family loaded

#### Scenario: Conflicting theme font
- **WHEN** another stylesheet on the page registers a different file under the family name "Inter"
- **THEN** the plugin's text still renders with the plugin's own Inter file

#### Scenario: No external font requests
- **WHEN** any plugin screen loads
- **THEN** no network request goes to a host other than the site for fonts

### Requirement: Workspace geometry and breakpoints match V8
The workspace SHALL be centred with a maximum width of 1350px and follow V8 geometry: at 1920×972
44px side margins, 22px gap between panels, 18px panel radius and 23×26px panel padding; at
≤1350px 25px margins, 17px gaps and 20px inline padding; at ≤1200px 16px inline padding; at
≤1000px the page header wraps and multi-column layouts stack into one column; at ≤782px 14px
margins; at heights ≤840px the compact vertical spacing applies.

#### Scenario: Broad desktop
- **WHEN** a plugin screen renders at 1920×972 with the sidebar expanded
- **THEN** the workspace is 1350px wide, centred in the content area, and a panel has 18px radius and 23px block / 26px inline padding

#### Scenario: Laptop
- **WHEN** a plugin screen renders at 1366×768
- **THEN** the workspace has 25px side margins and compact vertical spacing (panel block padding 17px)

#### Scenario: Tablet
- **WHEN** a plugin screen renders at 820×1180
- **THEN** page header actions wrap below the title and no horizontal page scroll exists

#### Scenario: Phone
- **WHEN** a plugin screen renders at 390×844
- **THEN** the workspace has 14px side margins and every interactive control is at least 40px tall

### Requirement: Shared components follow V8 appearance and interaction states
Buttons, icon buttons, badges, avatars, panels, page header with date or mark tile, section
headings, filter tabs, search, switches, inputs, dialogs, drawers, menus, tooltips, toasts, notices,
pagination and empty, no-results, error and loading states SHALL match the V8 reference and expose
hover, active, disabled, busy and selected states without shifting layout.

#### Scenario: Primary button states
- **WHEN** the primary button is hovered, pressed, disabled and busy
- **THEN** it shows the V8 hover colour, the pressed scale, a non-interactive disabled state, and a busy state that blocks repeat activation and is announced via `aria-busy`

#### Scenario: Row hover does not move content
- **WHEN** the pointer moves over a table row or list row
- **THEN** the row's highlight extends into the gutter and the row's text positions do not change

#### Scenario: Page header
- **WHEN** any plugin screen renders at 1366×768
- **THEN** its header shows a date tile or page mark, the title, the summary line (announced politely when it changes), the layout-preferences button and the screen's actions

#### Scenario: Missing data versus no matches
- **WHEN** a list has no records at all, and separately when a search matches nothing
- **THEN** the first shows the empty state with its call to action and the second shows a no-results state with a Clear filters action that restores the records

#### Scenario: Load failure
- **WHEN** a screen's data request fails
- **THEN** an error state with a Retry action renders in place and Retry repeats the request

#### Scenario: Save failure toast
- **WHEN** a save request fails
- **THEN** an error-toned toast appears and is announced to assistive technology, and a success save shows a success toast announced politely

### Requirement: Keyboard access and visible focus
Every interactive shared component SHALL be reachable and operable by keyboard with a visible
focus ring of at least 2px in the focus colour; icon-only buttons SHALL have an accessible name and
a tooltip shown on hover and on keyboard focus; dialogs, drawers, menus and popovers SHALL trap
focus while open, close on Escape and return focus to the control that opened them.

#### Scenario: Focus ring on keyboard focus
- **WHEN** the owner tabs to a button, filter tab, switch, search input and pagination control
- **THEN** each shows a visible 2px focus outline in the focus colour

#### Scenario: Icon button tooltip on focus
- **WHEN** the owner tabs to an icon-only button
- **THEN** its tooltip with the same text as its accessible name appears, and Escape hides it

#### Scenario: Dialog keyboard behaviour
- **WHEN** the owner opens a dialog with the keyboard, presses Tab repeatedly, then Escape
- **THEN** focus stays inside the dialog while open, the dialog closes on Escape, and focus returns to the opening control

#### Scenario: Menu keyboard behaviour
- **WHEN** the owner opens a menu with Enter and uses the arrow keys and Enter
- **THEN** focus moves between items and Enter selects the focused item and closes the menu

### Requirement: Overlays cover the WordPress chrome
Dialogs and drawers SHALL render above the WP admin bar and sidebar with a dimmed backdrop, and
toasts SHALL render above dialogs.

#### Scenario: Dialog over the admin bar
- **WHEN** a dialog is open at 1366×768
- **THEN** the element at the admin bar's position is the dialog backdrop, not the admin bar

### Requirement: Motion respects reduced-motion settings
Shared animations and transitions SHALL be disabled when the operating system requests reduced
motion or the owner turned on Reduce motion; information conveyed by motion (countdowns, progress,
state changes) SHALL remain readable without it.

#### Scenario: OS reduced motion
- **WHEN** a plugin screen renders with `prefers-reduced-motion: reduce` emulated and a dialog opens
- **THEN** the dialog and every element in the app report `animation-name: none` and zero transition duration

#### Scenario: Owner preference
- **WHEN** the owner turns on Reduce motion with the OS set to no preference
- **THEN** animations and transitions inside the app and its overlays stop immediately

#### Scenario: Spinner without motion
- **WHEN** a busy state shows with reduced motion
- **THEN** the busy indicator is static and the busy text remains visible

### Requirement: Layout works in right-to-left locales
Plugin admin CSS SHALL use logical directions and SHALL NOT force a text direction, so the
workspace mirrors in right-to-left locales.

#### Scenario: RTL admin
- **WHEN** a plugin screen renders with `dir="rtl"` on the document
- **THEN** the page header actions sit on the left, the title on the right, and directional icons (next/previous, chevrons) are mirrored

### Requirement: Coastal artwork is decorative
The coastal background artwork SHALL be hidden from assistive technology, SHALL NOT intercept
pointer events, and SHALL NOT reduce text contrast below WCAG AA.

#### Scenario: Artwork ignored by assistive technology
- **WHEN** the accessibility tree of a plugin screen is inspected with the coastal background on
- **THEN** it contains no node for the artwork, and clicks at artwork positions reach the underlying controls

### Requirement: No accessibility violations on any screen
Every admin screen, dialog, drawer, menu and toast, and every visitor design step, SHALL pass an axe-core scan with no serious or critical violation and no rule or element excluded for plugin-owned markup, except documented false positives.

#### Scenario: Toast visible
- **WHEN** a success or failure toast is shown and the page is scanned including the notification region
- **THEN** there is no violation, and the message is still announced and dismissible by keyboard

#### Scenario: Failed load
- **WHEN** a screen shows its load-error state
- **THEN** the scan passes and **Try again** is reachable by keyboard

#### Scenario: All screens
- **WHEN** each screen is scanned at 1366×768 and 390×844
- **THEN** no serious or critical violation is reported

### Requirement: Bundled fonts are subset to the supported scripts
The bundled font files SHALL contain Latin, Latin Extended, punctuation and currency glyphs, total at most 330 KB, and text in other scripts SHALL remain readable through the fallback stack.

#### Scenario: Size
- **WHEN** the built `.woff2` files are measured
- **THEN** their total is at most 330 KB

#### Scenario: Extended and other scripts
- **WHEN** a client named "Łukasz Żółć" and one named "Анна" are listed with a ₹ price
- **THEN** all text renders without missing-glyph boxes

### Requirement: Phone page header matches V8
At 782px and below the page header SHALL start within 4px of its position in the V8 concept, not counting the WordPress chrome.

#### Scenario: Phone header
- **WHEN** a plugin screen renders at 390×844
- **THEN** the header's offset from the top of the content area differs from the concept's by at most 4px
