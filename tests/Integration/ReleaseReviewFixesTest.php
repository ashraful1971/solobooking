<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\Tests\Integration;

use Stripe\ApiRequestor;
use Stripe\HttpClient\ClientInterface;
use Techimium\SoloBooking\App\Constants\BookingStatus;
use Techimium\SoloBooking\App\Constants\PaymentMethod;
use Techimium\SoloBooking\App\Constants\PaymentStatus;
use Techimium\SoloBooking\App\Hooks\Actions\ExpirePendingBookings;
use Techimium\SoloBooking\App\Models\Booking;
use Techimium\SoloBooking\App\Models\BookingType;
use Techimium\SoloBooking\App\Models\Payment;
use Techimium\SoloBooking\App\Services\Booking\BookingService;
use Techimium\SoloBooking\App\Services\Booking\ReminderService;
use Techimium\SoloBooking\App\Services\Dashboard\DashboardService;
use Techimium\SoloBooking\Core\Exceptions\ValidationException;
use function Techimium\SoloBooking\app;

class ReleaseReviewFixesTest extends IntegrationTestCase {

	public function set_up() {
		parent::set_up();
		$this->setOption( 'business_timezone', 'UTC' );
	}

	public function tear_down() {
		global $wpdb;

		$wpdb->query( "SET time_zone = 'SYSTEM'" );
		ApiRequestor::setHttpClient( null );

		parent::tear_down();
	}

	private function enableCard(): void {
		$this->setOption( 'stripe_publishable_key', 'pk_test_x' );
		$this->setOption( 'stripe_secret_key', 'sk_test_x' );
		$this->setOption( 'stripe_webhook_secret', 'whsec_x' );
	}

	private function booking( array $overrides = [], ?BookingType $type = null ): Booking {
		$type = $type ?? $this->createBookingType();
		$date = $this->futureDate();

		return Booking::create(
			array_merge(
				[
					'booking_type_id' => $type->id,
					'name'            => 'Jane',
					'phone'           => '1',
					'email'           => 'jane@example.com',
					'start_local'     => "$date 10:00:00",
					'end_local'       => "$date 11:00:00",
					'start_utc'       => "$date 10:00:00",
					'end_utc'         => "$date 11:00:00",
					'business_tz'     => 'UTC',
					'amount'          => 5000,
					'status'          => BookingStatus::APPROVED,
				],
				$overrides
			)
		);
	}

	private function payment( string $method, string $status, int $amount = 2000 ): Payment {
		return Payment::create(
			[
				'amount' => $amount,
				'method' => $method,
				'status' => $status,
			]
		);
	}

	// ── Timestamps are UTC whatever the database session timezone ────────────

	public function test_timestamps_are_utc_even_when_the_database_session_is_not(): void {
		global $wpdb;

		$wpdb->query( "SET time_zone = '-06:00'" );

		$booking = $this->booking();
		$payment = $this->payment( PaymentMethod::CASH, PaymentStatus::PENDING );

		$this->assertEqualsWithDelta( time(), strtotime( $booking->created_at . ' UTC' ), 5 );
		$this->assertEqualsWithDelta( time(), strtotime( $payment->updated_at . ' UTC' ), 5 );

		$this->setTimestamp( 'sb_bookings', $booking->id, 'updated_at', '2000-01-01 00:00:00' );
		$booking->update( [ 'name' => 'Renamed' ] );
		$this->assertEqualsWithDelta( time(), strtotime( Booking::find( $booking->id )->updated_at . ' UTC' ), 5 );
	}

	public function test_expiry_ignores_the_database_session_timezone(): void {
		global $wpdb;

		$wpdb->query( "SET time_zone = '-06:00'" );
		$payment = $this->payment( PaymentMethod::STRIPE, PaymentStatus::PENDING );
		$fresh   = $this->booking(
			[
				'status'     => BookingStatus::PENDING,
				'payment_id' => $payment->id,
			]
		);

		( new ExpirePendingBookings() )->handle();

		$this->assertSame( BookingStatus::PENDING, Booking::find( $fresh->id )->status );
	}

	public function test_reminders_ignore_the_database_session_timezone(): void {
		global $wpdb;

		$this->setOption( 'reminder_hours', '24' );
		$this->captureMail();
		$wpdb->query( "SET time_zone = '+10:00'" );

		$start   = gmdate( 'Y-m-d H:i:s', time() + 20 * HOUR_IN_SECONDS );
		$booking = $this->booking(
			[
				'start_local' => $start,
				'start_utc'   => $start,
				'end_local'   => gmdate( 'Y-m-d H:i:s', time() + 21 * HOUR_IN_SECONDS ),
				'end_utc'     => gmdate( 'Y-m-d H:i:s', time() + 21 * HOUR_IN_SECONDS ),
			]
		);
		$this->setTimestamp( 'sb_bookings', $booking->id, 'created_at', gmdate( 'Y-m-d H:i:s', time() - 3 * DAY_IN_SECONDS ) );
		$this->assertSame( 1, app( ReminderService::class )->sendDue() );

		$late = $this->booking(
			[
				'start_local' => $start,
				'start_utc'   => $start,
				'end_local'   => gmdate( 'Y-m-d H:i:s', time() + 21 * HOUR_IN_SECONDS ),
				'end_utc'     => gmdate( 'Y-m-d H:i:s', time() + 21 * HOUR_IN_SECONDS ),
				'email'       => 'late@example.com',
			]
		);
		$this->assertSame( 0, app( ReminderService::class )->sendDue(), 'booked inside the window: created_at must read as now (UTC), not +10h' );
		$this->assertNull( Booking::find( $late->id )->reminder_sent_at );
	}

	public function test_dashboard_counts_todays_activity_under_a_non_utc_session(): void {
		global $wpdb;

		$wpdb->query( "SET time_zone = '+10:00'" );
		$this->booking();
		$this->payment( PaymentMethod::STRIPE, PaymentStatus::COMPLETED, 700 )->update( [ 'paid_at' => gmdate( 'Y-m-d H:i:s' ) ] );

		$days = app( DashboardService::class )->statistics( 'last_7_days', null, null )['days'];

		$this->assertSame( 1, $days[6]['bookings'] );
		$this->assertSame( 700, $days[6]['received'] );
	}

	// ── Expiry only releases unpaid card holds ───────────────────────────────

	public function test_expiry_leaves_admin_pending_and_cash_bookings_alone(): void {
		$adminPending = $this->booking( [ 'status' => BookingStatus::PENDING ] );
		$cash         = $this->booking(
			[
				'status'     => BookingStatus::PENDING,
				'payment_id' => $this->payment( PaymentMethod::CASH, PaymentStatus::PENDING )->id,
			]
		);
		$card         = $this->booking(
			[
				'status'     => BookingStatus::PENDING,
				'payment_id' => $this->payment( PaymentMethod::STRIPE, PaymentStatus::PENDING )->id,
			]
		);
		$old          = gmdate( 'Y-m-d H:i:s', time() - 3600 );
		foreach ( [ $adminPending, $cash, $card ] as $booking ) {
			$this->setTimestamp( 'sb_bookings', $booking->id, 'created_at', $old );
		}

		( new ExpirePendingBookings() )->handle();

		$this->assertSame( BookingStatus::PENDING, Booking::find( $adminPending->id )->status );
		$this->assertSame( BookingStatus::PENDING, Booking::find( $cash->id )->status );
		$this->assertSame( BookingStatus::EXPIRED, Booking::find( $card->id )->status );
	}

	// ── Service change must not invent a payment ─────────────────────────────

	public function test_changing_the_service_does_not_mark_an_unpaid_booking_as_paid(): void {
		$type    = $this->createBookingType();
		$other   = $this->createBookingType(
			[
				'price'          => 1000,
				'deposit_amount' => 100,
			]
		);
		$payload = [
			'booking_type_id' => $type->id,
			'name'            => 'Walk-in',
			'phone'           => '555',
			'email'           => 'walkin@example.com',
			'date'            => $this->futureDate(),
			'start_time'      => '10:00',
		];

		$service = app( BookingService::class );
		$booking = $this->bookAsAdmin( array_merge( $payload, [ 'payment_status' => 'unpaid' ] ) );
		$this->assertSame( 0, $booking->paid_amount );

		$repriced = $this->editAsAdmin( $booking->id, array_merge( $payload, [ 'booking_type_id' => $other->id ] ) );

		$this->assertSame( 1000, $repriced->amount );
		$this->assertSame( 0, $repriced->paid_amount );
	}

	// ── Past cancellations do not email the customer ─────────────────────────

	public function test_cancelling_a_past_booking_does_not_email_the_customer(): void {
		$this->captureMail();
		$past = gmdate( 'Y-m-d H:i:s', time() - 2 * HOUR_IN_SECONDS );
		$end  = gmdate( 'Y-m-d H:i:s', time() - HOUR_IN_SECONDS );
		$old  = $this->booking(
			[
				'start_local' => $past,
				'start_utc'   => $past,
				'end_local'   => $end,
				'end_utc'     => $end,
			]
		);
		$next = $this->booking(
			[
				'start_local' => gmdate( 'Y-m-d H:i:s', time() + DAY_IN_SECONDS ),
				'start_utc'   => gmdate( 'Y-m-d H:i:s', time() + DAY_IN_SECONDS ),
				'end_local'   => gmdate( 'Y-m-d H:i:s', time() + DAY_IN_SECONDS + 3600 ),
				'end_utc'     => gmdate( 'Y-m-d H:i:s', time() + DAY_IN_SECONDS + 3600 ),
			]
		);

		app( BookingService::class )->cancel( $old->id );
		$this->assertCount( 0, $this->mailTo( 'jane@example.com' ) );

		app( BookingService::class )->cancel( $next->id );
		$this->assertCount( 1, $this->mailTo( 'jane@example.com' ) );
	}

	public function test_the_owner_is_told_when_a_self_cancelled_booking_had_a_deposit_to_refund(): void {
		$this->captureMail();
		$payment = $this->payment( PaymentMethod::STRIPE, PaymentStatus::COMPLETED, 2000 );
		$paid    = $this->booking(
			[
				'payment_id'  => $payment->id,
				'paid_amount' => 2000,
			]
		);
		$unpaid  = $this->booking(
			[
				'start_utc'   => gmdate( 'Y-m-d 12:00:00', strtotime( '+4 days' ) ),
				'start_local' => gmdate( 'Y-m-d 12:00:00', strtotime( '+4 days' ) ),
				'end_utc'     => gmdate( 'Y-m-d 13:00:00', strtotime( '+4 days' ) ),
				'end_local'   => gmdate( 'Y-m-d 13:00:00', strtotime( '+4 days' ) ),
			]
		);

		app( BookingService::class )->cancel( $paid->id, true );
		app( BookingService::class )->cancel( $unpaid->id, true );

		$owner = $this->mailTo( get_option( 'admin_email' ) );
		$this->assertCount( 2, $owner );
		$this->assertStringContainsString( '20.00', $owner[0]['message'] );
		$this->assertStringContainsString( 'refund', strtolower( $owner[0]['message'] ) );
		$this->assertStringNotContainsString( 'refund', strtolower( $owner[1]['message'] ) );
	}

	// ── Stripe minimum charge ────────────────────────────────────────────────

	public function test_a_card_payable_below_the_stripe_minimum_is_refused_cleanly_at_booking_time(): void {
		$this->enableCard();
		$type = $this->createBookingType(
			[
				'price'          => 1000,
				'deposit_amount' => 30,
			]
		);

		try {
			$this->bookPublicly(
				[
					'booking_type_id' => $type->id,
					'name'            => 'Jane',
					'phone'           => '1',
					'email'           => 'jane@example.com',
					'date'            => $this->futureDate(),
					'start_time'      => '10:00:00-11:00:00',
					'payment_method'  => PaymentMethod::STRIPE,
				]
			);
			$this->fail( 'Expected a ValidationException.' );
		} catch ( ValidationException $e ) {
			$this->assertSame( 0, Booking::query()->count() );
		}
	}

	// ── The PaymentIntent is recorded when it is created ─────────────────────

	public function test_the_payment_intent_id_is_stored_and_the_intent_is_tagged_with_the_site(): void {
		$this->enableCard();
		$requests = [];
		ApiRequestor::setHttpClient(
			new class( $requests ) implements ClientInterface {
				public array $seen;

				public function __construct( array &$seen ) {
					$this->seen = &$seen;
				}

				public function request( $method, $absUrl, $headers, $params, $hasFile ) {
					$this->seen[] = [ $headers, $params ];

					return [ '{"id":"pi_created","object":"payment_intent","client_secret":"pi_created_secret"}', 200, [] ];
				}
			}
		);
		$type = $this->createBookingType();

		$result = $this->bookPublicly(
			[
				'booking_type_id' => $type->id,
				'name'            => 'Jane',
				'phone'           => '1',
				'email'           => 'jane@example.com',
				'date'            => $this->futureDate(),
				'start_time'      => '10:00:00-11:00:00',
				'payment_method'  => PaymentMethod::STRIPE,
			]
		);

		$booking = Booking::find( $result['booking_id'] );
		$this->assertSame( 'pi_created', $booking->payment->transaction_id );
		$this->assertSame( 'pi_created_secret', $result['client_secret'] );

		$site = substr( hash( 'sha256', home_url() ), 0, 12 );
		$this->assertSame( $site, $requests[0][1]['metadata']['sb_site'] );
		$this->assertStringContainsString( $site, implode( ' ', $requests[0][0] ) );
	}

	// ── Dashboard revenue nets out partial refunds ───────────────────────────

	public function test_revenue_subtracts_partial_refunds(): void {
		$payment = Payment::create(
			[
				'amount'          => 2000,
				'method'          => PaymentMethod::STRIPE,
				'status'          => PaymentStatus::COMPLETED,
				'paid_at'         => gmdate( 'Y-m-d H:i:s' ),
				'refunded_amount' => 500,
			]
		);

		$this->assertSame( 1500, app( DashboardService::class )->statistics( 'last_7_days', null, null )['totals']['received'] );
		$this->assertSame( PaymentStatus::COMPLETED, Payment::find( $payment->id )->status );
	}
}
