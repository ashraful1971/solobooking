## Why
Store screenshots exposed UI details: calendars ignore the WordPress week start, the timezone note repeats itself ("UTC (UTC)"), the Profile time zone select does not show UTC or offset values, long service names clip on mobile, and long service names run into the Date column in the bookings list.

## What Changes
- Localized configs carry `start_of_week`; customer calendar, admin SlotPicker and Availability rows honour it.
- Timezone labels read naturally and never repeat.
- Profile time zone select always shows the stored value (UTC, fixed offsets, IANA).
- Long service names truncate in the mobile select and are shown in full beneath it.
- Bookings list service column is width-bounded with ellipsis and a title tooltip.
