## ADDED Requirements

### Requirement: Forwarded client IP is the proxy-appended entry
Behind `SOLO_BOOKING_TRUSTED_PROXY`, rate limiting SHALL use the right-most `X-Forwarded-For` entry.

#### Scenario: Spoofed header
- **WHEN** a client sends `X-Forwarded-For: 1.2.3.4` and the proxy appends the real address
- **THEN** the real address is rate limited
