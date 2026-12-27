## MODIFIED Requirements

### Requirement: Details step
The details step SHALL ask for "Full name", "Email" and "Phone" (required; `autocomplete` `name`,
`email`, `tel`; maximum 150, 254, 30 characters) and "Message (optional)" (maximum 1200), followed
by the chosen service's questions in the owner's order. It SHALL clear a field's error as soon as it
is edited, and keep every value when the visitor goes back to change the service or time.

#### Scenario: Back and forth keeps the draft
- **WHEN** the visitor fills all fields and questions, goes back to "Date & time" and picks another time
- **THEN** all fields and answers still hold their values

#### Scenario: Invalid email on blur
- **WHEN** the visitor types "sam@" and leaves the email field
- **THEN** "Enter a valid email." is shown for that field

#### Scenario: The message reaches the owner
- **WHEN** the visitor writes "Gate code 4512" in Message and books
- **THEN** the owner's booking details show "Gate code 4512"

## ADDED Requirements

### Requirement: Service questions on the details step
Each question SHALL render with the design's existing field style: Short answer as a text input
(maximum 255), Paragraph as a textarea (maximum 2000), Dropdown as a native select with an empty
"Choose…" first option, Checkbox as a full-width labelled checkbox. Optional questions SHALL carry
the "(optional)" suffix. Answers SHALL be sent only for the chosen service's questions.

#### Scenario: Changing service
- **WHEN** the visitor answers a question, goes back and picks another service
- **THEN** only the new service's questions are shown and only its answers are sent

#### Scenario: All three designs
- **WHEN** the form is rendered as Coast, Bloom and Tempo for a service with all four question types
- **THEN** each question uses that design's field look and the step has no layout overflow

#### Scenario: Phone viewport
- **WHEN** the details step is shown at 390 px wide
- **THEN** every question is full width and the checkbox label wraps without overlapping the box

#### Scenario: Keyboard and screen reader
- **WHEN** the visitor tabs through the details step
- **THEN** each question is reachable in order, is labelled by its question text, and the checkbox toggles with Space

### Requirement: Question answers are validated before submit
On submit, a missing required answer SHALL show "This field is required." under that question, mark
it `aria-invalid` with `aria-describedby`, and move focus to the first invalid field.

#### Scenario: Required question blocks submit
- **WHEN** the visitor submits without answering a required Dropdown
- **THEN** the error shows under it, focus moves to it and no request is sent

#### Scenario: Server rejects an answer
- **WHEN** the server returns an error for `answers.<id>`
- **THEN** that message is shown under the question and the other values are kept

#### Scenario: No questions
- **WHEN** the chosen service has no questions
- **THEN** the details step looks exactly as before
