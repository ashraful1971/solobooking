## ADDED Requirements

### Requirement: Screens hold up under zoom, long text, RTL, folded menu and other time zones
Every admin screen and visitor design SHALL stay usable at 200% zoom, with strings about 40% longer than English, in a right-to-left locale, with the WordPress menu folded or expanded, and when the browser time zone differs from the business time zone.

#### Scenario: 200% zoom
- **WHEN** each screen renders at 683×384 CSS pixels with device scale 2
- **THEN** there is no horizontal page scroll and primary actions and dialog footers are reachable

#### Scenario: Long strings
- **WHEN** each screen renders with the pseudo-locale
- **THEN** there is no horizontal page scroll and no button or tab label is clipped

#### Scenario: Right to left
- **WHEN** each screen and design renders with an RTL locale
- **THEN** there is no horizontal page scroll and the layout is mirrored

#### Scenario: Folded menu
- **WHEN** each admin screen renders at 961, 1024 and 1200px with the menu folded and expanded
- **THEN** there is no horizontal page scroll

#### Scenario: Time zones differ
- **WHEN** the business zone is `America/New_York` and the browser zone is `Asia/Tokyo`
- **THEN** admin dates, times, agenda grouping, the week panel and the slot picker show business time

#### Scenario: Reduced motion
- **WHEN** each screen renders with reduced motion requested
- **THEN** no animation is running and all information stays visible
