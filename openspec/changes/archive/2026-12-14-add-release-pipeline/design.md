## Decisions

- The build runs in a temp copy so the dev `vendor/` and `ui/node_modules` are never touched.
- Zip verification lives in `build-release.sh` itself, so CI and local builds share one gate.
- WP-CLI `make-pot` does not scan `.ts`/`.tsx`; `make-pot.sh` stages the tree with TypeScript
  type-stripped to `.js`/`.jsx` and maps references back. Line numbers for TS files can differ
  slightly from source after type stripping.
- POT freshness ignores `POT-Creation-Date`, which changes on every run.
- Stripe's bundled tests and `/bin`, `/dist` are excluded via `.distignore`.
