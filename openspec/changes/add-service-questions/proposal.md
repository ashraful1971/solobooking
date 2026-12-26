## Why
Owners need to know more than a name, email and phone before an appointment ("Which car model?",
"First visit?", "Any allergies?"), and what they need differs per service. Today the only place for
that is the free-text Message, so owners chase clients by email or phone.

## What Changes
- Each service gets an ordered list of **questions** (no set maximum), edited in the existing Edit service
  dialog. Four types: **Short answer**, **Paragraph**, **Dropdown** (owner-listed options) and
  **Checkbox** (one yes/no tick). Each question can be required.
- The visitor form's "Your details" step shows the chosen service's questions under Message, in all
  three designs (Coast, Bloom, Tempo), with the same field look, errors and focus behaviour.
- The admin New booking / Edit booking form shows the same questions, with the same rules, so a
  booking made by the owner matches one made by a visitor.
- The server validates answers against the service's current questions and stores them on the
  booking as a snapshot (question label + answer), like `service_name` already is.
- Answers are shown in the booking details panel, the owner's new-booking email, the bookings CSV
  (one "Answers" column), the client preview dialog, and the WordPress personal-data export/eraser.
- Only visitor answers have length caps; what the owner sets up has no count or length limit.
- Question types live in one place per layer (PHP `QuestionType` constants, TS `lib/questions.ts`)
  so a fifth type is a small, local addition.
- Migrations: the unreleased `CreateBookingTypesTable` and `CreateBookingsTable` are edited in
  place (new `questions` / `answers` text columns); no new migration, no new table.

## Non-goals
- Shared/reusable question sets across services, conditional questions, file upload, date/number
  types, multi-select, per-question placeholders or help text.
- Showing answers to the customer (confirmation screen, customer emails, manage page).
- Filtering or searching bookings by answer.

## Capabilities

### New Capabilities
- `service-questions`: defining per-service questions, validating and storing answers as a booking
  snapshot, and showing answers to the owner (details, email, CSV, privacy export/erase).

### Modified Capabilities
- `admin-services`: the Edit service dialog gains a Questions section.
- `customer-booking-form`: the Details step shows the service's questions.

## Impact
- **PHP**: `CreateBookingTypesTable` (`questions` longText, nullable), `CreateBookingsTable` (`answers`
  text, nullable); `Constants\QuestionType`; `Support\Questions` (normalise definitions, validate
  answers, build the snapshot); `BookingType` / `Booking` fillable + JSON handling;
  `BookingTypeRequest`, `PublicBookingRequest`, `StoreBookingRequest`; `BookingTypeResource`, the
  public booking-types output, `BookingResource`; `PublicBookingService`, `BookingService`;
  `BookingMailer` + `resources/views/emails/admin_booking_notification.php`; `BookingExport`;
  `RegisterPrivacyHooks`. `uninstall.php` unchanged (no new tables/options).
- **Admin UI**: `features/booking-types` (`components/QuestionsEditor.tsx`, `lib/questions.ts`
  draft helpers, `ServiceEditorDialog`, `ClientPreviewDialog`); `shared/booking-editor`
  (`BookingForm`, `BookingDetails`, validation); a `Checkbox` atom; `types/api.ts`.
- **Visitor UI**: `frontend/views/DetailsView.tsx`, `flow/machine.ts`, `flow/validation.ts`,
  `useBookingFlow`, new `ChoiceField` / `CheckField` molecules, base field CSS in
  `frontend/styles/` (checked in each design).
- **Shared**: `resources/js/lib/questions.ts` (types, answer validation, display value) used by both
  the admin app and the visitor form (`frontend/` may import `lib/` and `types/`).
- **Tests**: PHP unit (`Support\Questions`), integration (save service with questions, public and
  admin booking with answers, CSV, privacy export/erase); Jest (draft helpers, machine, validation);
  Playwright (owner adds questions → visitor answers → owner sees answers), phone viewport, a11y.
- **V8 references**: no V8 concept covers questions. The section reuses the patterns of
  `design-concepts/coast-v8/services.html` (`#service-dialog`), `booking.html` (details step) and
  `booking-details.png` (details panel rows); see design.md "Known deviations from V8".
