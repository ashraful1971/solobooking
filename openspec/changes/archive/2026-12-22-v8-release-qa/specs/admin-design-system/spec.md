## ADDED Requirements

### Requirement: No accessibility violations on any screen
Every admin screen, dialog, drawer, menu and toast, and every visitor design step, SHALL pass an axe-core scan with no serious or critical violation and no rule or element excluded for plugin-owned markup, except documented false positives.

#### Scenario: Toast visible
- **WHEN** a success or failure toast is shown and the page is scanned including the notification region
- **THEN** there is no violation, and the message is still announced and dismissible by keyboard

#### Scenario: Failed load
- **WHEN** a screen shows its load-error state
- **THEN** the scan passes and **Try again** is reachable by keyboard

#### Scenario: All screens
- **WHEN** each screen is scanned at 1366×768 and 390×844
- **THEN** no serious or critical violation is reported

### Requirement: Bundled fonts are subset to the supported scripts
The bundled font files SHALL contain Latin, Latin Extended, punctuation and currency glyphs, total at most 330 KB, and text in other scripts SHALL remain readable through the fallback stack.

#### Scenario: Size
- **WHEN** the built `.woff2` files are measured
- **THEN** their total is at most 330 KB

#### Scenario: Extended and other scripts
- **WHEN** a client named "Łukasz Żółć" and one named "Анна" are listed with a ₹ price
- **THEN** all text renders without missing-glyph boxes

### Requirement: Phone page header matches V8
At 782px and below the page header SHALL start within 4px of its position in the V8 concept, not counting the WordPress chrome.

#### Scenario: Phone header
- **WHEN** a plugin screen renders at 390×844
- **THEN** the header's offset from the top of the content area differs from the concept's by at most 4px
