## 1. Implementation
- [ ] 1.1 `ui/src/blocks/booking-form/block.json` (apiVersion 3, name `solo-booking/booking-form`, category widgets, textdomain solo-booking, `supports.html=false`, `editorScript`) and `index.tsx` placeholder edit, `save: () => null`
- [ ] 1.2 Webpack entry so the block builds into `build/blocks/booking-form/` (block.json copied next to its script)
- [ ] 1.3 `RegisterBlocks` hook on `init`: `register_block_type( build path, render_callback → same render as BookingForm shortcode )`; set script translations
- [ ] 1.4 `BookingPage::current()` also matches `has_block( 'solo-booking/booking-form' )`; `ensure()` creates the page with `<!-- wp:solo-booking/booking-form /-->`
- [ ] 1.5 Integration tests: block registered, render output equals shortcode output, block page detected, setup creates block page
- [ ] 1.6 Lint, PHP + UI checks green
