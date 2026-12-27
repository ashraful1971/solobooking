## 1. Payments
- [x] 1.1 Derive available methods from `accept_card` / `accept_cash` (fallback: key / true); unit tested
- [x] 1.2 Lazy-load Stripe only on the card step; single method preselected; none = no section
- [x] 1.3 Inline resumable card step; confirmation only on success; `return_url` fallback

## 2. Accessibility and design
- [x] 2.1 Label association, `aria-invalid`, live regions, focus movement, `aria-pressed` slots, radio group with arrow keys
- [x] 2.2 One design system, mobile-first; verified at 390px and 1280px

## 3. i18n and time
- [x] 3.1 Translatable placeholders; `Intl` dates, times, currency from document language
- [x] 3.2 Times per `timezone_mode`, customer-local equivalent when zones differ; unit tested

## 4. Code
- [x] 4.1 TypeScript conversion, dead code removed, lint clean
- [x] 4.2 Browser verification: cash booking end to end, keyboard pass, screenshots
- [ ] 4.3 Card payment against real Stripe (not verifiable offline)
