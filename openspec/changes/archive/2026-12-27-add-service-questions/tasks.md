# Tasks

## 1. Backend

- [x] 1.1 Add nullable longText `questions` to `CreateBookingTypesTable` and nullable longText `answers` to `CreateBookingsTable` (edit in place, plugin unreleased); reinstall the dev site
- [x] 1.2 Add `Constants\QuestionType` (`TEXT`, `TEXTAREA`, `SELECT`, `CHECKBOX`, `ALL`) and the answer caps (text 255, textarea 2000)
- [x] 1.3 Add `Support\Questions::normalise()` (trim, assign/keep ids, drop options on non-select, de-duplicate options, refuse empty labels and Dropdowns without options)
- [x] 1.4 Add `Support\Questions::answer()` (validate `{id: value}` against questions, drop unknown ids, build the ordered snapshot, throw errors keyed `answers.<id>`)
- [x] 1.5 `BookingType`: add `questions` to `$fillable`, JSON encode on write and decode to an array on read; same for `Booking::answers`
- [x] 1.6 `BookingTypeRequest`: accept `questions` (`nullable`, `array`) and run `normalise()`; `BookingTypeResource` and the public `offered` output return `questions`
- [x] 1.7 `PublicBookingRequest` and `StoreBookingRequest`: accept and sanitize `answers` (`nullable`, `array`); `PublicBookingService` / `BookingService` call `answer()` with the chosen service and store the snapshot (create; update only when `answers` is sent, keeping answers to removed questions)
- [x] 1.8 `BookingResource` returns `answers` (`[]` when none)
- [x] 1.9 Owner email: pass answers from `BookingMailer` and list them in `admin_booking_notification.php` (escaped)
- [x] 1.10 `BookingExport`: "Answers" column after "Notes" (`Label: value; …`, checkbox as "Yes")
- [x] 1.11 `RegisterPrivacyHooks`: export answers, erase them with the other personal fields

## 2. Shared UI

- [x] 2.1 `types/api.ts`: `Question`, `QuestionType`, `Answer`; `questions` on `BookingType`, `answers` on `Booking`
- [x] 2.2 `lib/questions.ts`: `QUESTION_TYPES` (value + translated label), answer caps, `validateAnswers()`, `displayValue()`

## 3. Admin UI

- [x] 3.1 `features/booking-types/lib/questions.ts`: draft helpers (add, update, move, remove, options text ↔ array, validate)
- [x] 3.2 `Checkbox` atom on design-system tokens (used by the admin booking form)
- [x] 3.3 `features/booking-types/components/QuestionsEditor.tsx`: section heading + caption, question cards (label `Input`, type `Select`, Required `Switch`, Move up/down/Remove `IconButton`s, options `Textarea` for Dropdown), Add question (focuses new label); label and type stack in a narrow dialog
- [x] 3.4 Wire `QuestionsEditor` into `ServiceEditorDialog` (`toDraft` / `draftToPayload` / `validateDraft` include questions; submit blocked on question errors)
- [x] 3.5 `ClientPreviewDialog`: list the service's questions as the visitor sees them
- [x] 3.6 `shared/booking-editor`: `QuestionInput` (switch on type) in `BookingForm` after Notes; prefill on edit, keep matching ids on service change, same validation via `lib/questions.ts`, server `answers.<id>` errors shown on the field
- [x] 3.7 `BookingDetails`: "Answers" block before Notes, one label/value row each, hidden when empty

## 4. Visitor UI

- [x] 4.1 `flow/machine.ts`: `answers` in state, `SET_ANSWER` event, kept across back/forward, dropped for ids not in the chosen service
- [x] 4.2 `flow/validation.ts`: required/answer caps via `lib/questions.ts`; errors keyed `answers.<id>`
- [x] 4.3 `QuestionField` molecule: `Field` for Short answer / Paragraph, native select with "Choose…", full-width checkbox; ids, `aria-invalid`, `aria-describedby`, error text
- [x] 4.4 `DetailsView`: render questions after Message; "(optional)" suffix; focus first invalid incl. questions; `useBookingFlow` sends `answers`
- [x] 4.5 Base CSS for select and checkbox in `frontend/styles/`; check Coast, Bloom and Tempo overrides

## 5. Tests

- [x] 5.1 PHP (integration suite, which has WordPress's functions): `Support\Questions` (normalise ids/options/empty labels; answer required, select option, length, checkbox, unknown ids, order)
- [x] 5.2 PHP integration: save/update service with questions; public booking with valid and invalid answers; admin create/update with answers; snapshot unchanged after question rename/delete
- [x] 5.3 PHP integration: CSV Answers column incl. formula guard; owner email lists answers; privacy export and erase
- [x] 5.4 Jest: admin question draft helpers; `lib/questions.ts`
- [x] 5.5 Jest: visitor machine (`SET_ANSWER`, service change drops answers, back/forth keeps) and validation
- [x] 5.6 Playwright: owner adds four question types → visitor answers in each design → owner sees answers in details and CSV
- [x] 5.7 Playwright: required question focus/error, keyboard order and checkbox Space, axe pass on the details step and service dialog, 390 px layout

## 6. Verification

- [x] 6.1 `composer test`, `composer test:integration`, `composer lint`
- [x] 6.2 `npm run typecheck && npm run build && npm run lint:js && npm test`
- [x] 6.3 `bin/e2e-setup.sh` + `npm run e2e`
- [x] 6.4 Visual check of the service dialog, details step (all three designs) and booking details at 1920×972, 1366×768, 1024, 820 and 390; `npm run visual:regress` updated only where questions are shown (checked: also New booking, error states and Client preview; `visual:regress` needed no update, as services without questions look unchanged)
- [x] 6.5 Code review of the diff
- [x] 6.6 `openspec validate add-service-questions --strict`
