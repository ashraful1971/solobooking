<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\Tests\Integration;

use Techimium\SoloBooking\App\Constants\BookingSource;
use Techimium\SoloBooking\App\Constants\BookingStatus;
use Techimium\SoloBooking\App\Constants\CancelledBy;
use Techimium\SoloBooking\App\Constants\PaymentMethod;
use Techimium\SoloBooking\App\Constants\PaymentPurpose;
use Techimium\SoloBooking\App\Constants\PaymentStatus;
use Techimium\SoloBooking\App\Hooks\Actions\RegisterPrivacyHooks;
use Techimium\SoloBooking\App\Models\Booking;
use Techimium\SoloBooking\App\Models\BookingType;
use Techimium\SoloBooking\App\Services\Booking\BookingService;
use Techimium\SoloBooking\App\Services\Booking\ManageLinks;
use Techimium\SoloBooking\App\Services\Dashboard\DashboardService;
use Techimium\SoloBooking\App\Services\Schedule\SlotService;
use function Techimium\SoloBooking\app;

/** What a booking keeps as it was when it was made, whatever changes later. */
class BookingRecordTest extends IntegrationTestCase {

	private BookingType $type;

	public function set_up() {
		parent::set_up();
		$this->setOption( 'business_timezone', 'UTC' );
		$this->setOption( 'currency', 'USD' );
		$this->type = $this->createBookingType( [ 'name' => 'Portrait' ] );
		$this->captureMail();
	}

	private function bookByForm( array $overrides = [] ): Booking {
		$result = $this->bookPublicly( $this->publicPayload( $this->type, '10:00:00-11:00:00', array_merge( [ 'payment_method' => PaymentMethod::CASH ], $overrides ) ) );

		return Booking::findOrFail( $result['booking_id'] );
	}

	private function adminPayload( array $overrides = [] ): array {
		return array_merge(
			[
				'booking_type_id' => $this->type->id,
				'name'            => 'Walk-in',
				'phone'           => '555',
				'email'           => 'walkin@example.com',
				'date'            => $this->futureDate(),
				'start_time'      => '10:00',
			],
			$overrides
		);
	}

	public function test_a_deposit_that_covers_the_price_is_a_full_payment(): void {
		$this->type->update( [ 'deposit_amount' => 5000 ] );

		$this->assertSame( PaymentPurpose::FULL, $this->bookByForm()->payment->purpose );
	}

	public function test_a_renamed_service_keeps_its_old_name_on_bookings(): void {
		$this->actAsAdmin();
		$booking = $this->bookByForm();
		$this->type->update( [ 'name' => 'Headshot' ] );

		$this->assertSame( 'Portrait', $this->dispatch( 'GET', "/bookings/{$booking->id}" )->get_data()['data']['service_name'] );
		$this->assertSame( 'Portrait', $this->dispatch( 'GET', '/manage/' . app( ManageLinks::class )->token( $booking ) )->get_data()['data']['service_name'] );
		$this->assertSame( [ $booking->id ], Booking::search( 'portrait' ) );
		$this->assertSame( [], Booking::search( 'headshot' ) );
		$this->assertStringContainsString( 'Portrait', $this->dispatch( 'GET', '/bookings/export' )->get_data()['data']['csv'] );
		$this->assertStringContainsString( 'Portrait', $this->dispatch( 'GET', '/payments/export', [ 'period' => 'last_30_days' ] )->get_data()['data']['csv'] );

		$this->sentMail = [];
		app( BookingService::class )->cancel( $booking->id );
		$this->assertStringContainsString( 'Portrait', $this->sentMail[0]['message'] );
	}

	public function test_amounts_keep_the_currency_they_were_booked_in(): void {
		$this->actAsAdmin();
		$old = $this->bookByForm();
		app( BookingService::class )->markPaid( $old->id );
		$this->setOption( 'currency', 'EUR' );
		app( SlotService::class )->flushCache();
		$new = $this->bookByForm(
			[
				'start_time' => '12:00:00-13:00:00',
				'email'      => $old->email,
			]
		);
		app( BookingService::class )->markPaid( $new->id );

		$this->assertSame( [ 'USD', 'USD' ], [ $old->currency, $old->payment->currency ] );
		$this->assertSame( [ 'EUR', 'EUR' ], [ $new->currency, $new->payment->currency ] );
		$this->assertSame( 'USD', $this->dispatch( 'GET', '/manage/' . app( ManageLinks::class )->token( $old ) )->get_data()['data']['currency'] );

		// Totals cannot add up two currencies, so they count the current one.
		$summary = $this->dispatch( 'GET', '/payments/summary', [ 'period' => 'last_7_days' ] )->get_data()['data'];
		$this->assertSame(
			[
				'amount' => 2000,
				'count'  => 1,
			],
			$summary['received']
		);
		$this->assertSame( 2, $summary['counts']['completed'] );
		$this->assertSame( 2000, app( DashboardService::class )->statistics( 'last_7_days', null, null )['totals']['received'] );
		$this->assertSame( 2000, $this->dispatch( 'GET', '/clients' )->get_data()['data']['results'][0]['total_paid'] );

		$csv = $this->dispatch( 'GET', '/payments/export', [ 'period' => 'last_30_days' ] )->get_data()['data']['csv'];
		$this->assertStringContainsString( 'USD', $csv );
		$this->assertStringContainsString( 'EUR', $csv );

		$this->sentMail = [];
		app( BookingService::class )->cancel( $old->id, true );
		$owner = $this->mailTo( get_option( 'admin_email' ) );
		$this->assertStringContainsString( '20.00', $owner[0]['message'] );
		$this->assertStringNotContainsString( '€', $owner[0]['message'] );
	}

	public function test_the_source_and_who_cancelled_are_kept(): void {
		$this->actAsAdmin();
		$byForm  = $this->bookByForm();
		$byAdmin = $this->bookAsAdmin( $this->adminPayload( [ 'start_time' => '12:00' ] ) );
		$this->assertSame( BookingSource::FORM, $byForm->source );
		$this->assertSame( BookingSource::ADMIN, $byAdmin->source );
		$this->assertNull( $byForm->cancelled_at );

		$this->dispatch( 'POST', '/manage/' . app( ManageLinks::class )->token( $byForm ) . '/cancel', [], $this->publicNonce() );
		$byForm = Booking::find( $byForm->id );
		$this->assertSame( CancelledBy::CUSTOMER, $byForm->cancelled_by );
		$this->assertEqualsWithDelta( time(), strtotime( $byForm->cancelled_at . ' UTC' ), 5 );

		$this->dispatch( 'PATCH', "/bookings/{$byAdmin->id}/cancel" );
		$this->assertSame( CancelledBy::OWNER, Booking::find( $byAdmin->id )->cancelled_by );
	}

	public function test_an_edit_sets_and_clears_the_cancellation(): void {
		$this->actAsAdmin();
		$booking = $this->bookAsAdmin( $this->adminPayload() );

		$this->editAsAdmin( $booking->id, $this->adminPayload( [ 'status' => BookingStatus::CANCELLED ] ) );
		$cancelled = Booking::find( $booking->id );
		$this->assertSame( CancelledBy::OWNER, $cancelled->cancelled_by );
		$this->setTimestamp( 'sb_bookings', $booking->id, 'cancelled_at', '2020-01-01 00:00:00' );

		$this->editAsAdmin(
			$booking->id,
			$this->adminPayload(
				[
					'status' => BookingStatus::CANCELLED,
					'name'   => 'Renamed',
				]
			)
		);
		$this->assertSame( '2020-01-01 00:00:00', Booking::find( $booking->id )->cancelled_at, 'an edit of a cancelled booking keeps the time' );

		$this->editAsAdmin( $booking->id, $this->adminPayload( [ 'status' => BookingStatus::APPROVED ] ) );
		$confirmed = Booking::find( $booking->id );
		$this->assertNull( $confirmed->cancelled_at );
		$this->assertNull( $confirmed->cancelled_by );
	}

	public function test_erasing_a_client_leaves_no_trace_of_them_in_any_table(): void {
		global $wpdb;
		$booking = $this->bookByForm(
			[
				'email' => 'erase.me@example.com',
				'phone' => '5550199',
				'name'  => 'Erika Muster',
			]
		);
		$booking->payment->update(
			[
				'status'         => PaymentStatus::COMPLETED,
				'transaction_id' => 'pi_kept',
			]
		);

		( new RegisterPrivacyHooks() )->eraseData( 'Erase.Me@example.com' );

		foreach ( [ 'sb_bookings', 'sb_payments', 'sb_booking_types', 'sb_options', 'sb_schedule_exceptions' ] as $table ) {
			$rows = (string) wp_json_encode( $wpdb->get_results( "SELECT * FROM {$wpdb->prefix}{$table}" ) ); // phpcs:ignore WordPress.DB
			foreach ( [ 'erase.me', '5550199', 'Muster' ] as $trace ) {
				$this->assertStringNotContainsString( $trace, $rows, $table );
			}
		}
		$payment = Booking::find( $booking->id )->payment;
		$this->assertSame( [ 2000, 'pi_kept' ], [ $payment->amount, $payment->transaction_id ] );
	}

	public function test_a_slot_check_and_a_client_lookup_use_an_index_however_long_the_history(): void {
		global $wpdb;
		$row    = $wpdb->prepare( "(%d, 'Portrait', 'Jane', '1', CONCAT('c', seq.n, '@example.com'), 'USD', 'form', 'UTC', 'approved', NOW() - INTERVAL seq.n HOUR, NOW() - INTERVAL seq.n HOUR, NOW() - INTERVAL seq.n HOUR, NOW() - INTERVAL seq.n HOUR + INTERVAL 30 MINUTE)", $this->type->id );
		$digits = '(SELECT 0 d UNION SELECT 1 UNION SELECT 2 UNION SELECT 3 UNION SELECT 4 UNION SELECT 5 UNION SELECT 6 UNION SELECT 7 UNION SELECT 8 UNION SELECT 9)';
		$select = 'SELECT ' . substr( $row, 1, -1 );
		// phpcs:disable WordPress.DB
		$wpdb->query( "INSERT INTO {$wpdb->prefix}sb_bookings (booking_type_id, service_name, name, phone, email, currency, source, business_tz, status, start_local, end_local, start_utc, end_utc) {$select} FROM (SELECT a.d + 10 * b.d + 100 * c.d + 1000 * e.d + 2 AS n FROM {$digits} a, {$digits} b, {$digits} c, {$digits} e) seq" );
		$this->assertSame( '', $wpdb->last_error );
		$wpdb->query( "ANALYZE TABLE {$wpdb->prefix}sb_bookings" );

		$queries = [];
		$record  = static function ( string $sql ) use ( &$queries ) {
			$queries[] = $sql;
			return $sql;
		};
		add_filter( 'query', $record );
		$start = new \DateTimeImmutable( '+7 days', new \DateTimeZone( 'UTC' ) );
		Booking::isBooked( $start, $start->modify( '+1 hour' ), null, 0, 0 );
		Booking::query()->where( 'email', 'C77@example.com' )->get();
		remove_filter( 'query', $record );

		$plans = [];
		foreach ( preg_grep( '/sb_bookings/', $queries ) as $sql ) {
			$plans[] = $wpdb->get_row( 'EXPLAIN ' . $sql );
		}
		// phpcs:enable
		$this->assertCount( 2, $plans );
		$this->assertSame( [ 'idx_status_end_utc', 'idx_email' ], array_column( $plans, 'key' ) );
		$this->assertLessThan( 50, max( array_map( 'intval', array_column( $plans, 'rows' ) ) ) );
	}
}
