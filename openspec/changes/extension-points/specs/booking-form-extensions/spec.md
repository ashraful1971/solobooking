# Spec Delta

## Purpose

Lets add-on scripts extend the visitor booking form. They can place UI in named slots in every step,
collect extra fields saved as public booking meta, add client-side validation, and style their UI
inside the form's closed shadow root.

## ADDED Requirements

### Requirement: Form SDK is available before the form renders
Where the booking form is rendered, the form bundle SHALL define `window.soloBookingForm` before any add-on form script runs. It SHALL mount forms only after the page's scripts have run. The SDK SHALL expose `apiVersion`, equal to `SOLO_BOOKING_EXTEND_API`, plus `registerFill`, `unregisterFill`, `addFilter`, `removeFilter` and the form's input components. The SDK's filters SHALL be separate from the admin SDK's and from WordPress's global hooks.

#### Scenario: Fill present on first render
- **WHEN** an add-on form script registers a fill at the top level
- **THEN** the fill is in the form on its first render

#### Scenario: Several forms on one page
- **WHEN** a page has two booking forms
- **THEN** each form renders the registered fills, each with its own state

### Requirement: Named slots in every step
The form SHALL render a slot at each of these places, passing the listed props plus `design` (the form's design id) to every fill. Each slot name is stable:
- `form.services.after` ({ services })
- `form.time.after` ({ service, date })
- `form.details.fields` ({ service, slot, meta, setMeta, errors })
- `form.details.after` ({ service, slot })
- `form.payment.before` ({ service, amount })
- `form.confirmation.after` ({ booking })
- `form.manage.after` ({ booking })

#### Scenario: Empty slot
- **WHEN** nothing fills any slot
- **THEN** the form's markup and visuals are unchanged in the Coast, Bloom and Tempo designs

#### Scenario: Confirmation fill
- **WHEN** an add-on fills `form.confirmation.after`
- **THEN** after booking, the confirmation screen shows the fill below the core content, with the confirmed booking in its props

#### Scenario: Narrow form
- **WHEN** the form is 320px wide and `form.details.fields` has a fill
- **THEN** the fill gets the full field width and the form does not scroll horizontally

### Requirement: Extra fields write public booking meta
Fills in `form.details.fields` SHALL receive the current `meta`, `setMeta(key, value)` and an `errors` map for meta keys. The form SHALL send the collected `meta` with the booking. A 422 response with `errors["meta.<key>"]` SHALL keep the visitor on the details step, give the message to the fill as `errors[<key>]`, and move focus to the first invalid field.

#### Scenario: Field submitted
- **WHEN** a fill calls `setMeta('pro_referral', 'friend')` and the visitor books
- **THEN** the booking request carries `meta: { "pro_referral": "friend" }`

#### Scenario: Server error on a meta field
- **WHEN** the booking answers 422 with `errors["meta.pro_referral"]`
- **THEN** the details step stays open, the fill receives the message, and focus moves to the first invalid field

#### Scenario: Keyboard order
- **WHEN** the visitor tabs through the details step
- **THEN** the add-on fields come after the core fields and questions, and before the submit button

#### Scenario: Meta kept on going back
- **WHEN** the visitor fills an add-on field, goes back to pick another time, and returns
- **THEN** the add-on field keeps its value

### Requirement: Client-side validation filter
Before submitting the details step, the form SHALL apply the filter `solo-booking.form.validate` to its errors map, passing the current details and meta. Errors the filter adds for meta keys SHALL block the submission and show on those fields, like core errors.

#### Scenario: Add-on blocks submit
- **WHEN** an add-on's validate filter adds `pro_referral: "Tell us how you found us"` when it is empty
- **THEN** no request is sent, and the message shows on the add-on field with focus moved there

### Requirement: Add-on styles load inside the shadow root
Visitor-form stylesheets registered by add-ons SHALL be loaded inside each form's shadow root, after the core stylesheet. Add-on rules SHALL belong to an `extensions` cascade layer that comes after the core `designs` layer. The form SHALL stay hidden until the core and add-on stylesheets have loaded or failed, and never longer than the existing reveal timeout.

#### Scenario: Styled fill
- **WHEN** an add-on stylesheet styles `.pro-referral`
- **THEN** its fill is styled inside the form, and the site theme's rules for `.pro-referral` have no effect on it

#### Scenario: Stylesheet fails
- **WHEN** an add-on stylesheet answers 404
- **THEN** the form is revealed once the core stylesheet loads and works without the add-on styles

#### Scenario: Reduced motion
- **WHEN** the visitor asks for reduced motion and a step has add-on fills
- **THEN** moving between steps has no animation, as without fills

### Requirement: A failing fill cannot break the form
Each fill SHALL render inside its own error boundary. When one throws, only that fill SHALL disappear, and the visitor SHALL still be able to complete the booking.

#### Scenario: Fill throws
- **WHEN** a fill in `form.details.fields` throws during render
- **THEN** the details step shows every core field, the visitor can book, and no meta from that fill is sent
