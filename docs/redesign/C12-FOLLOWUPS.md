# Follow-ups collected for C12 (release QA)

- Delete `ui/src/design-system/legacy.css` and the old `--sb-*` alias tokens once no screen uses them. Grep for `.sb-btn` / `.sb-input`.
- Subset the bundled fonts (≈520 KB today).
- Remove `ui/src/components/ui/popover.tsx` and `useAnimatedClose` if they are unused after C5.
- Drop query-builder methods that still have no caller after C5–C8 (C2 review).
- Single source for effective hours: `SlotService`/`SlotGenerator` vs `BusinessHours` (C3 note; the slot path treats blocks as buffered ranges).
- Zero-decimal currencies (JPY…): money is assumed to have 2 minor digits plugin-wide (pre-existing).
- At ≤782px the page header sits ~14–20 px lower than V8 (shell chrome, C1).
- Container queries vs viewport breakpoints for the folded WP menu (C1).
- Bump `SOLO_BOOKING_VERSION` (and the header version) so the C5 `AddServiceTileColor` migration runs on existing 1.0.0 sites, and regenerate the POT.
- Manual reduced-motion + pseudo-locale (long translation) pass across all V8 screens (deferred from C5 task 5.5).
- Bookings (C6 task 6.5) manual checks: 200% browser zoom, an RTL locale, long German labels, and a business timezone that differs from the browser's timezone (agenda dates, week panel, slot picker).
- Clients list: 0.55–1.2 s at 16k distinct clients (4 grouped scans per request); consider caching meta counts or an email_key column if large sites appear (C7 design.md).
- Live Stripe test-mode check (C11 task 4.5): needs real test keys; only stubbed HTTP covered. Release note for the owner.
- Visitor card e2e (C10 task 5.7): `customer-card.spec.ts` with Stripe test keys and webhook forwarding (4242 success, 0002 decline then Retry, deposit wording). Not runnable without keys.
- Visitor form: shared `ui/src/lib/format.ts` (`formatMoney` via `@/lib/money`) still reads `<html lang>`; the visitor formatters take the locale from config. Private font family names (`SoloInter`, `SoloCardo`) are shared with admin tokens; a theme declaring `@font-face` with those names could restyle text (C10 isolation note).
