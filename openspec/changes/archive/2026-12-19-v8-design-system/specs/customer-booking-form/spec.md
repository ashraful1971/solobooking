## MODIFIED Requirements

### Requirement: Shared design tokens resolve inside the customer form's Shadow DOM
Any `--sb-*` design token from the shared design-system token file referenced by styles inside the
customer-facing booking form SHALL resolve to its intended value, not an unset/initial value, when
the form is rendered inside a Shadow DOM.

#### Scenario: Token-based color renders correctly
- **WHEN** a component inside the customer form uses a `--sb-*` token (for example, the muted text
  colour)
- **THEN** the rendered color matches the token's value in the shared token file, the same value
  the admin app resolves for that token

## REMOVED Requirements

### Requirement: Admin panel styling is unaffected
**Reason**: The admin app is intentionally restyled to Coast V8 by the `admin-design-system`
capability, so "pixel-for-pixel unchanged" no longer holds; the remaining intent (admin and visitor
styling must not affect each other) moves to "Visitor form styling is independent of the admin
stylesheet".
**Migration**: None.

## ADDED Requirements

### Requirement: Visitor form styling is independent of the admin stylesheet
The customer booking form SHALL be styled only by its own stylesheet and the shared design tokens;
it SHALL NOT load the admin app stylesheet, and its appearance SHALL NOT change when the admin
design system changes.

#### Scenario: Admin stylesheet not loaded
- **WHEN** a page with the booking form loads
- **THEN** the admin app stylesheet is not requested and no admin-only class rule is present in the shadow root's styles

#### Scenario: Appearance unchanged by the admin redesign
- **WHEN** the booking form is captured at 1366×768 and 390×844 after the admin design-system change
- **THEN** it matches the screenshot baseline taken before that change within 1% of pixels

#### Scenario: Plugin fonts available to the form
- **WHEN** a page with the booking form loads
- **THEN** the plugin font stylesheet is loaded in the document so its font families are usable inside the shadow root
