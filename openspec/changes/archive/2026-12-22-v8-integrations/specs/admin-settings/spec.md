## ADDED Requirements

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
