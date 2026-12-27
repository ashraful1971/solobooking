## Context

- Today: `features/settings/index.tsx` renders 5 tabs (`?tab=`), one merged `draft` map whose
  `onSave` posts **all** merged settings from whichever panel is open, then clears the whole draft
  (edits in other tabs are silently sent or lost). Time off saves instantly
  (`ScheduleExceptions.tsx`). Stripe keys are inline inputs inside the same draft.
- Server: `GET options` → rows `{name,value}` (secrets blanked) + `has_stripe_secret`,
  `has_stripe_webhook_secret`, `payments_blocked`, `email_defaults`. `POST options` stores keys in
  `OptionService::ALLOWED` + `email_{kind}_{subject|message}`; only `redirect_url` is validated (one
  `ValidationException`, message only, thrown before any write); every other value is sanitised and
  written one by one; `SlotService::flushCache()` afterwards. `schedule_exceptions`: `GET` (local
  projection `{id,type,title,date,start,end,all_day}`), `POST {type: block|open, date, start_time?,
  end_time?, title?}` (201 `{id}`; no times = whole local day; `end <= start` or DST gap → 422),
  `DELETE /{id}` (404 when missing).
- Stored formats the UI must keep: `accept_cash` `'1'|'0'` (unset = on), `allow_customer_cancel`
  `'1'|'0'` (unset = on), `notif_new_booking` `'true'|'false'` (anything but `'false'` = on),
  `availability` JSON `{ monday: [{start:'09:00:00', end:'17:00:00'}], … }` where `'23:59:59'` means
  end of day; a missing/invalid option makes the server use 09:00–21:00 every day
  (`SlotService::defaultAvailability`). Numbers are strings (`min_notice`, `max_advance`,
  `buffer_after`, `reminder_hours`, `cancel_cutoff_hours` clamped 0–720).
- Slot engine semantics (`SlotService`/`SlotGenerator`): an `open` exception **replaces** the
  weekly hours of that local date, `block` exceptions are **subtracted**; per-service
  `buffer_time` wins over `buffer_after`. `buffer_before` is seeded and writable but **read by no
  code** (grep: only `SeedDefaultOptions` and `OptionService::ALLOWED`).
- Parallel changes already fix names this change must honour: C4 `ui/src/shared/setup`
  (`useSetup` → `booking_page {url,…}|null`, `useBookingPageDialogs().open('manage')`,
  `SetupReturnBar`, `useSetupReturn(step).onSaved()`, `queryKeys.setup`, legacy links
  `/settings?tab=availability&step=hours`, `/settings?tab=payments&step=payments`); C10 reads
  `soloBooking.design`; C11 owns the Stripe dialog/status (`features/settings/stripe/StripeRow`) and
  extends `BookingForm::design()` with an embed attribute.

## Goals / Non-Goals

**Goals:** V8 behaviour and look on real data; one draft with exact per-section dirty tracking;
honest partial-save reconciliation; nothing secret in the draft or browser storage; a validated
`form_design` with one resolver; small, testable pure modules.
**Non-Goals:** see proposal.

## Decisions

### D1. Draft model: typed values + staged exception operations, local to the screen

```ts
// features/settings/lib/values.ts
interface SettingsValues {               // typed view of the options the screen edits
  name, business_name, bio, admin_email, business_timezone, currency: string;
  accept_cash, notif_new_booking, allow_customer_cancel: boolean;
  availability: WeeklyHours;            // Record<DayKey, [startMin, endMin][]>, 1440 = midnight
  min_notice, max_advance, buffer_after, reminder_hours, cancel_cutoff_hours: string;
  form_design: FormDesign; timezone_mode: 'business' | 'customer';
  success_message, redirect_url, reply_to_email: string;
  [ `email_${kind}_${'subject'|'message'}` ]: string;   // '' = server default
}
fromServer( rows, defaults ): SettingsValues;          // conversions listed in Context
toServer( values, keys ): Record<string, string>;      // only the given keys, server formats
// features/settings/lib/draft.ts
interface Draft {
  values: Partial<SettingsValues>;                     // overrides of the saved snapshot only
  redirectMode?: 'message' | 'redirect';               // V8: mode itself is a change
  creates: PendingException[];                         // { tempId, type, date, start, end, title }
  deletes: number[];                                   // saved exception ids
  errors: Record<string, string>;                      // field key | `exception:<tempId|id>` → message
}
```
- `useReducer` in `features/settings/index.tsx` (UI state stays local; no store library). The saved
  snapshot is always the current `GET options` / `GET schedule_exceptions` data, so a refetch (e.g.
  after C11 saves Stripe keys) never discards draft edits; a draft value equal to the snapshot is
  dropped (`setValue` normalises), so "type then undo" is clean.
- Dirty = deep-equal per key (availability compared as sorted minute ranges, not JSON text).
  `changedSections()` maps keys to sections through the registry (D3); Availability is also dirty
  with any create/delete; Booking form also when `redirectMode` differs from the saved mode.
- Toggling a day off remembers its ranges for this screen visit; on again restores them, else
  9:00–17:00 (V8 `previousHours`).
- Email fields show `override || server default` as editable text; on input, a value equal to the
  server default or blank is stored as `''` (V8 `editableValue`).
- Stripe keys are **not** part of `SettingsValues`; `toServer` can never emit them (unit-tested).
*Rejected:* keeping the server's string map as the draft (boolean/JSON formats leak into every
component and dirty checks give false positives on JSON key order); a global store (the draft
dies with the screen by design and only one screen edits it).

### D2. Save pipeline and reconciliation (`lib/save.ts`, injected API functions)

`saveDraft( draft, snapshot, api ): Promise<SaveOutcome>`:
1. Client validation first (D6). Any error → no request; navigate to the first failing field.
2. If option keys changed: `POST options` with `toServer(values, changedKeys)` (only changed keys;
   unchanged secrets and other keys are never sent). 422 with `errors` → map to fields, stop.
   Network/5xx → `failed`, stop (exceptions are not sent: a time-zone change in the same draft
   must be stored before dates are resolved to UTC).
3. Creates in date order, sequentially: `POST schedule_exceptions`. Each success removes that
   pending create from the draft **immediately** (so a later failure/retry can never resend it);
   422 → `errors['exception:'+tempId]`, keep; other failures → keep and stop.
4. Deletes sequentially: `DELETE schedule_exceptions/{id}`; success **or 404** removes the id.
5. Outcome: `saved` (draft empty) | `partial` (options stored, some dates left) | `failed` |
   `invalid`. The reducer applies the outcome: saved option keys leave `values`, remaining
   pending operations and errors stay.
Retry (**Try again**, Save, Ctrl/Cmd+S) runs the same function on what is left.
Exception end time: `toServer` sends `HH:MM:00`; date entries offer ends up to 23:45 (the server
cannot parse 24:00 wall time — listed deviation).
*Rejected:* parallel option + exception requests (time-zone ordering bug above); a new batch
endpoint (handoff says separate endpoints; reconciliation is cheap on the client).

### D3. One registry drives navigation, search, dirty markers and deep links

`features/settings/registry.ts` (translated at call time):
`sections(): { id, group, label, icon, intro, fields: { key, label, terms, part? }[] }[]` with the V8
`areas` content (ids `profile, payments, availability, rules, booking-form, notifications,
templates`; groups Business / Bookings / Communication; field keys as in V8 plus `timezone_mode`;
Payments' card row key `card_payments`). `terms` are one translatable space-separated string per
field (translator comment: "search words, space separated").
`lib/search.ts`: `normalize`, `searchSettings(sections, query, weekdayNames)` → V8 `matches()`
ranking (exact label 5, prefix 4, contains 3, alias 2, else 1; every word must hit label + terms +
section + group), results grouped by section and sorted by best rank; a word of ≥ 3 letters that
starts a localized weekday name (Intl `weekday:'long'`, site locale) turns the Weekly hours result
into "`<Weekday>` hours" with target `day-<dayKey>`.
`lib/routes.ts`: `parseSettingsPath(section?, part?)`, `settingsPath(section, part?)`,
`legacyTabToPath(tab)` (`profile|availability|payments|notifications|booking-form`), `targetPart()`
(V8 `navigate` rules: `exceptions` → `time-off`; `email_<kind>_*` → `<kind>`;
`cancel_cutoff_hours` with cancellations off → `allow_customer_cancel`; `redirect_url` in message
mode → "Redirect to a page" button; `success_message` in redirect mode → "Show a message" button).

### D4. Routing

`config/routes.tsx`: Settings path becomes `/settings/:section?/:part?`. Unknown section →
`<Navigate replace>` to `/settings/profile`; `/settings` alone → `/settings/profile` unless it has
`?tab=` (→ mapped path, other query params such as `step` preserved). `#/options` legacy redirect
unchanged. Section switches use `navigate()` (push), matching V8 `history.pushState`; the draft
lives in the screen, not the route, so switching never loses it. C1 `routeToSubmenuHref` must map
every `/settings/*` path to the Settings submenu (test added here).

### D5. Leave protection

- `beforeunload` while dirty (native prompt; reload/close/full navigations, WP links to other
  admin pages).
- In-app: a capture-phase document `click` listener (`hooks/useLeaveGuard.ts`) intercepts primary
  clicks on `a[href]` whose resolved URL is this document with a different hash route outside
  `/settings` (WP submenu items `admin.php?page=solo-booking#/…` and router `Link`s — React's root
  listener sees `defaultPrevented` and skips). It opens `ConfirmDialog` "Leave without saving?" →
  **Keep editing** / **Leave without saving** (danger; proceeds to the href). Pure predicate
  `isInAppLeave(href, location)` in `lib/leave.ts`.
*Rejected:* `useBlocker` (needs a data router; and react-router cannot block POP entries it did
not create, which is exactly what WP submenu hash links produce). Browser Back/Forward between
hash routes is not interceptable without that rewrite → listed deviation.

### D6. Validation

Client (before any request, V8 `submitSettings` order): `name` and `admin_email` required **only
when changed in this draft** (a never-filled profile must not block a first hours save from the
setup flow — deviation from V8, which always requires them), `admin_email`/`reply_to_email`
email format when non-empty, weekly hours (`lib/hours.ts` `scheduleError`: end after start, no
overlap — first error wins, message names the day), redirect in redirect mode: `http(s)`, host
equals `soloBooking.site_url` host, no credentials → "Enter a full link on %s, including
https://". Messages: "Please complete this field.", "Enter a valid email address.", "Choose an
end time after the start time on %s.", "The hours on %s overlap. Choose a later start or an
earlier end.".
Server (authoritative, `OptionService::validate()` runs on the whole input before any write and
throws one `ValidationException(firstMessage, errors)`):

| Key | Rule | Message |
|---|---|---|
| `form_design` | `Enums/FormDesign::sanitize()` non-null | "Choose one of the available form designs." |
| `timezone_mode` | `business` or `customer` | "Choose how times are shown to clients." |
| `admin_email`, `reply_to_email` | `''` or `is_email()` | "Enter a valid email address." |
| `redirect_url` | existing same-site rule | existing message |
| `availability` (review) | JSON object of weekday => list of `{start,end}` (`Support\WallClock::ranges`: valid times, end after start, no overlap) | "Each day needs valid hours that end after they start and do not overlap." |
| `min_notice` 0–720 h, `max_advance` 1–366 d, `buffer_before`/`buffer_after` 0–240 min (review) | whole number in range | "Enter a whole number from %1$d to %2$d." |

Other keys keep today's sanitising. *Review follow-up:* malformed `availability` (e.g.
`{"monday":["x"]}`) used to be stored and broke `SlotService`; unbounded rules are now refused.

**Midnight (review):** a Midnight end is stored as `23:59:59`. `Support\WallClock::minutes()` reads
it (and `24:00`) as 1440 for `SlotGenerator`, `BusinessHours` and `HoursPreviewRequest`, so a
22:00–Midnight day offers the slot ending at 24:00 (`23:00:00-00:00:00`); the visitor form's
`slotTimes` puts such an end on the next day.

### D7. `form_design`, one resolver, owner preview

- `Enums/FormDesign` (final class, CLAUDE.md enum style): `COAST`, `BLOOM`, `TEMPO`,
  `FALLBACK = COAST`, `all(): string[]`, `sanitize($value): ?string` (string, trim, lowercase,
  whitelist). C10/C11 reuse it.
- `Shortcodes\BookingForm::design(): string` = owner preview (D7b) ?? `sanitize(Option form_design)`
  ?? `FALLBACK`; localized as `soloBooking.design`. C11 inserts its embed attribute between
  preview and option; C10 reads `soloBooking.design` (and adds `data-design`).
- D7b **Try this design**: link = `useSetup().booking_page.url` + `sb_design_preview=<draft
  design>` (`target=_blank`, `rel=noopener`). `design()` honours the parameter only when
  `current_user_can('manage_options')` and the value sanitises; it never writes the option. With no
  booking page the link is replaced by text "Publish your booking page to try a design." and the
  Booking page row (C4 manager) is the next step. Until C10 lands the visitor form looks the same
  for every design (documented).
*Rejected:* honouring a public `?design=` (C11 D4: visitor-controllable cache keys) — the owner-only
gate keeps that rule; previewing only the saved design (V8 "Try this design uses the selected
style").
- `ui/src/lib/formDesigns.ts` (owned here, pure): `formDesigns(): { value, label, description }[]`
  (implemented as a function, not a `FORM_DESIGNS` constant, so labels translate at call time)
  (Coast "Guided steps", Bloom "Service cards", Tempo "Time first"), `DEFAULT_FORM_DESIGN`,
  `isFormDesign()`, `designLabel()`, `previewUrl(pageUrl, design)`.

### D8. Payments section and Stripe boundary

Currency select (USD, EUR, GBP, AUD, CAD, CHF, INR, labels "USD — US dollar" …, stored value kept
even if unlisted), Accept cash switch, blocked notice when draft cash is off and card payments are
not ready ("Clients can’t book services that require a deposit until you enable cash or set up
Stripe."), link to Services. **Card payments** row = `features/settings/stripe/StripeRow.tsx`, the
mount point C11 replaces: shows "Connected"/"Not connected" (`Badge`; connected = publishable key
row non-empty and both `has_stripe_*`) and a disclosure **Set up Stripe** / **Manage** revealing
today's three inputs (publishable text, two password inputs, `autocomplete="off"`,
`spellCheck={false}`, "Saved — enter a new secret to replace" placeholders) with its own **Save
keys** button → `POST options` with the non-empty keys only, values held in component state and
cleared on success/close. Never in the draft, never in Web Storage. *Rejected:* building the V8
dialog here (C11 owns it; avoid throwaway work) and dropping the inputs until C11 (regression in
between).

### D9. `buffer_before` is not exposed (deviation from roadmap D4 premise)

D4 keeps `buffer_before` because it was believed to be enforced; it is not (Context). A control
that changes nothing would be a bug. Booking rules shows V8's single **Buffer after sessions**
pick-one (None/5/10/15/30 min; "Used when a service has no buffer of its own."). If the lead wants
it, a follow-up must first implement it in `SlotService::bookedRanges`, `Booking::isBooked` and
`SlotGenerator` (concurrency-critical) — out of scope here. `timezone_mode` **is** enforced (visitor
config, manage view) and is exposed in Booking form as **Times shown to clients**:
"Your business time zone" / "The client’s time zone", hint "When the two differ, the other time
is shown too."

### D10. Client preview and email preview are client-rendered from the draft

`ClientPreviewDialog` (C1 `Dialog size="md"`, title "Client preview") per section, from the draft
+ `useAllBookingTypes()` (active services: name, `formatDuration`, `formatCurrency(price, draft
currency)` or "Free"): profile (avatar initials, business name or owner, owner, bio, services),
payments (methods: Card when Stripe connected, Cash when draft cash; else "Paid services are
unavailable."; services), availability (`POST /hours_preview`, see the reconciliation below, for
the next 7 business-local days from `lib/preview.ts` `previewDates`, or — on the Time off tab with
entries — the changed dates;
heading "Business hours · <zone>"; "Closed" when empty), rules (notice/advance/cancellation
sentences), notifications (sample ticket + confirmation/reminder sentences), booking-form (outcome
card). Templates swap the header action to **Preview email**: `EmailPreviewDialog` "To <sample
client> · Reply to <reply_to || admin_email>", subject and message (`white-space: pre-line`, plain
text, never HTML) with `{customer_name}`, `{service}`, `{business_name}`, `{date_time}` replaced by
sample values (translated "Jordan Ellis", first active service or translated "Consultation",
draft business name or owner name, tomorrow 9:30 in site locale), the sample ticket, "Sample email
only. Nothing will be sent." Both previews block on weekly-hours errors (focus the error first,
V8 `checkHours`). Placeholder names come from `GET options.email_placeholders` (server constant)
so the chips cannot drift. *Rejected:* a server preview endpoint (one more route for four string
replacements; handoff: "client previews illustrate").

**Reconciliation with CONTRACTS.md (implementation):** CONTRACTS makes C3's `BusinessHours` the one
owner of "open hours on a date" and says later changes reuse it. A client-side `windowsOn` would be
a second implementation, so the availability preview posts the draft instead: `POST /hours_preview`
(admin) → `HoursPreviewRequest` (weekly ranges, staged entries, ids staged for removal, 1–31
dates) → `BusinessHours::preview()`, which shares the projection with `windowsFor()` and adds the
staged entries / skips the removed ids. Jest 3.15's projection cases moved to PHP
`SettingsApiTest`; `lib/preview.ts` keeps only `businessToday`, `addDays` and `previewDates`.

### D11. Shortcuts and search keyboard model (`hooks/useSettingsShortcuts.ts`)

Document `keydown` while the screen is mounted and no dialog is open: `/` (target not
input/textarea/select/contenteditable) → focus + select search; Ctrl/Cmd+S → `preventDefault`
always, save when dirty and not already saving. In the search input: ArrowDown → first result,
Enter → open first result, Escape → clear + blur. In results: ArrowUp/Down move (Up from the first
returns to the input), Escape → clear + focus input. Opening a result: navigate (D3), clear
search, collapse the phone list, focus the target control (or the section `h2`, `tabIndex=-1`),
`scrollIntoView({block:'nearest'})`, add the `is-found` highlight (V8 `guide`), and on < 761px
scroll the editor to the top.

## API contract changes

| Endpoint | Change |
|---|---|
| `GET /options` (admin) | adds `email_placeholders: string[]` = `EmailTemplates::PLACEHOLDERS` (`customer_name, service, business_name, date_time`). Rows may now include `form_design`. Existing fields unchanged. |
| `POST /options` (admin) | accepts `form_design`. Validates every provided key **before writing any** (table D6). 422 body: `{ success:false, message: <first error>, errors: { <key>: <message> } }`. Success body unchanged. |
| `schedule_exceptions` | unchanged. |
| `POST /hours_preview` (admin, new) | body `{ availability: <weekly ranges>, creates: [{type,date,start,end}], deletes: [ids], dates: [Y-m-d…] }` → `{ data: { <date>: [{start,end}] } }` from `BusinessHours::preview`; 422 with `errors` on bad input; 403 for non-admins. Read-only. |
| Error envelope | `ValidationException( string $message, array $errors = array() )`; `ApiExceptionHandler` adds `errors` when non-empty (all other 422s keep `errors: {}`). |
| Visitor config `soloBooking` | adds `design: 'coast'|'bloom'|'tempo'` (block and shortcode share `callback()`). `sb_design_preview` query honoured for `manage_options` only. |

No list endpoint changes → no sorting whitelist, pagination or `per_page` concerns in this change.
`ui/src/lib/api.ts`: non-2xx throws `ApiError extends Error { status: number; code?: string; errors:
Record<string,string> }` (message unchanged, so existing callers keep working).

**Reconciliation with C6 (merge of `feat/coast-v8`):** C6 bookings landed its own `ApiError(message,
status, code?)` for `slot_unavailable`. The two are merged into one class: constructor
`ApiError( message, status, code?, errors = {} )`, so C6's calls are unchanged and this change's
field errors move to the fourth argument. `lib/api.test.ts` keeps both sets of cases.

## Data flow and query invalidation

| Action | Requests | Invalidates |
|---|---|---|
| Open Settings | `GET options` (`queryKeys.options`), `GET schedule_exceptions` (`queryKeys.scheduleExceptions`), `useSetup()` (`queryKeys.setup`, C4), `useAllBookingTypes()` lazily when a preview opens | — |
| Save (any option key) | `POST options` | `options`, `slots`, `setup`, `dashboard`; sets `window.soloBooking.currency` when currency changed (other screens format with it) |
| Save (date ops) | `POST`/`DELETE schedule_exceptions` | `scheduleExceptions`, `slots`, `dashboard` |
| Save keys (StripeRow) | `POST options` (keys only) | `options`, `setup` |
| After any successful save | `useSetupReturn(step).onSaved()` when `?step=` | (C4 handles `setup`) |

## Component tree

```
features/settings/index.tsx  (route params, draft reducer, save mutation, shortcuts, leave guard)
└ PageLayout(title "Settings", tile <PageMark name="settings"/>, summary, preferenceRows: coastal, reduce_motion,
  │          actions: Button(icon eye) "Client preview" | "Preview email")
  ├ SetupReturnBar step (C4, only with ?step=)
  ├ LoadingState(SettingsSkeleton) | ErrorState(onRetry)
  └ div.sb-settings (grid)
    ├ SettingsNav (Panel, nav aria-label "Settings sections")
    │  ├ SearchField(label "Search settings", aria-keyshortcuts "/", Kbd "/")
    │  ├ Button#expand (≤760: current label + chevron, aria-expanded/controls)
    │  ├ span role=status (sr-only "%d matching setting(s)")
    │  └ results: group headings + NavItem (icon, label, dirty dot aria-label "Unsaved changes", chevron, aria-current)
    │     | NoResults ("No settings found" / "Try “hours” or “email”." / Clear search)
    └ form.sb-settings-editor (Panel, noValidate, onSubmit=save)
       ├ SectionHero (h2 tabIndex -1, intro, coastal art)
       ├ <Section/> by id:
       │  ProfileSection · PaymentsSection(+ stripe/StripeRow) · AvailabilitySection
       │  (FilterTabs Weekly hours | Time off & custom hours; WeeklyHours → DayRow ×7, CopyHoursDialog;
       │   DateExceptions → DateTile rows, AddDateDialog, EmptyState, ErrorState)
       │  · RulesSection · BookingFormSection (DesignPicker, ChoiceButtons, outcome card)
       │  · NotificationsSection (related OptionRow links) · TemplatesSection (VariableChips)
       ├ SaveProblem (Notice danger role=alert, Try again)  — only after a failed/partial save
       └ SaveFooter (sticky; status role=status; Discard → ConfirmDialog; Button primary "Save changes", loading)
ClientPreviewDialog · EmailPreviewDialog · LeaveConfirm (ConfirmDialog)
```
Inventory components used: `PageLayout`, `PageMark`, `Panel`, `Button`, `IconButton`, `Badge`,
`Avatar`, `DateTile`, `Switch`, `Input`, `Textarea`, `Select`, `Kbd`, `Skeleton`, `FormField`,
`SearchField`, `FilterTabs`, `SectionHeading` (group titles), `Notice`, `EmptyState`,
`NoResults`, `ErrorState`, `LoadingState`, `Dialog`, `ConfirmDialog`, `Toaster`, `Tooltip`.
Feature-only components (no second consumer): `SettingsNav`, `NavItem`, `SectionHero`,
`SaveFooter`, `SaveProblem`, `OptionRow` (V8 `.option`: title + hint + control/link),
`ChoiceButtons` (V8 `.pick-one`, `role="group"` of `aria-pressed` buttons — used only in Settings),
`DesignPicker` (+ CSS thumbnails), `VariableChips`, the section/dialog components above.
`Icon` gains (if absent): `person`, `form`, `layers`, `replay`, `cash`, `page`, `alert`, `mail`,
`arrowRight`, `checkCircle`.
Feature CSS: `features/settings/settings.css` in `@layer components` (grid, sticky nav/footer,
section art, design thumbnails, `is-found`, `sb-settings-arrive`) — everything else utilities.

## Responsive behaviour (from `settings.css`)

| Viewport | Behaviour |
|---|---|
| > 1200 | grid `clamp(256px,23%,300px) 1fr`, gap 22; nav sticky `top: admin-bar + 21px`, `max-height: calc(100dvh - top - 16px)`, results scroll; footer sticky bottom; slot row `minmax(138px,1fr) minmax(285px,1.6fr) 76px`; section art 124px |
| ≤ 1200 | nav column 237px, nav padding 13; slot row `145px 1fr auto`; time selects 104px |
| 761–1000 | header tools pushed to the end |
| ≤ 1000 | nav column 222px; day row: ranges move to a second row (indent 48px inline-start), actions stay top-end; hero intro max 68%; design cards gap 8, thumbnail 83px |
| ≤ 760 | single column; nav static, list hidden unless expanded or searching (results max 42dvh); `Kbd` hidden; field pairs stack; option rows wrap (card row button under text); hero 105px, h2 21px; header tools full row |
| ≤ 620 | design cards one column, row layout `95px 1fr auto`, thumbnail 70px |
| ≤ 520 | editor padding 16; footer wraps, actions at end; smaller pick-one; ranges without indent; template type select full width |
| height ≤ 840 | spacing unit 17px, hero 102px, footer 63px |
Touch targets stay ≥ 40px at ≤ 782px (`admin-responsive`), above V8's 28–32px icon buttons.

## Motion

- Section switch: editor contents `sb-settings-arrive` 220ms ease-out (opacity .45→1, translateY 4px).
- Search result target: `is-found` highlight 1.45s (V8 `guide`: warm background + 7px ring for the first 25%).
- Nav chevron: opacity/translateX 140ms on hover/focus/current/search.
- Dialogs, toasts, switches: C1 defaults.
- Reduced motion (OS or C1 preference `data-sb-motion=reduce`): all of the above off via C1's
  kill switch; navigation, focus and highlight state still apply (highlight shows statically).

## Accessibility

- Directory is `nav aria-label="Settings sections"`; current item `aria-current="page"`; dirty
  dot has `aria-label`/`title` "Unsaved changes"; result count in a polite status region.
- Search input `aria-controls` the results list, `aria-keyshortcuts="/"`.
- Footer status `role="status"`; save failure notice `role="alert"` with focus moved to **Try
  again**; field errors: `aria-invalid` + `aria-describedby` → message `role="alert"`; first
  invalid control focused.
- Switches are labelled (`role="switch"`); `ChoiceButtons` and design cards use `aria-pressed`
  inside a labelled group; day switches `id="day-<key>"`; time selects labelled "<Day> start 1".
- Dialogs: C1 Radix (focus trap, Esc, return focus to opener: Copy, Add date, Discard, previews).
- After section navigation focus goes to the target control or the section heading.

## i18n

All strings `__()`/`_n()`/`sprintf` with `'solo-booking'` and translator comments. Plurals:
"Unsaved changes in %d sections", "%d matching setting(s)", "%d hour(s)", "%d hour(s) before",
"%d date change(s) weren’t saved". Dates/times/weekday names via `Intl` with the site locale
(`lib/format.ts`), week order from `start_of_week`, durations via `formatDuration`, money via
`formatCurrency` with the draft currency. Email defaults come translated from the server.

## Risks / Trade-offs

- [Draft lost on browser Back] → deviation documented; beforeunload covers reloads.
- [Partial save confuses owners] → explicit notice text says which part is still in the draft.
- [Client preview drifts from the slot engine] → the preview is computed by the server's
  `BusinessHours` (reconciliation under D10), so it cannot drift.
- [`window.soloBooking.currency` mutation] → single assignment after a successful save; noted for
  C12 if a config context replaces the global.

## Migration Plan

Additive option and response fields; no schema change. Rollback = revert; a stored `form_design`
row is harmless (ignored) and dropped with `sb_options` on uninstall.

## Known deviations from V8

- Concept-only items not shipped: sample/demo Stripe keys and "Apply to preview", "Compare
  designs" gallery link, currency hint about relabelling sample data, sessionStorage persistence,
  plugin top bar preference.
- Stripe row is an interim inline key form until C11's dialog (V8 `payment-setup.png` is C11).
- Profile name/email required only when changed in the draft (D6).
- `buffer_before` not shown (D9); `timezone_mode` added to Booking form (roadmap D4, not in V8).
- Date entries end at 23:45 at the latest (no "Midnight" for dates).
- Browser Back/Forward away from Settings is not intercepted (D5).
- Touch targets ≥ 40px at ≤ 782px.
- Visual harness shows the harness time zone instead of New York (C1 D12).
- "Try this design" shows identical forms until C10 renders the designs.
- Implementation notes (reconciled while building): the V8 settings date tile (month over day,
  warm 45×49) differs from C1 `DateTile` (weekday + day, coral band), so it is feature-local CSS
  (`.sb-settings-date-tile`); the `?section=` legacy parameter is mapped like `?tab=` because the
  dashboard and C3 links use it; setting ids are `setting-<key>`; React portal events bubble to the
  settings `<form>`, so dialog forms stop their submit event; focus returns to the opener through
  `hooks/useOpener` (Radix only restores to its own triggers).
- The Services link inside the Payments sentence is underlined (axe `link-in-text-block`); V8 shows
  colour only. The save footer is a `<div>`, not `<footer>` (axe `landmark-contentinfo-is-top-level`).
- Save is disabled on a clean draft (as V8), so the C4 "Turn on at least one day" hint now appears
  only when an owner saves after switching every day off.
- At 820px WordPress folds its admin menu (core behaviour ≤ 960px) while the V8 page keeps it
  expanded, and the C1 page header wraps its actions; both are shell-level (C1), not settings.
- Dialogs are centred in the viewport by C1 `Dialog`; V8's native `<dialog>` sits slightly left.
- Settings tokens (`--sb-color-settings-*`) live in `tokens.css`, which also feeds the visitor form's
  `:host`; they are unused there.
- Visual compare (after the C6 merge): 1920/1366/1024 match V8 in layout, type and states (data and
  zone label differ); 820 differs by the WP-folded menu and wrapped header (above); at 390 the V8
  concept opens scrolled to the editor while the plugin opens at the page top, so the composites
  are offset though the stacked layout matches.
