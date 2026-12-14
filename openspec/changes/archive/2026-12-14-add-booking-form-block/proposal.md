## Why
Owners on the block editor expect to drag a "Booking form" block onto a page. Today the form can only be placed with the `[solo-booking]` shortcode, which feels dated and is easy to mistype.

## What Changes
- New dynamic block `solo-booking/booking-form` (no attributes). The front end renders exactly what the shortcode renders, through the same code path.
- In the editor the block shows a simple placeholder card ("Your booking form appears here") with a link to Settings; it does not run the live form.
- `BookingPage` recognises a published page that holds the block as well as the shortcode, and the Get started "create booking page" action now creates the page with the block.
- The shortcode keeps working unchanged.

## Non-goals
Block attributes (choose a service, colours), a live preview of the form in the editor, widgets/patterns.

## Impact
- PHP: new `Hooks/Actions/RegisterBlocks`, `Shortcodes/BookingForm` render reused, `App/Services/BookingPage`.
- UI: `ui/src/blocks/booking-form/{block.json,index.tsx}`, webpack entry `block`.
- Tests: integration (registration, render, page detection, page creation).
