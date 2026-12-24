## Purpose

Defines the observable presentation and usability contract for the public customer-facing
booking form rendered by the `[solo-booking]` shortcode, starting with responsive layout.

## ADDED Requirements

### Requirement: The booking form is usable on a mobile viewport
The booking form SHALL render as a usable, readable, full-width layout on viewport widths
typical of a mobile phone (down to 320px wide), with no horizontal scrolling of the page and no
element rendered narrower than it needs to be to show its content.

#### Scenario: Opening the form on a phone-width viewport
- **WHEN** the booking form is rendered in a browser viewport 375px wide
- **THEN** the form occupies the available width of its container (not a fixed fraction of a
  desktop layout)
- **AND** every field, button, and label is fully visible without horizontal scrolling

#### Scenario: Date/time picker on a phone-width viewport
- **WHEN** a customer opens the date or time picker popover on a 375px-wide viewport
- **THEN** the popover is fully visible within the viewport, not clipped or overflowing off
  screen

### Requirement: The booking form scales cleanly to desktop widths
The booking form SHALL retain a constrained, centered width on wide viewports rather than
stretching edge-to-edge, consistent with the current desktop presentation.

#### Scenario: Opening the form on a desktop-width viewport
- **WHEN** the booking form is rendered in a browser viewport 1280px wide
- **THEN** the form's visual presentation is unchanged from its current desktop appearance
