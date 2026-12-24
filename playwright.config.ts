import { defineConfig, devices } from '@playwright/test';

const authFile = process.env.E2E_AUTH_FILE ?? 'tests/e2e/.auth/admin.json';
const outputDir = process.env.E2E_OUTPUT_DIR ?? 'tests/e2e/.output';
const baseURL = ( process.env.E2E_BASE_URL ?? 'http://127.0.0.1:8080' ).replace( /\/$/, '' );

export default defineConfig( {
	testDir: 'tests/e2e',
	outputDir: `${ outputDir }/results`,
	// One shared WordPress site and a per-IP rate limiter: specs run strictly in sequence.
	fullyParallel: false,
	workers: 1,
	retries: process.env.CI ? 1 : 0,
	forbidOnly: !! process.env.CI,
	timeout: 60_000,
	expect: { timeout: 10_000 },
	reporter: process.env.CI
		? [ [ 'list' ], [ 'html', { open: 'never', outputFolder: `${ outputDir }/report` } ] ]
		: [ [ 'list' ] ],
	use: {
		baseURL,
		locale: 'en-US',
		timezoneId: 'UTC',
		trace: 'retain-on-failure',
		screenshot: 'only-on-failure',
	},
	projects: [
		{ name: 'setup', testMatch: /auth\.setup\.ts/ },
		{
			name: 'chromium',
			testIgnore: /auth\.setup\.ts/,
			dependencies: [ 'setup' ],
			use: { ...devices[ 'Desktop Chrome' ], storageState: authFile },
		},
	],
} );
