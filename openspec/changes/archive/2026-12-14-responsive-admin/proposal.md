## Why
Solo professionals manage bookings from their phone, but at 390px the admin panel breaks: Settings > Availability is ~572px wide (horizontal scroll), and the Bookings table clips Amount, Status and the edit action.

## What Changes
- At 782px and below (the WordPress mobile admin breakpoint) Bookings and Payments tables render as stacked cards with every key field and a 40px tap target.
- Availability day rows stack (day, then hours) and fit the card; settings navigation becomes a horizontally scrolling chip row.
- Side drawers become full-width sheets; interactive controls are at least 40px tall.
- Desktop layout is unchanged.
- New e2e spec `admin-mobile.spec.ts` at 390x844 covers every admin screen.
