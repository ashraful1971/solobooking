## Why
The admin panel mixed raw `fetch`, a hand-rolled `useForm` hook, duplicated hooks/components, untyped
shadcn primitives and English-only date/currency formatting. A solo owner should get one consistent,
fast admin with clear loading, error and empty states.

## What Changes
- All admin server calls go through the single API client and TanStack Query (one `QueryClient`);
  mutations invalidate the queries they affect.
- Admin code in `ui/src` is TypeScript with no `any`; shadcn primitives converted.
- Duplicate hooks/components removed (`useFetchBookingTypes`, `useFetchOption`, `useForm`, admin
  `CalenderInput`, three pagination copies).
- Dates, times and money are formatted with `Intl` using the WP locale (`<html lang>`).
- Menu/route labels translatable; "Options" is now "Settings" (route `/settings`, `#/options` redirects).
- Settings → Payments gains an "Accept cash (pay at appointment)" switch bound to option `accept_cash`.

## Impact
- Specs: `admin-bookings` (modified), `admin-settings` (new).
- Code: `ui/src/**` except `ui/src/frontend/**`; new dependency `@tanstack/react-query`.
- Backend follow-ups (not in this change): admin menu label/URL "Options" -> "Settings", `accept_cash` option.
