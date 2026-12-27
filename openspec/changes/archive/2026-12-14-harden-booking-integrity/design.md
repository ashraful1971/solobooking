## Decisions

- **Pending payment row for card bookings.** The webhook needs the expected amount; deriving
  it from the booking type breaks if the type is edited between booking and payment. The row
  created with the booking stores what is owed and is the single source for amount checks.
  Currency is the `currency` option (no per-booking currency column exists).
- **Buffer is part of a booking's occupancy.** A booking occupies `[start, end + buffer)`
  where buffer is its own type's buffer (else global `buffer_after`). Two bookings collide
  when occupancies overlap, so the check uses each existing booking's own buffer (joined from
  its type) and the new booking's. Time-off blocks are not buffered.
- **Cache version, not key deletion.** `SlotService::flushCache()` writes a new
  `sb_slots_version` option; cache keys embed it. Stale transients are never read and expire.
- **OR semantics.** `(w1 AND w2) OR (o1) OR (o2)`; this is the previous precedence made
  explicit and fixes `WHERE OR ...` when only OR conditions exist.
- **Error exposure.** Message shown only for `ValidationException`, 4xx exceptions thrown by
  plugin code, and the 503 lock timeout; Stripe SDK exceptions are always generic.
- **Cron.** A custom `sb_five_minutes` schedule is registered by the hook's constructor so it
  exists on every request. Sites scheduled hourly are corrected on next activation.
