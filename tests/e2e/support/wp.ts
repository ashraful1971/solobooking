import { execFileSync } from 'node:child_process';
import path from 'node:path';

const cli = ( process.env.E2E_WP_CLI ?? 'wp --allow-root' ).trim().split( /\s+/ );
const wpPath = process.env.E2E_WP_PATH ?? '';
const fixtures = path.resolve( __dirname, '../fixtures' );

export function run( args: string[] ): string {
	if ( ! wpPath ) {
		throw new Error( 'Set E2E_WP_PATH to the WordPress root used by the suite.' );
	}
	return execFileSync( cli[ 0 ], [ ...cli.slice( 1 ), `--path=${ wpPath }`, ...args ], {
		encoding: 'utf8',
		stdio: [ 'ignore', 'pipe', 'pipe' ],
	} );
}

function script< T >( file: string, ...args: string[] ): T {
	const output = run( [ 'eval-file', path.join( fixtures, file ), ...args ] );
	const match = output.match( /@@(.*)@@/s );
	if ( ! match ) {
		throw new Error( `No result from ${ file } ${ args.join( ' ' ) }:\n${ output }` );
	}
	return JSON.parse( match[ 1 ] ) as T;
}

export function resetData( mode: 'fixture' | 'fresh' = 'fixture' ): void {
	run( [ 'eval-file', path.join( fixtures, 'reset.php' ), mode ] );
}

export type SetupState =
	| 'start'
	| 'blocked'
	| 'ready'
	| 'empty'
	| 'quiet'
	| 'incomplete-bookings'
	| 'existing-page';

/** Puts the site in one onboarding state (see fixtures/setup-state.php). */
export function setupState( state: SetupState ): void {
	run( [ 'eval-file', path.join( fixtures, 'setup-state.php' ), state ] );
}

/** Trashes the recorded booking page, as an owner would from the Pages screen. */
export function trashBookingPage(): void {
	run( [
		'eval',
		"wp_trash_post( (int) \\Techimium\\SoloBooking\\App\\Models\\Option::get( \\Techimium\\SoloBooking\\App\\Constants\\OptionName::BOOKING_PAGE ) );",
	] );
}

export function clearRateLimits(): void {
	script( 'bookings.php', 'clear-limits' );
}

export function seedBooking( email: string, date: string, time: string, paid = false ) {
	return script< { id: number; manage_url: string } >(
		'bookings.php',
		'seed',
		email,
		date,
		time,
		...( paid ? [ 'paid' ] : [] ),
	);
}

/** A booking that starts `minutesFromNow` minutes from now (negative = already running or finished). */
export function seedBookingAt(
	email: string,
	minutesFromNow: number,
	options: { payment?: 'cash' | 'paid'; status?: string; name?: string } = {},
) {
	return script< { id: number } >(
		'bookings.php',
		'seed-at',
		email,
		String( minutesFromNow ),
		options.payment ?? '-',
		options.status ?? '-',
		...( options.name ? [ options.name ] : [] ),
	);
}

export interface ClientBookingOptions {
	name?: string;
	phone?: string;
	status?: 'approved' | 'pending' | 'cancelled' | 'rejected' | 'expired';
	/** Service name; the first offered service when omitted. */
	service?: string;
	/** Price in cents (the service's price when omitted). */
	price?: number;
	/** Cents received. */
	paid?: number;
	/** Currency it was booked in; the business currency when omitted. */
	currency?: string;
	notes?: string;
}

/** A booking written straight to the table (any status, past or future), for the Clients screen. */
export function seedClientBooking( email: string, minutesFromNow: number, options: ClientBookingOptions = {} ) {
	return script< { id: number; booking_type_id: number } >(
		'bookings.php',
		'seed-client',
		email,
		String( minutesFromNow ),
		JSON.stringify( options ),
	);
}

export function findBooking( email: string ) {
	return script< { id: number; status: string; payment_id: number | null; start_local: string } | null >(
		'bookings.php',
		'find',
		email,
	);
}

/** Updates the payment of the booking with this email (e.g. status, refunded_amount, transaction_id). */
export function updatePayment( email: string, fields: Record< string, string | number | null > ): void {
	run( [
		'eval',
		`$b = \\Techimium\\SoloBooking\\App\\Models\\Booking::query()->where( 'email', ${ JSON.stringify( email ) } )->first(); \\Techimium\\SoloBooking\\App\\Models\\Payment::query()->where( 'id', $b->payment->id )->update( json_decode( ${ JSON.stringify( JSON.stringify( fields ) ) }, true ) ); $b->updatePaidAmount();`,
	] );
}

export function purgeBookings( emailPrefix: string ): void {
	script( 'bookings.php', 'purge', emailPrefix );
}

export function setOption( name: string, value: string ): void {
	run( [
		'eval',
		`\\Techimium\\SoloBooking\\App\\Models\\Option::set( ${ JSON.stringify( name ) }, ${ JSON.stringify( value ) } ); \\Techimium\\SoloBooking\\App\\Models\\Option::written(); \\Techimium\\SoloBooking\\app( \\Techimium\\SoloBooking\\App\\Services\\Schedule\\SlotService::class )->flushCache();`,
	] );
}

export function createPage( title: string, content: string ): number {
	return Number(
		run( [
			'post',
			'create',
			'--post_type=page',
			'--post_status=publish',
			`--post_title=${ title }`,
			`--post_content=${ content }`,
			'--porcelain',
		] ).trim(),
	);
}

export function postContent( postId: number ): string {
	return run( [ 'post', 'get', String( postId ), '--field=post_content' ] );
}

export function deletePage( postId: number ): void {
	run( [ 'post', 'delete', String( postId ), '--force' ] );
}

export function deleteServices( namePrefix: string ): void {
	run( [
		'eval',
		`global $wpdb; $wpdb->query( $wpdb->prepare( "DELETE FROM {$wpdb->prefix}sb_booking_types WHERE name LIKE %s", $wpdb->esc_like( ${ JSON.stringify( namePrefix ) } ) . '%' ) ); \\Techimium\\SoloBooking\\app( \\Techimium\\SoloBooking\\App\\Services\\Schedule\\SlotService::class )->flushCache();`,
	] );
}

export function clearLayoutPreferences(): void {
	run( [ 'eval', `delete_metadata( 'user', 0, 'sb_layout_preferences', '', true );` ] );
}

/** A second administrator, to prove layout preferences are per user. */
export function ensureAdmin( login: string, password: string ): void {
	run( [
		'eval',
		`if ( ! username_exists( ${ JSON.stringify( login ) } ) ) { wp_insert_user( array( 'user_login' => ${ JSON.stringify( login ) }, 'user_pass' => ${ JSON.stringify( password ) }, 'user_email' => ${ JSON.stringify( `${ login }@example.test` ) }, 'role' => 'administrator' ) ); }`,
	] );
}

export function getOption( name: string ): string {
	return run( [
		'eval',
		`echo (string) \\Techimium\\SoloBooking\\App\\Models\\Option::get( ${ JSON.stringify( name ) } );`,
	] );
}

export function deleteScheduleExceptions( titlePart: string ): void {
	run( [
		'eval',
		`global $wpdb; $wpdb->query( $wpdb->prepare( "DELETE FROM {$wpdb->prefix}sb_schedule_exceptions WHERE title LIKE %s", '%' . $wpdb->esc_like( ${ JSON.stringify( titlePart ) } ) . '%' ) ); \\Techimium\\SoloBooking\\app( \\Techimium\\SoloBooking\\App\\Services\\Schedule\\SlotService::class )->flushCache();`,
	] );
}

/** The site-wide visitor form design (C9's option); empty restores the Coast fallback. */
export function setDesign( design: 'coast' | 'bloom' | 'tempo' | '' ): void {
	setOption( 'form_design', design );
}

/** An extra active service for the visitor form; prices in cents. Name it with uniqueName() so cleanSlate removes it. */
export function seedService( service: { name: string; price: number; deposit?: number; duration?: number } ): number {
	return Number(
		run( [
			'eval',
			`echo \\Techimium\\SoloBooking\\App\\Models\\BookingType::create( array( 'name' => ${ JSON.stringify( service.name ) }, 'description' => 'Seeded by the e2e suite', 'price' => ${ service.price }, 'duration' => ${ service.duration ?? 30 }, 'deposit_type' => 'fixed', 'deposit_amount' => ${ service.deposit ?? 0 }, 'buffer_time' => 0, 'active' => 1 ) )->id; \\Techimium\\SoloBooking\\app( \\Techimium\\SoloBooking\\App\\Services\\Schedule\\SlotService::class )->flushCache();`,
		] ).trim(),
	);
}
