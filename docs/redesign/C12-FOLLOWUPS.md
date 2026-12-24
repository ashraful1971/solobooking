# Follow-ups collected for C12 (release QA)

Status after `v8-release-qa` (details and reasons in `openspec/changes/v8-release-qa/design.md`).

- Done — Delete `ui/src/design-system/legacy.css` and the old `--sb-*` alias tokens.
- Done — Subset the bundled fonts (≈579 KB → 240 KB, `bin/subset-fonts.sh`).
- Done — Remove `ui/src/components/ui/popover.tsx` and `useAnimatedClose` (and other unused components).
- Done — Drop query-builder methods with no caller (`order_by_nulls_last`, `sumBy`).
- Done — Single source for effective hours: `SlotService` reads `BusinessHours::sources()`.
- Deferred — Zero-decimal currencies (JPY…): unsupported currencies are now refused by the server.
- Done — Phone header offset: matches V8 once the concept's 32 px simulated admin bar is accounted for; the phone header buttons and title wrap were fixed in `PageHeader` (V8's compact phone rules).
- Deferred — Container queries for the folded WP menu: viewport breakpoints kept; overflow tested at 961/1024/1200.
- Superseded — The plugin is unreleased, so it ships as 1.0.0 with the new columns in the `Create*` migrations and no upgrade path; POT regenerated.
- Done — Reduced-motion and pseudo-locale pass across all V8 screens (`tests/e2e/admin-qa.spec.ts`).
- Done — 200% zoom, RTL, long labels and business vs browser time zone (`admin-qa.spec.ts`); real German wording deferred.
- Deferred — Clients list speed at 16k distinct clients (D12).
- Deferred to the owner — Live Stripe test-mode check (needs test keys).
- Deferred to the owner — Visitor card e2e with Stripe test keys and webhook forwarding.
- Deferred — `lib/format.ts` locale source and shared private font family names (low risk, see design.md).
