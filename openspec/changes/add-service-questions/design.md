# Design

## Context
- A service is one row in `sb_booking_types`; a booking copies the facts it was made with
  (`service_name`, `currency`, `source`) so later edits never rewrite history.
- The visitor form is one flow (`flow/machine.ts`) rendered by three designs that all use the same
  `Field` molecule in `DetailsView`. The admin New/Edit booking form is
  `shared/booking-editor/components/BookingForm.tsx` with `FormField` + `Input`/`Select`/`Textarea`.
- The plugin is unreleased, so `Create*` migrations are edited in place and the site reinstalled.
- `frontend/` may import only `lib/` and `types/` from the admin app.

## Goals / Non-Goals
**Goals:** per-service questions, four types, same rules on visitor and admin forms, answers kept as
a snapshot, shown wherever the owner already reads a booking; adding a type later touches one
constant, one validator branch and one renderer per UI.

**Non-Goals:** see proposal (shared sets, conditional logic, uploads, customer-facing display).

## Data shape
`sb_booking_types.questions` (longText, nullable, JSON array, no maximum count):
```json
[{ "id": "k3f9a2", "type": "select", "label": "Car size", "required": true,
   "options": ["Small", "Medium", "Large"] }]
```
- `type` ∈ `text | textarea | select | checkbox` (`Constants\QuestionType::ALL`).
- `id`: 6–12 chars `[a-z0-9]`, assigned by the server when missing, kept on edit, so answers stay
  matched when a label is reworded or questions are reordered.
- `label` must not be empty; `options` only for `select`: at least one, non-empty, unique.
- No count or length limits on what the owner sets up (owner-only, authenticated input).
  `longText` so a long list can never be cut off by MySQL's 64 KB `text` limit.

`sb_bookings.answers` (longText, nullable, JSON array, in question order, unanswered optional
questions left out):
```json
[{ "id": "k3f9a2", "type": "select", "label": "Car size", "value": "Medium" }]
```
`value` is a string; checkbox stores `"yes"` (ticked) and is left out when not ticked.

## Decisions
1. **JSON columns, not a `sb_booking_questions` / `sb_booking_answers` table.** Questions are
   always read with their service, answers with their booking, nothing queries or joins on them.
   Rejected tables: two models, FKs, uninstall and ordering work for no query that needs them.
2. **Answers are a snapshot with the label.** Matches "facts are stored when they happen": deleting
   or renaming a question never blanks or changes an old booking. Rejected storing only
   `{id: value}`: old bookings would lose their question text.
3. **One validator, server-side, `Support\Questions`.** `normalise(array): array` cleans owner
   definitions (called from `BookingTypeRequest::passedValidation()`); `answer(array $questions,
   array $input, array $previous = []): array` returns the snapshot or throws a
   `ValidationException` keyed `answers.<id>`. The form requests only sanitize `answers`; the
   booking services call `answer()`, because they already load the service (and, on edit, the
   stored answers). Rejected per-request rules: two copies of the same checks.
4. **Request contract: `answers` is an object `{ "<id>": "<value>" }`.** Unknown ids are dropped,
   required missing → error, select value must be one of the options, checkbox accepts `"yes"` or
   empty, text ≤ 255, textarea ≤ 2000. Rejected an array of `{id,value}`: harder to address errors.
5. **Admin booking form enforces the same rules as the visitor form** (user decision: consistent).
   On Edit booking, answers prefill from the snapshot by `id` (a booking's service cannot change).
   An edit that sends no `answers` leaves them as they are; one that does keeps the answers to
   questions the service no longer asks.
6. **Type registry per layer.** PHP: `QuestionType` constants + one `switch` in `Support\Questions`.
   TS: `lib/questions.ts` exports `QUESTION_TYPES` (value + translated label), `validateAnswer`
   and `displayValue` used by both UIs; each UI has one `QuestionInput` component that switches on
   `type`. Rejected a generic plugin/registry object: speculative for four types.
7. **Owner editing UI = inline list in the existing dialog, not a separate screen/dialog.**
   A "Questions for clients" section (heading + caption "Asked on the details step") sits between
   Deposit/estimate and the Active row. Each question is a compact bordered card:
   ```
   ┌───────────────────────────────────────────────┐
   │ [ Question label…………………… ] [ Short answer ▾ ] │
   │ (Dropdown only) Options, one per line          │
   │ [ Small\nMedium\nLarge                    ]    │
   │ Required (switch)            ↑  ↓  🗑           │
   └───────────────────────────────────────────────┘
   [ + Add question ]
   ```
   Reorder with up/down `IconButton`s (keyboard friendly), no drag and drop. Options are one
   `Textarea`, one per line, de-duplicated and trimmed on save. Rejected drag-and-drop and
   per-option inputs: more code and worse keyboard use for the same result.
8. **Visitor rendering** goes under "Message (optional)" with the same `.field` styles, through one
   `QuestionField` molecule: Short answer and Paragraph reuse `Field`; Dropdown is a native
   `<select>`; Checkbox is a wide `<label class="check"><input type=checkbox> text</label>`. Optional questions get the
   same "(optional)" suffix as Message. Rejected custom dropdowns: native is accessible and fits the
   Shadow DOM without portals.
9. **CSV: one "Answers" column** (`Label: value; Label: value`), formula-guarded by `Support\Csv`.
   Rejected one column per question: services differ, so columns would be sparse and unstable.

## API contract changes
- `GET/POST/PUT /booking_types[/id]` (admin): request and response gain `questions` (array as above).
- `GET /all_booking_types` (public): each service gains `questions` (id, type, label, required,
  options) — nothing else is exposed.
- `POST /bookings/book` (public) and `POST/PUT /bookings[/id]` (admin): request gains optional
  `answers` object; validation errors come back as `answers.<id>` with the usual error envelope.
- `GET /bookings[/id]` (admin): response gains `answers` (snapshot array, `[]` when none).
- `GET /bookings/export`: new "Answers" column after "Notes".

## Risks / Trade-offs
- JSON in a text column cannot be indexed → acceptable, no filtering by answer (non-goal).
- A service edited while a visitor is on the details step: the server validates against current
  questions; a new required question returns a field error the form shows like any other → the
  visitor reloads questions via the existing services query refetch on error.
- No owner-side limits: a very long question list makes the dialog and the details step long →
  owner's choice; the dialog already scrolls and cards are compact.
10. **Caps only on visitor input.** Answers are public input stored per booking and sent by email,
   so they keep caps (255 / 2000). Owner definitions are authenticated and have none (user
   decision). Rejected owner caps (10 questions, 150-char labels, 20 options): arbitrary.

## Known deviations from V8
- The "Questions for clients" section in the service dialog, the question inputs on the visitor
  details step and the "Answers" rows in the booking details panel have no V8 mock-up; they are
  built only from existing V8 atoms, spacing and type styles.
