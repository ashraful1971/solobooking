# service-questions Specification

## Purpose
Lets the owner ask clients extra, per-service questions when they book, and keeps each booking's
answers as a fact of that booking, shown wherever the owner reads it.

## Requirements

### Requirement: Services hold an ordered list of questions
A service SHALL hold any number of questions, each with a stable id, a type (`text` Short answer,
`textarea` Paragraph, `select` Dropdown, `checkbox` Checkbox), a non-empty label and a required
flag; a Dropdown SHALL have at least one option, with blank and duplicate options removed. The server SHALL
assign ids to new questions and keep existing ids on save.

#### Scenario: Questions are saved in order with ids
- **WHEN** the owner saves a service with questions "Car size" (Dropdown: Small, Medium, Large, required) and "Anything else?" (Paragraph)
- **THEN** the service's response lists both in that order, each with an id, and the Dropdown keeps its three options

#### Scenario: Ids survive edits
- **WHEN** the owner renames "Car size" to "Vehicle size" and moves it below "Anything else?"
- **THEN** the renamed question keeps its id

#### Scenario: Invalid definitions are refused
- **WHEN** a save has an empty label, an unknown type or a Dropdown without options
- **THEN** the save is refused with a field error and the stored service is unchanged

### Requirement: The public service list exposes only what the form needs
`GET /all_booking_types` SHALL include each service's questions with id, type, label, required and
options, and nothing else about them.

#### Scenario: Visitor form receives questions
- **WHEN** the visitor form loads services
- **THEN** each service carries its questions in the owner's order

### Requirement: Answers are validated against the service's current questions
Visitor and admin booking requests SHALL accept an optional `answers` object keyed by question id.
The server SHALL refuse a missing required answer, a Dropdown value not among its options, a Short
answer over 255 or a Paragraph over 2000 characters, with an error keyed `answers.<id>`; ids that are
not questions of the service SHALL be dropped. A required Checkbox SHALL be ticked.

#### Scenario: Missing required answer
- **WHEN** a visitor books a service whose "Car size" is required without answering it
- **THEN** no booking is created and the error is returned for `answers.<id of Car size>`

#### Scenario: Forged dropdown value
- **WHEN** the request sends "Huge" for "Car size"
- **THEN** the booking is refused with an error for that question

#### Scenario: Unknown ids are ignored
- **WHEN** the request includes an answer for an id the service does not have
- **THEN** the booking is created and that answer is not stored

### Requirement: Answers are stored as a snapshot on the booking
A booking SHALL store its answers in question order as id, type, label and value; optional
questions left blank and unticked checkboxes SHALL be left out. Later edits or deletion of the
service's questions SHALL NOT change a stored booking's answers.

#### Scenario: Renaming a question keeps old bookings intact
- **WHEN** a booking answered "Car size: Medium" and the owner later renames the question to "Vehicle size"
- **THEN** that booking still shows "Car size: Medium"

#### Scenario: Deleted question still shows on old bookings
- **WHEN** the owner deletes a question that an existing booking answered
- **THEN** the booking details still list that answer

### Requirement: Owner sees answers wherever a booking is read
Answers SHALL be shown in the booking details panel (an "Answers" block after the price rows,
before Notes, one label/value pair per answer; checkbox shown as "Yes"), in the owner's new-booking
email, and in the bookings CSV as one "Answers" column after "Notes" formatted `Label: value; …`.
A booking without answers SHALL show no Answers block and an empty CSV cell.

#### Scenario: Details panel
- **WHEN** the owner opens a booking with two answers
- **THEN** the details panel lists both labels with their values in order

#### Scenario: CSV is formula-safe
- **WHEN** an answer is `=SUM(A1)` and the owner exports bookings
- **THEN** the Answers cell is prefixed so it is not run as a formula

#### Scenario: Owner email
- **WHEN** a visitor books with answers
- **THEN** the owner's new-booking email lists each question and answer

### Requirement: Answers are personal data
The WordPress personal-data exporter SHALL include a booking's answers and the eraser SHALL clear
them with the rest of the booking's personal fields.

#### Scenario: Erase
- **WHEN** the site admin erases personal data for a client's email
- **THEN** their bookings' answers are empty afterwards

### Requirement: Admin booking form asks the same questions
The admin New booking and Edit booking form SHALL show the selected service's questions with the
same types, required rules and answer caps as the visitor form, prefill stored answers by id on edit, and
keep values for matching ids when the service is changed.

#### Scenario: Required question in New booking
- **WHEN** the owner creates a booking for a service with a required question and leaves it blank
- **THEN** the form shows "This field is required." for that question and does not submit

#### Scenario: Edit keeps answers
- **WHEN** the owner opens Edit booking for a booking with answers
- **THEN** each question is filled with the stored answer

#### Scenario: Save error keeps the draft
- **WHEN** saving the booking fails on the server
- **THEN** the message is shown in the form and every answer keeps its value
