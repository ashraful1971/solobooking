import { defineConfig, devices } from '@playwright/test';

// Visual tooling for the Coast V8 redesign — not part of `npm run e2e`.
// regression.spec.ts: opt-in screenshot baselines (`npm run visual:regress`).
// compare.spec.ts: plugin vs design-concepts/coast-v8 side-by-side report (`npm run visual:compare`).
const authFile = process.env.E2E_AUTH_FILE ?? 'tests/e2e/.auth/admin.json';
const baseURL = ( process.env.E2E_BASE_URL ?? 'http://127.0.0.1:8080' ).replace( /\/$/, '' );

export default defineConfig( {
	testDir: 'tests/visual',
	outputDir: 'tests/visual/.output/results',
	snapshotPathTemplate: 'tests/visual/baselines/{arg}{ext}',
	fullyParallel: false,
	workers: 1,
	timeout: 120_000,
	expect: { toHaveScreenshot: { maxDiffPixelRatio: 0.01, animations: 'disabled', caret: 'hide' } },
	reporter: [ [ 'list' ] ],
	use: {
		baseURL,
		locale: 'en-US',
		timezoneId: 'UTC',
		deviceScaleFactor: 1,
	},
	projects: [
		{ name: 'setup', testDir: 'tests/e2e', testMatch: /auth\.setup\.ts/ },
		{
			name: 'visual',
			dependencies: [ 'setup' ],
			use: { ...devices[ 'Desktop Chrome' ], deviceScaleFactor: 1, storageState: authFile },
		},
	],
} );
