## 1. Data layer
- [x] 1.1 Add @tanstack/react-query, single QueryClient with global mutation error toast
- [x] 1.2 Per-feature query/mutation hooks through `lib/api`; remove raw fetch, useForm, duplicate hooks
- [x] 1.3 Invalidate bookings/dashboard/payments/slots/booking-types/options after mutations

## 2. TypeScript and cleanup
- [x] 2.1 Convert shadcn primitives to TSX; no `any`
- [x] 2.2 Shared Pagination, DataTable, StateViews, ConfirmDialog; admin SlotPicker, WorkingDaysInput
- [x] 2.3 Fix wp-scripts lint errors in admin paths

## 3. Consistency
- [x] 3.1 Translatable route labels, "Settings" naming, `#/options` redirect
- [x] 3.2 Intl-based date/time/money formatting from WP locale
- [x] 3.3 Accept cash switch in Settings -> Payments

## 4. Verification
- [x] 4.1 typecheck, build, lint; browser walk-through of every screen
