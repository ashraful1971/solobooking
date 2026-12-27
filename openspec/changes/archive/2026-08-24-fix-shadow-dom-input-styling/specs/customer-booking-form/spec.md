## Purpose

Defines the observable presentation and usability contract for the public customer-facing
booking form rendered by the `[solo-booking]` shortcode, covering that shared design tokens
and shared input styling actually apply within the Shadow DOM the form renders in.

## ADDED Requirements

### Requirement: Shared input styling applies inside the customer form's Shadow DOM
Any form control in the customer-facing booking form using the shared `.sb-input` styling
class SHALL render with that styling applied, since the form is rendered inside a Shadow DOM.

#### Scenario: Service selection dropdown is styled
- **WHEN** the customer form is rendered and a service dropdown using `.sb-input` styling is
  displayed
- **THEN** it renders with the same visual styling (border, padding, font) as other styled
  inputs on the same form, not as an unstyled native browser control

### Requirement: Shared design tokens resolve inside the customer form's Shadow DOM
Any `--sb-*` design token referenced by styles inside the customer-facing booking form SHALL
resolve to its intended value, not an unset/initial value, when the form is rendered inside a
Shadow DOM.

#### Scenario: Token-based color renders correctly
- **WHEN** a component inside the customer form uses a `--sb-*` token (for example, muted label
  text color)
- **THEN** the rendered color matches the token's intended value, consistent with how the same
  token renders in the admin panel

### Requirement: Admin panel styling is unaffected
The admin panel, which renders in the normal light DOM rather than a Shadow DOM, SHALL continue
to render with unchanged visual styling.

#### Scenario: Admin panel visual regression check
- **WHEN** any admin panel screen using `.sb-input` or `--sb-*` tokens is rendered
- **THEN** its appearance is pixel-for-pixel unchanged from before this fix
