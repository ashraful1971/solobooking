## REMOVED Requirements

### Requirement: Setup status
**Reason**: Setup moved to its own read endpoint with a richer shape; `GET /dashboard` no longer embeds `setup`.
**Migration**: See `admin-onboarding` requirements "Setup status endpoint" and "Publishing reuses or creates exactly one page" (the block, not the shortcode, is the content of a newly created page, per `customer-booking-form`).
