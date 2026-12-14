## 1. Implementation
- [ ] 1.1 `Support/EmailTemplates`: kinds (constants), default subject/message per kind (translatable, matching today's wording), `subject(kind, vars)`, `message(kind, vars)`, placeholder replacement
- [ ] 1.2 `OptionService`: allow `email_{kind}_subject|message`; subject sanitized one line (max 200), message `sanitize_textarea_field` (max 2000)
- [ ] 1.3 `BookingMailer` + views use EmailTemplates for the four customer emails; message rendered escaped with `nl2br`
- [ ] 1.4 Options GET exposes the defaults so the UI can show them as placeholders
- [ ] 1.5 UI: Email content section in Notifications (select, subject, message, placeholder hint, reset)
- [ ] 1.6 Unit tests for rendering; integration tests for custom/default/escaped mail and sanitizing
- [ ] 1.7 Lint, PHP + UI checks green
