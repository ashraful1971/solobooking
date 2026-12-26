# Tasks

## 1. Backend

- [ ] 1.1 Add nullable longText `questions` to `CreateBookingTypesTable` and nullable text `answers` to `CreateBookingsTable` (edit in place, plugin unreleased); reinstall the dev site
- [ ] 1.2 Add `Constants\QuestionType` (`TEXT`, `TEXTAREA`, `SELECT`, `CHECKBOX`, `ALL`) and the answer caps (text 255, textarea 2000)
- [ ] 1.3 Add `Support\Questions::normalise()` (trim, assign/keep ids, drop options on non-select, de-duplicate options, refuse empty labels and Dropdowns without options)
- [ ] 1.4 Add `Support\Questions::answer()` (validate `{id: value}` against questions, drop unknown ids, build the ordered snapshot, throw errors keyed `answers.<id>`)
- [ ] 1.5 `BookingType`: add `questions` to `$fillable`, JSON encode on write and decode to an array on read; same for `Booking::answers`
- [ ] 1.6 `BookingTypeRequest`: accept `questions` (`nullable`, `array`) and run `normalise()`; `BookingTypeResource` and the public `offered` output return `questions`
- [ ] 1.7 `PublicBookingRequest` and `StoreBookingRequest`: accept `answers` (`nullable`, `array`); `PublicBookingService` / `BookingService` call `answer()` with the chosen service and store the snapshot (create and update)
- [ ] 1.8 `BookingResource` returns `answers` (`[]` when none)
- [ ] 1.9 Owner email: pass answers from `BookingMailer` and list them in `admin_booking_notification.php` (escaped)
- [ ] 1.10 `BookingExport`: "Answers" column after "Notes" (`Label: value; …`, checkbox as "Yes")
- [ ] 1.11 `RegisterPrivacyHooks`: export answers, erase them with the other personal fields

## 2. Shared UI

- [ ] 2.1 `types/api.ts`: `Question`, `QuestionType`, `Answer`; `questions` on `BookingType`, `answers` on `Booking`
- [ ] 2.2 `lib/questions.ts`: `QUESTION_TYPES` (value + translated label), answer caps, `validateAnswers()`, `displayValue()`

## 3. Admin UI

- [ ] 3.1 `features/booking-types/lib/questions.ts`: draft helpers (add, update, move, remove, options text ↔ array, validate)
- [ ] 3.2 `Checkbox` atom on design-system tokens (used by the admin booking form)
- [ ] 3.3 `features/booking-types/components/QuestionsEditor.tsx`: section heading + caption, question cards (label `Input`, type `Select`, Required `Switch`, Move up/down/Remove `IconButton`s, options `Textarea` for Dropdown), Add question (focuses new label); stacks under 480 px
- [ ] 3.4 Wire `QuestionsEditor` into `ServiceEditorDialog` (`toDraft` / `draftToPayload` / `validateDraft` include questions; submit blocked on question errors)
- [ ] 3.5 `ClientPreviewDialog`: list the service's questions as the visitor sees them
- [ ] 3.6 `shared/booking-editor`: `QuestionInput` (switch on type) in `BookingForm` after Notes; prefill on edit, keep matching ids on service change, same validation via `lib/questions.ts`, server `answers.<id>` errors shown on the field
- [ ] 3.7 `BookingDetails`: "Answers" block before Notes, one label/value row each, hidden when empty

## 4. Visitor UI

- [ ] 4.1 `flow/machine.ts`: `answers` in state, `SET_ANSWER` event, kept across back/forward, dropped for ids not in the chosen service
- [ ] 4.2 `flow/validation.ts`: required/answer caps via `lib/questions.ts`; errors keyed `answers.<id>`
- [ ] 4.3 `ChoiceField` (native select with "Choose…") and `CheckField` molecules matching `Field` (ids, `aria-invalid`, `aria-describedby`, error text)
- [ ] 4.4 `DetailsView`: render questions after Message; "(optional)" suffix; focus first invalid incl. questions; `useBookingFlow` sends `answers`
- [ ] 4.5 Base CSS for select and checkbox in `frontend/styles/`; check Coast, Bloom and Tempo overrides

## 5. Tests

- [ ] 5.1 PHP unit: `Support\Questions` (normalise ids/options/empty labels; answer required, select option, length, checkbox, unknown ids, order)
- [ ] 5.2 PHP integration: save/update service with questions; public booking with valid and invalid answers; admin create/update with answers; snapshot unchanged after question rename/delete
- [ ] 5.3 PHP integration: CSV Answers column incl. formula guard; owner email lists answers; privacy export and erase
- [ ] 5.4 Jest: admin question draft helpers; `lib/questions.ts`
- [ ] 5.5 Jest: visitor machine (`SET_ANSWER`, service change drops answers, back/forth keeps) and validation
- [ ] 5.6 Playwright: owner adds four question types → visitor answers in each design → owner sees answers in details and CSV
- [ ] 5.7 Playwright: required question focus/error, keyboard order and checkbox Space, axe pass on the details step and service dialog, 390 px layout

## 6. Verification

- [ ] 6.1 `composer test`, `composer test:integration`, `composer lint`
- [ ] 6.2 `npm run typecheck && npm run build && npm run lint:js && npm test`
- [ ] 6.3 `bin/e2e-setup.sh` + `npm run e2e`
- [ ] 6.4 Visual check of the service dialog, details step (all three designs) and booking details at 1920×972, 1366×768, 1024, 820 and 390; `npm run visual:regress` updated only where questions are shown
- [ ] 6.5 Code review of the diff
- [ ] 6.6 `openspec validate add-service-questions --strict`
