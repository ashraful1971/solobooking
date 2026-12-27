# admin-settings Specification

## Purpose

TBD - created by archiving change modernize-admin-panel. Update Purpose after archive.

## Requirements

### Requirement: Accept cash setting
Settings → Payments SHALL offer an "Accept cash" switch ("Let clients book now and pay in person.")
stored as option `accept_cash` ('1' or '0') when the settings draft is saved. When the option is
unset the switch SHALL show as on.

#### Scenario: Turning cash off
- **WHEN** the owner switches cash off and saves
- **THEN** option `accept_cash` is saved as '0' and the switch stays off after reload

#### Scenario: Unset option
- **WHEN** no `accept_cash` row exists
- **THEN** the switch is shown on and the section is not marked as changed

### Requirement: Settings naming
The admin SHALL refer to this area as "Settings" in route labels and page titles.

#### Scenario: Old menu link
- **WHEN** an owner opens the old `#/options` URL
- **THEN** they land on the Settings page

### Requirement: Self-service notification settings
Settings → Notifications SHALL offer the booking confirmation email switch (`notif_new_booking`
stored 'true'/'false'), a reply-to email and reminder timing (Off, 1, 2, 12, 24, 48 hours before;
a stored value outside the list stays selectable). Settings → Booking rules SHALL offer the
"Allow clients to cancel" switch and, when on, the cancellation deadline (Any time before the
appointment, 1, 2, 12, 24, 48, 72 hours before).

#### Scenario: Cancelling off
- **WHEN** the "Allow clients to cancel" switch is off
- **THEN** the cancellation deadline field is hidden

#### Scenario: Confirmation email off
- **WHEN** the owner turns Booking confirmation off and saves
- **THEN** option `notif_new_booking` is saved as 'false'

### Requirement: Product vocabulary
User-facing text SHALL call booking types "Services"; code, routes and tables keep the booking_type name.

#### Scenario: Services heading
- **WHEN** the owner opens the menu
- **THEN** the screen is called Services, not Booking Types

### Requirement: Owner is warned when paid services cannot take payment
When neither cash nor card is available while an active service requires payment, the Get
started checklist SHALL include a required payments step. Settings → Payments SHALL show the
warning "Clients can’t book services that require a deposit until you enable cash or set up
Stripe." whenever cash is off in the draft and card payments are not connected.

#### Scenario: Cash switched off without Stripe
- **WHEN** cash is off, Stripe is not connected and a paid service is active
- **THEN** the options `payments_blocked` flag and the setup payments step report it and the warning is shown in Settings → Payments

#### Scenario: Warning follows the draft
- **WHEN** Stripe is not connected and the owner switches cash off without saving
- **THEN** the warning appears immediately and disappears when cash is switched back on

#### Scenario: Payments step is conditional
- **WHEN** `payments_blocked` is false
- **THEN** the setup hero lists no payments step and only shows the cash/card status footer

### Requirement: Admin calendars and availability follow the site week start
Admin calendars and the Availability weekly rows SHALL start on the WordPress `start_of_week` day.

#### Scenario: Monday week start
- **WHEN** `start_of_week` is 1
- **THEN** Availability rows are listed Monday to Sunday

### Requirement: Time zone select shows the stored value
The Profile time zone select SHALL display the stored business timezone, including UTC and fixed offsets.

#### Scenario: Fixed offset
- **WHEN** the stored timezone is `+05:30`
- **THEN** the select shows "UTC+05:30"

### Requirement: Settings sections and directory
Settings SHALL show a directory with the groups Business (Business profile, Payments), Bookings
(Availability, Booking rules, Booking form) and Communication (Notifications, Email templates), and
an editor whose hero shows the selected section's title, intro and coastal artwork.

#### Scenario: Directory groups
- **WHEN** the owner opens Settings
- **THEN** the directory lists the three groups with their seven sections in that order and Business profile is current (`aria-current="page"`)

#### Scenario: Section switch keeps WP menu and title in sync
- **WHEN** the owner moves from Business profile to Email templates
- **THEN** the hero heading reads "Email templates", the WP "Settings" submenu item stays current and the document title starts with "Settings"

### Requirement: Settings deep links
Each section SHALL have the URL `#/settings/<section>` (`profile`, `payments`, `availability`,
`rules`, `booking-form`, `notifications`, `templates`); Availability SHALL accept the part
`time-off` and Email templates one part per email kind. Unknown sections SHALL redirect to
Business profile and legacy `?tab=` links SHALL map to the new paths keeping other parameters.

#### Scenario: Deep link to time off
- **WHEN** the owner opens `#/settings/availability/time-off`
- **THEN** Availability is current and the Time off & custom hours tab is selected

#### Scenario: Deep link to a template
- **WHEN** the owner opens `#/settings/templates/reminder`
- **THEN** the Email type select shows Reminder

#### Scenario: Unknown section
- **WHEN** the owner opens `#/settings/unknown`
- **THEN** the URL is replaced by `#/settings/profile` and Business profile is shown

#### Scenario: Legacy tab links keep working
- **WHEN** the owner opens `#/settings?tab=availability&step=hours`
- **THEN** the URL becomes `#/settings/availability?step=hours` and the Weekly hours editor is shown

### Requirement: Settings search
The directory SHALL offer a "Search settings" field that `/` focuses unless the owner is typing in
a field or a dialog is open. Typing SHALL list matching settings grouped by section, ranked by
label match before search-term match, with a screen-reader count of matches. Opening a result
SHALL focus that setting's control and briefly highlight it.

#### Scenario: Slash focuses search
- **WHEN** focus is on the page body and the owner presses `/`
- **THEN** the search field is focused and no `/` is typed into any field

#### Scenario: Slash while typing
- **WHEN** focus is in the Short bio textarea and the owner presses `/`
- **THEN** a `/` is typed into the bio and the search field is not focused

#### Scenario: Ranking
- **WHEN** the owner types "reminder"
- **THEN** the "Reminder email" result is listed before results that only match through search terms

#### Scenario: Holidays
- **WHEN** the owner searches "holidays" and opens the result
- **THEN** the URL is `#/settings/availability/time-off` and the Add date button has focus

#### Scenario: No results
- **WHEN** the owner searches "zzzz"
- **THEN** "No settings found" and a "Clear search" button are shown, the status reads "0 matching settings", and Clear search empties the field and focuses it

### Requirement: Settings search keyboard
In the search field ArrowDown SHALL move into the results, Enter SHALL open the first result and
Escape SHALL clear the search; in the results ArrowUp and ArrowDown SHALL move between results
(ArrowUp from the first returns to the field) and Escape SHALL clear and refocus the field.

#### Scenario: Keyboard through results
- **WHEN** the owner types "email", presses ArrowDown, ArrowDown and Enter
- **THEN** the second result's section opens with its control focused

#### Scenario: Escape
- **WHEN** the search has text and the owner presses Escape in the field
- **THEN** the field is empty, the full directory is shown and the field loses focus

### Requirement: Weekday search opens that day's hours
A search word of three or more letters that starts a weekday name in the site language SHALL
produce a "<Weekday> hours" result that opens Weekly hours with that day's switch focused.

#### Scenario: Weekday jump
- **WHEN** the owner types "satur" and presses Enter
- **THEN** the URL is `#/settings/availability`, the Weekly hours tab is shown and the Saturday switch has focus

### Requirement: One settings draft with unsaved markers
Edits in any section SHALL go into one draft that persists while switching sections. Each section
with edits SHALL show an orange dot labelled "Unsaved changes". Returning a field to its saved
value SHALL remove it from the draft.

#### Scenario: Two sections edited
- **WHEN** the owner edits the bio, switches to Booking rules and picks a 15 min buffer
- **THEN** Business profile and Booking rules both show the dot and the bio edit is still shown when returning to Business profile

#### Scenario: Undo by typing
- **WHEN** the owner changes the business name and then types the original value back
- **THEN** the dot disappears

### Requirement: Save footer status
The footer SHALL read "All changes saved" when the draft is empty and "Unsaved changes" or
"Unsaved changes in N sections" otherwise, in a status region. Save changes SHALL be disabled
when the draft is empty and Discard SHALL only be shown when it is not.

#### Scenario: Footer counts sections
- **WHEN** two sections have edits
- **THEN** the footer reads "Unsaved changes in 2 sections", Save changes is enabled and Discard is visible

#### Scenario: Clean footer
- **WHEN** the draft is empty
- **THEN** the footer reads "All changes saved", Save changes is disabled and Discard is absent

### Requirement: Saving the settings draft
Save changes and Ctrl/Cmd+S SHALL send only changed options, converted to their stored formats,
in one `POST options`, then each staged date addition and removal through the
`schedule_exceptions` endpoints. On success the draft SHALL be empty, "Settings saved" SHALL be
announced and options, dates, slots, setup and dashboard data SHALL be refetched.

#### Scenario: Keyboard save
- **WHEN** the draft has a bio change and the owner presses Ctrl+S
- **THEN** `POST options` is sent with only `bio` and the footer reads "All changes saved"

#### Scenario: Stored formats
- **WHEN** the owner turns cash off, turns the confirmation email off and sets Monday 9:00–12:00 and 13:00–17:00, then saves
- **THEN** the request carries `accept_cash` '0', `notif_new_booking` 'false' and an `availability` JSON whose `monday` is `[{"start":"09:00:00","end":"12:00:00"},{"start":"13:00:00","end":"17:00:00"}]` with every weekday key present

#### Scenario: Nothing to save
- **WHEN** the draft is empty and the owner presses Ctrl+S
- **THEN** no request is sent and the browser save dialog does not open

### Requirement: Settings validation before saving
Saving SHALL first validate the draft in the browser: full name and contact email when changed,
email formats, weekly hours and the same-site redirect. A failure SHALL send nothing, open the
section and focus the invalid field. Field errors returned by the server SHALL be shown the same
way without clearing the draft.

#### Scenario: Client validation blocks the request
- **WHEN** the reply-to email is "maya@" and the owner saves from another section
- **THEN** no request is sent, Notifications opens, the field shows "Enter a valid email address." with `aria-invalid="true"` and has focus

#### Scenario: Server field error
- **WHEN** `POST options` answers 422 with `errors.redirect_url`
- **THEN** Booking form opens, the Redirect URL field shows the server message, the draft is kept and no date request is sent

#### Scenario: Untouched empty profile does not block
- **WHEN** Full name was never set and the owner only changes Monday's hours and saves
- **THEN** the save succeeds

### Requirement: Failed and partial saves keep the draft
If a save request fails the editor SHALL show "Changes weren’t saved" with Try again (focused) and
keep every unsaved edit. If options were saved but some date changes failed, the notice SHALL say
how many date changes were not saved, and retrying SHALL send only those, never re-creating a date
that was already created.

#### Scenario: Options request fails
- **WHEN** `POST options` fails with a network error
- **THEN** "Changes weren’t saved" / "Your draft is still here. Check your connection and retry." is shown with focus on Try again, the footer still reads unsaved and no `schedule_exceptions` request was sent

#### Scenario: Retry after partial success
- **WHEN** a draft with a bio change and two new dates is saved, the bio and the first date succeed and the second date fails, then the owner presses Try again
- **THEN** the retry sends exactly one `POST schedule_exceptions` and no `POST options`, and the site ends with exactly two new date entries

#### Scenario: Removing an already removed date
- **WHEN** a staged removal answers 404
- **THEN** it is treated as done and is not counted as a failure

### Requirement: Discard restores the saved settings
Discard SHALL ask "Discard changes?" naming the edited sections with Keep editing and Discard
changes. Confirming SHALL restore the saved values, drop staged dates, clear errors and the failure
notice and announce "Saved settings restored".

#### Scenario: Keep editing
- **WHEN** the owner opens Discard and chooses Keep editing
- **THEN** the dialog closes, focus returns to Discard and the draft is unchanged

#### Scenario: Discard
- **WHEN** the owner confirms Discard changes after editing the bio and adding a date
- **THEN** the saved bio is shown, the staged date is gone and the footer reads "All changes saved"

### Requirement: Leaving with unsaved changes is confirmed
While the draft is not empty, leaving the page SHALL raise the browser's leave prompt, and
following an in-app link to another screen, including WP submenu items, SHALL ask "Leave without
saving?" with Keep editing and Leave without saving.

#### Scenario: WP menu while dirty
- **WHEN** the draft has changes and the owner clicks Bookings in the WP submenu
- **THEN** the leave dialog opens and the URL is still a Settings URL; choosing Leave without saving opens Bookings

#### Scenario: Reload while dirty
- **WHEN** the draft has changes and the page is reloaded
- **THEN** a `beforeunload` dialog is raised

#### Scenario: Clean navigation
- **WHEN** the draft is empty and the owner clicks Bookings
- **THEN** Bookings opens without a dialog

### Requirement: Business profile section
Business profile SHALL edit Full name, Business name, Short bio, Contact email (`admin_email`) and
Time zone (UTC, every IANA zone and the stored value).

#### Scenario: Name cleared
- **WHEN** the owner empties Full name and saves
- **THEN** "Please complete this field." is shown on Full name and nothing is sent

### Requirement: Weekly hours editor
Availability → Weekly hours SHALL list the days in site week order, each with a switch, its time
ranges in 15-minute steps (end may be Midnight) or "Unavailable", and buttons to add a range and to
copy the day's hours, plus the business time zone and the weekly total. With no open day it SHALL
offer "Mon–Fri, 9 AM – 5 PM".

#### Scenario: Split day
- **WHEN** the owner adds a range on Monday (9:00–17:00)
- **THEN** a second range starting one hour after the latest end is added and its start select has focus

#### Scenario: Day toggled off and on
- **WHEN** the owner turns Tuesday (9:00–12:00) off and on again
- **THEN** Tuesday shows 9:00–12:00 again

#### Scenario: Weekly total
- **WHEN** Monday to Friday are 9:00–17:00 and the weekend is off
- **THEN** the total reads "40h per week"

#### Scenario: Midnight end stored
- **WHEN** Friday ends at Midnight and the draft is saved
- **THEN** the stored Friday range ends "23:59:59" and reloads as Midnight

### Requirement: Weekly hours are validated inline
An end not after its start or overlapping ranges on a day SHALL be shown on the control, change
the weekly total to "Check hours" and block saving and previews.

#### Scenario: Overlap
- **WHEN** Tuesday has 9:00–12:00 and 11:00–14:00
- **THEN** the second start shows "The hours on Tuesday overlap. Choose a later start or an earlier end." and saving focuses it without a request

#### Scenario: End before start
- **WHEN** Wednesday's range is 14:00–13:00
- **THEN** the end shows "Choose an end time after the start time on Wednesday."

### Requirement: Copy a day's hours
Copy SHALL open "Copy <Day> hours" with the other days as checkboxes (weekdays preselected) and
replace the chosen days' ranges in the draft, announcing "Hours copied to your draft".

#### Scenario: Copy to other days
- **WHEN** the owner copies Monday's 9:00–12:00, 13:00–17:00 to Tuesday and Wednesday only
- **THEN** both days show those two ranges, Thursday is unchanged and Availability is marked as changed

#### Scenario: Nothing selected
- **WHEN** every day checkbox is cleared
- **THEN** the Copy hours button is disabled

### Requirement: Time off and custom hours in the draft
Availability → Time off & custom hours SHALL list saved and staged dates with a remove button and
an empty state "Your regular hours apply every week". Add date SHALL collect date (not before
business-local today), Time off or Custom hours, all day or start/end, and an optional label.
Additions and removals SHALL be staged in the draft until saved.

#### Scenario: Stage and save time off
- **WHEN** the owner adds an all-day Time off on a future date labelled "Winter break" and saves
- **THEN** `POST schedule_exceptions` is sent with `type` block, that `date`, no times and title "Winter break", and the row "Closed all day" is listed after reload

#### Scenario: Staged removal
- **WHEN** the owner removes a saved date
- **THEN** the row disappears, Availability shows the dot, and no request is sent until Save

#### Scenario: Invalid entry
- **WHEN** a Custom hours entry ends before it starts
- **THEN** "End time must be later than start." is shown and the entry is not added

#### Scenario: Same-type overlap
- **WHEN** a Time off entry overlaps another Time off on the same date
- **THEN** "This overlaps another entry of the same type. Choose a different date or time." is shown

#### Scenario: Dates fail to load
- **WHEN** `GET schedule_exceptions` fails
- **THEN** the tab shows an error with Retry and the Weekly hours tab still works

### Requirement: Booking rules section
Booking rules SHALL edit Minimum notice, Maximum advance booking, Buffer after sessions as pressed
buttons (None, 5, 10, 15, 30 min) explained as used when a service has no buffer of its own, and the
cancellation settings. Stored values outside the lists SHALL remain selectable.

#### Scenario: Buffer choice
- **WHEN** the owner presses "15 min" and saves
- **THEN** `buffer_after` is saved as '15' and that button has `aria-pressed="true"` after reload

#### Scenario: Unlisted stored notice
- **WHEN** `min_notice` is stored as '3'
- **THEN** the select shows "3 hours" selected

### Requirement: Form design selector
Booking form SHALL show Coast ("Guided steps"), Bloom ("Service cards") and Tempo ("Time first")
as pressed buttons bound to `form_design` (Coast when unset or invalid), and a "Try this design in
a new tab" link to the published booking page previewing the selected design, or "Publish your
booking page to try a design." when no page exists.

#### Scenario: Pick a design
- **WHEN** the owner presses Bloom and saves
- **THEN** option `form_design` is 'bloom' and Bloom is pressed after reload

#### Scenario: Try an unsaved design
- **WHEN** a booking page exists and the owner presses Tempo without saving
- **THEN** the try link's URL is the booking page URL with `sb_design_preview=tempo` and opens in a new tab

### Requirement: After booking outcome
Booking form SHALL offer "Show a message" or "Redirect to a page" with the success message or
Redirect URL field, a live outcome preview, the booking page row and "Times shown to clients"
(`timezone_mode`). Switching to a message SHALL clear `redirect_url` in the draft; switching back
SHALL restore the previous URL.

#### Scenario: Off-site redirect
- **WHEN** redirect mode has `https://example.org/thanks` and the owner saves
- **THEN** "Enter a full link on <site host>, including https://" is shown on Redirect URL and nothing is sent

#### Scenario: Back to a message
- **WHEN** the saved redirect URL is set and the owner chooses Show a message and saves
- **THEN** `redirect_url` is saved as an empty string

#### Scenario: Live outcome
- **WHEN** the owner types a success message
- **THEN** the outcome preview shows "Booking complete" with that message

#### Scenario: Client time zone
- **WHEN** the owner chooses The client’s time zone and saves
- **THEN** option `timezone_mode` is 'customer'

### Requirement: Email templates editor
Email templates SHALL edit the subject (max 200) and message (max 2000) of the chosen email with the
server default as editable text, store only overrides, and offer Reset to default, which is
disabled without an override.

#### Scenario: Unchanged default is not stored
- **WHEN** the owner edits the confirmation message and restores the exact default text
- **THEN** Email templates is not marked as changed

#### Scenario: Reset
- **WHEN** the reminder has an override and the owner presses Reset to default
- **THEN** the fields show the default text and "Default wording restored in your draft" is announced

### Requirement: Insert template variables at the cursor
Insert buttons for Customer name, Service, Business name and Date & time SHALL insert the
placeholder at the cursor of the last focused subject or message field (message when none),
adding a space after a non-space character, or announce "This field is full" when it would exceed
the field limit.

#### Scenario: Insert at cursor
- **WHEN** the cursor is after "Hi" in the reminder subject and the owner presses Customer name
- **THEN** the subject continues "Hi {customer_name}" and the cursor follows the token

#### Scenario: Full field
- **WHEN** the subject has 195 characters and the owner presses Business name
- **THEN** the subject is unchanged and "This field is full" is announced

### Requirement: Email preview
On Email templates the header action SHALL read "Preview email" and open the chosen email filled
with sample values as plain text, stating "Sample email only. Nothing will be sent."

#### Scenario: Email preview
- **WHEN** the reminder subject is "See you soon, {customer_name}" and the owner opens Preview email
- **THEN** the dialog subject shows the sample client name instead of `{customer_name}` and markup in the message is shown as text

### Requirement: Client preview of the draft
The header Client preview SHALL open a dialog rendering the current draft for the selected section
(profile and services, payment methods, availability, rules, notifications or booking outcome)
without sending any request other than reading services.

#### Scenario: Unsaved bio previewed
- **WHEN** the owner types a new bio and opens Client preview
- **THEN** the dialog shows the new bio and the active services, and closing returns focus to the button

#### Scenario: Custom hours in the preview
- **WHEN** the draft has Custom hours 10:00–14:00 on a date within the next week and the owner previews Availability
- **THEN** that date shows "10:00 AM – 2:00 PM" instead of the weekly hours

#### Scenario: Invalid hours block the preview
- **WHEN** weekly hours overlap and the owner presses Client preview
- **THEN** no dialog opens and the invalid control has focus

### Requirement: Settings responsive layout
Settings SHALL use two columns with a sticky directory and sticky footer above 760px and one column
at 760px and below, where the directory collapses to a current-section toggle whose list opens on
tap or while searching. No horizontal overflow SHALL occur from 390px up.

#### Scenario: Phone directory
- **WHEN** the owner opens Settings at 390×844 and taps the current-section toggle
- **THEN** the toggle has `aria-expanded="true"`, the list is visible, choosing Payments closes it and shows Payments, and the page has no horizontal overflow

#### Scenario: Save reachable on a phone
- **WHEN** any section is open at 390×844
- **THEN** Save changes is at least 40px tall and inside the viewport after scrolling to the footer

#### Scenario: Design cards on a phone
- **WHEN** Booking form is open at 390px
- **THEN** the three design cards are stacked in one column

### Requirement: Settings motion and load states
Section switches SHALL animate the contents in and search targets SHALL be highlighted, both
static under reduced motion. A failed settings load SHALL show an error with Retry.

#### Scenario: Reduced motion
- **WHEN** the browser emulates `prefers-reduced-motion: reduce` and the owner switches sections
- **THEN** the editor contents have no running animation

#### Scenario: Settings fail to load
- **WHEN** `GET options` fails
- **THEN** an error state with Retry is shown instead of the editor and Retry refetches

### Requirement: Stripe connection status in Settings → Payments
Settings → Payments SHALL show a "Card payments" row with a status badge and a button that opens the "Set up Stripe" dialog. The badge SHALL read "Connected" (with the key mode) when the server reports `stripe.ready`, "Needs attention" when the publishable and secret keys come from different modes, "Incomplete" when only some keys are saved, and "Not connected" otherwise; the button reads "Manage" when connected or needing attention, else "Set up Stripe".

#### Scenario: Not connected
- **WHEN** the owner opens Settings → Payments with no Stripe keys saved
- **THEN** the badge reads "Not connected" and the button reads "Set up Stripe"

#### Scenario: Incomplete
- **WHEN** only the publishable and secret keys are saved
- **THEN** the badge reads "Incomplete" and the row names the missing "webhook signing secret"

#### Scenario: Connected in test mode
- **WHEN** all three are saved and the secret key starts `sk_test_`
- **THEN** the badge reads "Connected" with a "Test mode" tag and the button reads "Manage"

#### Scenario: Key modes disagree
- **WHEN** the publishable key is `pk_live_…` and the secret key is `sk_test_…`
- **THEN** the badge reads "Needs attention" (never "Connected"), the dialog and row show a warning notice that the keys come from different modes, and card payments are not offered to visitors

#### Scenario: Load error
- **WHEN** the options request fails
- **THEN** the Payments section shows the section error state with a Retry button and no stale status

### Requirement: Set up Stripe dialog
The "Set up Stripe" dialog SHALL show the saved/missing status of each key, the webhook endpoint URL with the events to enable, three key fields, "Check connection", "Disconnect Stripe" and Cancel / "Save keys". Secret fields SHALL always render empty ("Saved — leave blank to keep" when a value exists) and keys SHALL be saved by the dialog itself, independent of the Settings draft.

#### Scenario: Opening with saved secrets
- **WHEN** the owner opens the dialog with a saved secret key
- **THEN** the secret key input is empty, shows the placeholder "Saved — leave blank to keep", and the secret is not present anywhere in the DOM or in `GET options`

#### Scenario: Save keys
- **WHEN** the owner pastes valid keys and activates "Save keys"
- **THEN** one `POST options` containing only the three Stripe keys is sent, the dialog closes, a "Stripe keys saved" toast appears, the row badge updates and focus returns to the row's button

#### Scenario: Blank secret keeps the saved one
- **WHEN** the owner changes only the publishable key and saves with the secret fields empty
- **THEN** the saved secret key and webhook secret are unchanged and the status stays "Connected"

#### Scenario: Wrong-field paste
- **WHEN** the owner pastes a `sk_` key into the publishable key field and saves
- **THEN** the server answers 422, the dialog stays open and shows an inline error on that field naming the expected prefix `pk_test_` or `pk_live_`, without echoing the pasted value

#### Scenario: Save error
- **WHEN** the save request fails with a network error
- **THEN** the dialog stays open with an error Notice (`role="alert"`) and a retry via "Save keys", and the entered values are kept in the form

#### Scenario: Copy webhook URL
- **WHEN** the owner activates the copy button next to the webhook URL
- **THEN** the URL is on the clipboard, the button reads "Copied" briefly; if the clipboard is unavailable the URL text is selected and a hint reads "Text selected. Use your device’s Copy command."

#### Scenario: Insecure site
- **WHEN** the site's home URL is not https
- **THEN** the dialog shows the notice "Stripe only sends webhooks to https addresses. Card bookings stay unpaid until this site uses https."

#### Scenario: Check connection succeeds
- **WHEN** keys are saved and the owner activates "Check connection" and Stripe accepts the key
- **THEN** a Notice reads "Connected to Stripe in test mode. Your secret key works." and a polite live region announces it; the notice also says the check does not test webhook delivery

#### Scenario: Check connection fails
- **WHEN** Stripe rejects the key
- **THEN** a danger Notice reads "Stripe rejected the saved secret key. Check it in your Stripe dashboard and save it again." and no key fragment appears

#### Scenario: Check while checking
- **WHEN** a check is in flight
- **THEN** the button is disabled with `aria-busy="true"` and shows a spinner

#### Scenario: Check throttled
- **WHEN** the server answers 429 to a check
- **THEN** the Notice reads "Too many checks. Wait a minute and try again." and no global toast repeats it

#### Scenario: Disconnect
- **WHEN** the owner activates "Disconnect Stripe" and confirms the ConfirmDialog (tone danger)
- **THEN** the three keys are removed, the row returns to "Not connected", and card payments disappear from the visitor form

#### Scenario: Keyboard and focus
- **WHEN** the owner opens the dialog with Enter on the row button
- **THEN** focus moves to the first field, Tab stays inside the dialog, Esc closes it (unless a save is in flight) and focus returns to the row button

#### Scenario: Phone layout
- **WHEN** the dialog is opened at 390px
- **THEN** it fits the viewport width with 12px margins, the footer buttons stack full width and the dialog body scrolls

#### Scenario: Reduced motion
- **WHEN** the OS requests reduced motion
- **THEN** the dialog opens without scale or fade animation and the copy confirmation does not animate

### Requirement: Stripe secrets never persist in the browser
Secret key and webhook signing secret values SHALL live only in the dialog's component state, SHALL NOT enter the settings draft, `localStorage`, `sessionStorage`, the URL or the query cache, and SHALL be cleared when the dialog closes.

#### Scenario: Browser storage
- **WHEN** the owner types secrets, saves, closes the dialog and inspects browser storage, the URL and the query cache
- **THEN** none contains the secret values
