# admin-onboarding Specification

## Purpose

TBD - created by archiving change v8-onboarding. Update Purpose after archive.

## Requirements

### Requirement: Setup status endpoint
`GET /setup` (admin, `manage_options`) SHALL return the setup flags, the booking page summary, the owner profile, a weekly-hours summary and a services summary (see design API contract). Unauthenticated and non-admin callers SHALL be refused.

#### Scenario: Fresh site
- **WHEN** an admin requests `GET /setup` on a fresh install
- **THEN** all `has_*` flags, `payments_*` flags are false, `accepts_cash` is true, `booking_page` is null, `services` counts are 0 with an empty preview and `hours.weekdays` is 0

#### Scenario: Flags follow the data
- **WHEN** an active service, Monday hours and a recorded published page exist
- **THEN** `has_service`, `has_availability` and `has_booking_page` are true and `hours.weekdays` is 1

#### Scenario: Services summary
- **WHEN** four active services and one hidden service exist
- **THEN** `total_count` is 5, `active_count` is 4 and `preview` holds the three oldest active services

#### Scenario: Response shape
- **WHEN** an admin requests `GET /setup`
- **THEN** the data has `has_service`, `has_availability`, `has_booking_page`, `has_bookings`, `payments_ready`, `payments_blocked`, `accepts_cash`, `booking_page` (null or `{id,title,url,edit_url}`), `profile`, `hours` (`weekdays`, `timezone`) and `services` (`total_count`, `active_count`, `preview` of at most three active services with `id`, `name`, `duration`, price in minor units)

#### Scenario: Refused callers
- **WHEN** the request is unauthenticated, or made by a user without `manage_options`
- **THEN** the response is 401/403 and contains no setup data

### Requirement: Bookings signal covers the complete dataset
`has_bookings` SHALL be true when any booking whose status is not `expired` exists, regardless of date, status filter or today's schedule.

#### Scenario: Only past and cancelled bookings
- **WHEN** the only bookings are a cancelled one last year and an approved one in the past
- **THEN** `has_bookings` is true

#### Scenario: Only abandoned holds
- **WHEN** the only booking is `expired`
- **THEN** `has_bookings` is false

### Requirement: Reading setup never publishes
`GET /setup` SHALL NOT create, publish or modify any WordPress page, and the booking page summary's `edit_url` SHALL be `get_edit_post_link( id, 'raw' )` only when the current user can `edit_post` that page, otherwise `null`.

#### Scenario: No page is created by a read
- **WHEN** no booking page exists and `GET /setup` is called twice
- **THEN** `booking_page` is null both times and the number of pages is unchanged

#### Scenario: Edit link is permission-checked
- **WHEN** a recorded published page exists and the admin can edit pages
- **THEN** `booking_page.edit_url` is the WordPress edit URL, and when the user's `edit_pages` capability is removed it is null

#### Scenario: Trashed page
- **WHEN** the recorded page has been trashed
- **THEN** `booking_page` is null and `has_booking_page` is false

### Requirement: Publishing reuses or creates exactly one page
`POST /setup/booking_page` SHALL return `{created,id,title,url,edit_url}`, reuse a published page that already holds the `solo-booking/booking-form` block or the `[solo-booking]` shortcode (`created: false`), otherwise create one published page containing the block (`created: true`), under an advisory lock so concurrent calls yield one page. A failure SHALL record nothing.

#### Scenario: Create then reuse
- **WHEN** the endpoint is called twice on a site with no page
- **THEN** the first response has `created: true`, the second `created: false` with the same `id`, and one page exists

#### Scenario: Existing unrecorded page
- **WHEN** a published page contains the shortcode and the endpoint is called
- **THEN** that page is returned with `created: false` and no new page exists

#### Scenario: Insert failure
- **WHEN** WordPress refuses to insert the page
- **THEN** the response is 500 with a message, `booking_page_id` is not recorded and `GET /setup` still reports no page

#### Scenario: Dashboard no longer carries setup
- **WHEN** an admin requests `GET /dashboard`
- **THEN** the data has no `setup` key

### Requirement: Owner state is derived from the complete setup dataset
The dashboard SHALL classify the owner from `GET /setup` only: `complete` = `has_service && has_availability && has_booking_page && !payments_blocked`; no bookings and incomplete → setup hero; no bookings and complete → first-booking view; bookings and complete → regular dashboard; bookings and incomplete → regular dashboard with the setup warning. Today's bookings, selected periods and list filters SHALL NOT influence the classification.

#### Scenario: New owner
- **WHEN** nothing is set up and there are no bookings
- **THEN** the setup hero shows "0 of 3 steps complete" with "Add a service" highlighted

#### Scenario: Payments blocked
- **WHEN** `payments_blocked` is true and no bookings exist
- **THEN** the hero lists four steps including "Choose a payment method", and the step is absent when `payments_blocked` is false

#### Scenario: Ready to publish
- **WHEN** a service and hours exist, payments are not blocked and no page exists
- **THEN** "Publish your booking page" is the highlighted step and its button is enabled

#### Scenario: Ready for a first booking
- **WHEN** setup is complete and `has_bookings` is false
- **THEN** the "Ready for your first booking" view is shown instead of the dashboard body

#### Scenario: Quiet established day
- **WHEN** setup is complete, bookings exist in the past but none today
- **THEN** the regular dashboard with its empty agenda is shown and no setup hero, first-booking view or warning appears

#### Scenario: Filtered empty list
- **WHEN** an owner with bookings filters Bookings or picks a statistics period that matches nothing
- **THEN** no onboarding UI appears anywhere

#### Scenario: Pure function
- **WHEN** `deriveOwnerState` is called with each combination of the four flags and `has_bookings`
- **THEN** `kind`, `nextStep`, `total` (3 or 4) and `firstRun` match the table in design D2

### Requirement: Dashboard waits for setup
The dashboard body SHALL NOT render until the first setup response resolves; while pending it SHALL show a loading skeleton with `aria-busy="true"`, and on failure an error state with a retry action that refetches setup.

#### Scenario: Slow setup request
- **WHEN** `GET /setup` has not resolved
- **THEN** a skeleton and "Loading dashboard…" status are shown and neither the hero nor the regular dashboard is visible

#### Scenario: Load error
- **WHEN** `GET /setup` fails and the owner presses Try again and the retry succeeds
- **THEN** the error state is replaced by the matching view and no data was changed

### Requirement: Setup hero
The setup hero SHALL show a title, an "N of M steps complete" progress with one segment per step, and an ordered list of steps `service`, `hours`, `payments` (only when `payments_blocked`) and `publish`, highlighting the first incomplete step.

#### Scenario: Highlight and buttons
- **WHEN** the next step is shown
- **THEN** it has `aria-current="step"` and a primary button, done steps show a check with an Edit (Manage for publish) button, and the publish button is `aria-disabled` until the earlier steps are done

#### Scenario: Payment footer
- **WHEN** payments are not blocked
- **THEN** the footer reads "Card payments enabled", "Cash payments enabled" or "Only free bookings are available" with a payments action, and is absent while blocked

#### Scenario: Step actions navigate
- **WHEN** the owner activates "Add service", "Set hours" or "Set up payments"
- **THEN** the app navigates to `/booking_types?step=service`, `/settings?tab=availability&step=hours` or `/settings?tab=payments&step=payments`

#### Scenario: Existing but hidden services
- **WHEN** services exist but none is active
- **THEN** the service step is open and its button reads "View services"

#### Scenario: Done step summaries
- **WHEN** two active services and Mon–Fri hours exist
- **THEN** the service step reads "2 active · {first name} and more" and the hours step "5 days a week · {timezone}"

#### Scenario: Publish locked
- **WHEN** a service step is incomplete and the owner focuses and activates the disabled Publish button
- **THEN** nothing opens and the screen reader description says to finish the earlier steps first

#### Scenario: Progress text without animation
- **WHEN** reduced motion is on
- **THEN** the filled segments appear without animation and the "N of M steps complete" text is present

### Requirement: Booking page side panel
Beside the hero and the first-booking view the dashboard SHALL show a "Booking page" panel with a status badge ("Published" / "Not published"), an avatar profile (business name, else owner name; subtitle "with {owner}" or "Book an appointment"), up to three active services with durations or a placeholder, and a "Manage page" (published) or "Preview page" (not published) button, plus an "Already have a page?" panel whose "See how" opens the embed instructions.

#### Scenario: No services yet
- **WHEN** no active service exists
- **THEN** the panel shows "Your services will appear here as you add them."

#### Scenario: Open manager
- **WHEN** the page is published and the owner activates "Manage page"
- **THEN** the Booking page dialog opens on the manage view

### Requirement: First booking view
When setup is complete and no booking exists the dashboard SHALL show "Ready for your first booking", "Share your booking page" with a selectable copyable link of `booking_page.url`, and a "Booking for a client? Add a booking" row linking to `/bookings?new=1`.

#### Scenario: Copy the link
- **WHEN** the owner presses Copy
- **THEN** the clipboard holds the page URL and the button reads "Copied" for about 1.8 seconds

#### Scenario: First booking arrives
- **WHEN** the first booking is created and setup is refetched
- **THEN** the regular dashboard replaces the view

### Requirement: Guided return to setup
Services and Settings SHALL show a "Back to setup" bar when opened with `?step=service|hours|payments` (unknown values ignored). After a successful save that makes the step complete according to a refetched `GET /setup`, the app SHALL navigate to `/dashboard` and announce "Setup updated"; if the step is still incomplete the bar hint SHALL change to the incomplete text and the owner stays. Opening a step that is already complete SHALL NOT redirect.

#### Scenario: Add first service
- **WHEN** the owner opens Services with `?step=service` and no services exist
- **THEN** the New service editor opens and the bar reads "Add an active service to continue."

#### Scenario: Save completes the step
- **WHEN** the owner saves an active service from the guided Services screen
- **THEN** the app returns to the dashboard and shows the "Setup updated" status

#### Scenario: Hidden service leaves step open
- **WHEN** the owner saves the service as hidden
- **THEN** the owner stays on Services and the bar reads "Make a service active to complete this step."

#### Scenario: Empty schedule
- **WHEN** the owner saves Availability with every day off
- **THEN** the bar reads "Turn on at least one day to complete this step." and the app does not navigate

#### Scenario: Payments
- **WHEN** the owner turns cash on from `?step=payments` and saves
- **THEN** the app returns to the dashboard, and with cash and card both off the bar reads "Choose cash or set up Stripe to continue."

#### Scenario: Failed save
- **WHEN** the save request fails
- **THEN** no navigation happens and the existing save error is shown

#### Scenario: Back link
- **WHEN** the owner activates "Back to setup"
- **THEN** the dashboard opens

### Requirement: Incomplete setup warning
With bookings present and setup incomplete, the regular dashboard SHALL show a narrow warning above the schedule naming the first missing item ("Add an active service", "Set your booking hours", "Choose a payment method", "Publish your booking page" followed by " so clients can book online.") with a Continue action to that step.

#### Scenario: Missing hours
- **WHEN** bookings exist and hours are empty
- **THEN** the warning says "Set your booking hours so clients can book online." and Continue opens Settings → Availability with `step=hours`

#### Scenario: Setup completed later
- **WHEN** the missing step is completed and setup refetches
- **THEN** the warning disappears

### Requirement: Booking page manager
The Booking page dialog's manage view SHALL show the page, its link, Preview page, an Edit page action only when a permitted edit URL exists, and links to the embed instructions and Booking form settings.

#### Scenario: Manage view contents
- **WHEN** the page is published
- **THEN** the dialog shows a Booking link CopyField, Preview page opening the URL in a new tab, Edit page opening `edit_url` in a new tab, "Add to an existing page" and "Booking form settings" (`/settings?tab=booking-form`, closing the dialog); when not published it shows an explanation, an in-app Preview page and Create page

#### Scenario: Published manager
- **WHEN** the manager opens for a published page with an edit link
- **THEN** the URL, Copy, Preview page and Edit page are present

#### Scenario: No edit permission
- **WHEN** `edit_url` is null
- **THEN** no Edit page control is rendered and no request to publish is made

#### Scenario: Clipboard failure
- **WHEN** the clipboard write is rejected
- **THEN** the URL input is selected and the hint is announced as a status message

#### Scenario: Existing page reused without a duplicate claim
- **WHEN** the site already has a published booking page
- **THEN** the manager shows its URL and no "Create page" action, and the Publish step shows done

#### Scenario: Open from three places
- **WHEN** the owner activates the header chevron, the side-panel button or Settings → Booking form "Booking page"
- **THEN** the same dialog opens

### Requirement: Publish confirmation
Publishing SHALL require an explicit confirmation that explains the WordPress change, SHALL send one request, and SHALL report success, an existing page, or failure without altering setup on failure.

#### Scenario: Outcome views
- **WHEN** publishing succeeds with `created: true` or `false`
- **THEN** the dialog shows "Booking page created" or "Booking page found" with the link, Preview page and Done, and setup refetches; on failure it shows the inline alert "We couldn't create the page. Your setup is saved. Try again." with the button re-enabled as "Try again"

#### Scenario: Confirm required
- **WHEN** the owner activates Review page
- **THEN** no request is sent until Create page is pressed

#### Scenario: Double submit
- **WHEN** the owner double-clicks Create page
- **THEN** exactly one request is made and Esc does not close the dialog meanwhile

#### Scenario: Success
- **WHEN** the endpoint returns `created: true`
- **THEN** the created view is announced, the hero Publish step becomes done after the refetch and the page exists in WordPress

#### Scenario: Existing page
- **WHEN** the endpoint returns `created: false`
- **THEN** the dialog title is "Booking page found" and never says a page was created

#### Scenario: Failure
- **WHEN** the endpoint returns 500
- **THEN** the alert is announced, the button reads "Try again" and has focus, the hero progress is unchanged and no global error toast appears

### Requirement: Embed instructions
The embed view ("Add your booking form") SHALL describe inserting the `solo-booking/booking-form` block and show the `[solo-booking]` shortcode in a `CopyField`, using the shared `lib/embed` module, with the note to use one method per page, and a back action to the manager.

#### Scenario: Copy shortcode
- **WHEN** the owner presses Copy in the embed view
- **THEN** the clipboard holds `[solo-booking]` and a status message confirms it

#### Scenario: Block name is not duplicated
- **WHEN** the block name in `block.json` changes
- **THEN** the Jest test comparing `BLOCK_NAME` fails

### Requirement: Booking link tools
When a booking page exists, the dashboard header SHALL offer "Copy booking link" (copies `booking_page.url`, toast "Booking link copied") with an adjacent labelled chevron opening the manager; they SHALL be absent while the first-run views are shown and when no page exists. On clipboard failure the manager opens with the link selected.

#### Scenario: Header copy
- **WHEN** the owner presses Copy booking link on the regular dashboard
- **THEN** the URL is on the clipboard and a status toast appears

#### Scenario: First run
- **WHEN** the setup hero is shown
- **THEN** no Copy booking link, New booking or chevron is rendered in the header and the title reads "Welcome, {first name}" with summary "Set up Solo Booking"

### Requirement: Setup refreshes after changes
Mutations that change service, hours, payments, profile, page or the first booking SHALL invalidate the setup query, and the query SHALL refetch on window focus.

#### Scenario: Page trashed elsewhere
- **WHEN** the booking page is trashed in WordPress and the owner returns to the tab
- **THEN** the Publish step reopens and the manager offers Create page

#### Scenario: Cash switched off
- **WHEN** a paid service exists and the owner switches cash off in Settings and saves
- **THEN** the payments step appears on the next dashboard visit

### Requirement: Responsive layout
The setup views SHALL follow V8: a two-column grid above 1000px (side column `clamp(334px,31%,410px)`, 308px at ≤1180px), one column with the two side panels side by side at ≤1000px, a single column with step buttons on their own row at ≤760px, compact paddings at height ≤840px, and no horizontal scrolling at 390px.

#### Scenario: Desktop
- **WHEN** the viewport is 1366×768
- **THEN** the hero and side panels are side by side

#### Scenario: Tablet
- **WHEN** the viewport is 820px wide
- **THEN** the side panels sit below the hero in two columns

#### Scenario: Phone
- **WHEN** the viewport is 390px wide
- **THEN** each step button sits under its text, the document has no horizontal scrollbar and controls are at least 40px tall

### Requirement: Motion
Progress segments SHALL animate with `sb-fill-x` and loading skeletons with `sb-shimmer`, and both SHALL be static under `prefers-reduced-motion: reduce` and `data-sb-motion="reduce"`.

#### Scenario: Reduced motion
- **WHEN** the OS requests reduced motion
- **THEN** computed animations on segments and skeleton are none

### Requirement: Keyboard and focus
All setup controls SHALL be keyboard operable; dialogs SHALL trap focus, close on Esc (not while publishing), and return focus to the opener or, if it no longer exists, to the page heading; view changes inside the dialog SHALL announce the new title.

#### Scenario: Focus return
- **WHEN** the owner opens Manage page by keyboard and presses Esc
- **THEN** focus is back on Manage page

#### Scenario: Opener removed
- **WHEN** the dialog opened from the Publish step button closes after publishing
- **THEN** focus lands on the page heading

#### Scenario: Chevron label
- **WHEN** the chevron is focused
- **THEN** its accessible name is "Booking page options" and a tooltip shows

### Requirement: Setup text is localized
Every setup string SHALL be translatable with the `solo-booking` domain, with plural forms for step counts and weekday counts, and prices and durations formatted through the shared Intl helpers.

#### Scenario: Singular and plural
- **WHEN** three steps total with one done, and one weekday is open
- **THEN** the text uses the plural "steps" form for the total and "1 day a week"

### Requirement: Concept-only features are not shipped
The production bundle SHALL NOT contain the block-editor mock, simulated-publish notices, `sessionStorage` fixtures or `?demo=`/`?open=` handling.

#### Scenario: Bundle check
- **WHEN** the built admin bundle is searched
- **THEN** it contains none of "Sample address", "Simulation only" or "WordPress editor preview"
