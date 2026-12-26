## MODIFIED Requirements

### Requirement: Edit service dialog
New service and Edit service SHALL open one dialog with name, description, duration, price, buffer
after session, deposit (type and amount), a live estimate of calendar time and deposit, a
"Questions for clients" section, and an Active switch. The server stays authoritative: its message
SHALL be shown in an alert inside the dialog without losing the draft.

#### Scenario: New service defaults
- **WHEN** the owner chooses New service
- **THEN** the dialog is titled "New service", Duration is 60 min, Active is on, there are no questions and "Create service" is the submit button

## ADDED Requirements

### Requirement: Questions section in the service dialog
The "Questions for clients" section SHALL sit between the estimate and the Active row, captioned
"Asked on the details step". Each question SHALL be a compact card: label input, type select
(Short answer, Paragraph, Dropdown, Checkbox), Required switch, named Move up / Move down / Remove
icon buttons, and an "Options, one per line" textarea for Dropdown only.

#### Scenario: Add question
- **WHEN** the owner clicks Add question
- **THEN** an empty Short answer card is added and its label is focused, and the button is hidden once there are 10 questions

#### Scenario: Add a dropdown question
- **WHEN** the owner clicks Add question, types "Car size", picks Dropdown and enters three lines
- **THEN** an options textarea is shown and saving stores a Dropdown with those three options

#### Scenario: Reorder with the keyboard
- **WHEN** the owner focuses Move down on the first question and presses Enter
- **THEN** it becomes the second question and focus stays on its Move down button

#### Scenario: Local validation
- **WHEN** the owner saves with a question whose label is empty, or a Dropdown with no options
- **THEN** the field shows an error, the dialog stays open and nothing is sent

#### Scenario: Save error keeps questions
- **WHEN** the server refuses the save
- **THEN** the alert shows its message and every question card keeps its values

#### Scenario: Narrow dialog
- **WHEN** the dialog is open at 390 px wide
- **THEN** the label input and the type select stack, and no card overflows horizontally

#### Scenario: Reduced motion
- **WHEN** the reduced-motion preference is set and a question is added, moved or removed
- **THEN** the change happens without animation

### Requirement: Client preview shows questions
The Client preview dialog SHALL show the service's questions as the visitor will see them on the
details step.

#### Scenario: Preview
- **WHEN** the owner opens Client preview for a service with questions
- **THEN** the preview lists each question label, marking optional ones "(optional)"
