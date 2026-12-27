// Route paths without their screens, so non-UI code (menu sync, tests) can use them cheaply.
export const SCREEN_PATHS = [
	'/dashboard',
	'/bookings',
	'/clients',
	'/booking_types',
	'/payments',
	'/settings',
] as const;

// Old admin-menu URL (#/options) keeps working.
export const legacyRedirects: Record< string, string > = { '/options': '/settings' };
