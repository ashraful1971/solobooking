<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Http\Controllers;

defined( 'ABSPATH' ) || exit;

use DateTimeImmutable;
use Exception;
use Techimium\SoloBooking\App\Exceptions\ValidationException;
use Techimium\SoloBooking\App\Http\Requests\PublicBookingRequest;
use Techimium\SoloBooking\App\Http\Requests\StoreBookingRequest;
use Techimium\SoloBooking\App\Models\Booking;
use Techimium\SoloBooking\App\Models\BookingType;
use Techimium\SoloBooking\App\Models\Option;
use Techimium\SoloBooking\App\Services\BookingService;
use Techimium\SoloBooking\App\Services\SlotService;
use Techimium\SoloBooking\App\Services\StripeWebhookHandler;
use Techimium\SoloBooking\App\Services\TimezoneService;
use Techimium\SoloBooking\Core\Contracts\Request;
use Techimium\SoloBooking\Core\Log;
use Techimium\SoloBooking\Core\QueryBuilder;
use Techimium\SoloBooking\Core\Response;
use Techimium\SoloBooking\Support\Csv;
use Techimium\SoloBooking\Support\Money;

class BookingController {

	private BookingService $bookingService;
	private StripeWebhookHandler $webhookHandler;
	private TimezoneService $tzService;
	private SlotService $slotService;

	public function __construct( BookingService $bookingService, StripeWebhookHandler $webhookHandler, TimezoneService $tzService, SlotService $slotService ) {
		$this->bookingService = $bookingService;
		$this->webhookHandler = $webhookHandler;
		$this->tzService      = $tzService;
		$this->slotService    = $slotService;
	}

	public function index( Request $request ): Response {
		$page = (int) ( $request->page ?? 1 );

		return Response::create()->json(
			array(
				'success' => true,
				'data'    => array_merge( $this->filteredQuery( $request )->with( 'payment' )->paginate( $page ), array( 'counts' => Booking::countsByStatus() ) ),
			),
			Response::OK
		);
	}

	public function export( Request $request ): Response {
		$currency = Option::get( 'currency' ) ?: 'USD';
		$bookings = $this->filteredQuery( $request )->with( array( 'payment', 'bookingType' ) )->order_by( 'id', 'ASC' )->get();

		$rows = array();
		foreach ( $bookings as $booking ) {
			$payment = $booking->payment;
			$rows[]  = array(
				$booking->id,
				$booking->bookingType ? $booking->bookingType->name : '',
				$booking->name,
				$booking->email,
				$booking->phone,
				substr( $booking->start_local, 0, 10 ),
				substr( $booking->start_local, 11, 5 ),
				substr( $booking->end_local, 11, 5 ),
				$booking->business_tz,
				$booking->status,
				$currency,
				Money::toDecimal( (int) $booking->amount ),
				Money::toDecimal( (int) $booking->paid_amount ),
				$payment ? $payment->method : '',
				$payment ? $payment->status : '',
				$booking->description,
				$booking->created_at,
			);
		}

		$header = array(
			__( 'Booking ID', 'solo-booking' ),
			__( 'Service', 'solo-booking' ),
			__( 'Customer', 'solo-booking' ),
			__( 'Email', 'solo-booking' ),
			__( 'Phone', 'solo-booking' ),
			__( 'Date', 'solo-booking' ),
			__( 'Start', 'solo-booking' ),
			__( 'End', 'solo-booking' ),
			__( 'Timezone', 'solo-booking' ),
			__( 'Status', 'solo-booking' ),
			__( 'Currency', 'solo-booking' ),
			__( 'Price', 'solo-booking' ),
			__( 'Paid', 'solo-booking' ),
			__( 'Payment method', 'solo-booking' ),
			__( 'Payment status', 'solo-booking' ),
			__( 'Notes', 'solo-booking' ),
			__( 'Booked at (UTC)', 'solo-booking' ),
		);

		return Response::create()->json(
			array(
				'success' => true,
				'data'    => array(
					'filename' => 'solo-booking-bookings-' . gmdate( 'Y-m-d' ) . '.csv',
					'csv'      => Csv::build( $header, $rows ),
				),
			),
			Response::OK
		);
	}

	private function filteredQuery( Request $request ): QueryBuilder {
		$status = (string) ( $request->status ?? '' );
		$search = trim( (string) ( $request->search ?? '' ) );

		$query = Booking::query();

		if ( '' !== $status && 'all' !== $status ) {
			$query = $query->where( 'status', $status );
		}

		if ( '' !== $search ) {
			$query = $query->where_in( 'id', Booking::search( $search ) );
		}

		return $query;
	}

	public function show( Request $request ): Response {
		return Response::create()->json(
			array(
				'success' => true,
				'data'    => Booking::query()->with( 'payment' )->findOrFail( (int) $request->id ),
			),
			Response::OK
		);
	}

	public function store( Request $request ): Response {
		$data    = ( new StoreBookingRequest() )->validate( $request->get_body() );
		$booking = $this->bookingService->createFromAdmin( $data );

		return Response::create()->json(
			array(
				'success' => true,
				'message' => __( 'Booking has been created', 'solo-booking' ),
				'data'    => Booking::query()->with( 'payment' )->findOrFail( $booking->id ),
			),
			Response::CREATED
		);
	}

	public function mark_paid( Request $request ): Response {
		$booking = $this->bookingService->markPaid( (int) $request->id );

		return Response::create()->json(
			array(
				'success' => true,
				'message' => __( 'Payment has been marked as received', 'solo-booking' ),
				'data'    => Booking::query()->with( 'payment' )->findOrFail( $booking->id ),
			),
			Response::OK
		);
	}

	public function update( Request $request ): Response {
		$id      = (int) $request->id;
		$data    = ( new StoreBookingRequest() )->validate( $request->get_body() );
		$updated = $this->bookingService->updateFromAdmin( $id, $data );

		return Response::create()->json(
			array(
				'success' => true,
				'message' => __( 'Booking has been updated', 'solo-booking' ),
				'data'    => Booking::query()->with( 'payment' )->findOrFail( $updated->id ),
			),
			Response::OK
		);
	}

	public function destroy( Request $request ): Response {
		$this->bookingService->delete( (int) $request->id );

		return Response::create()->json(
			array(
				'success' => true,
				'message' => __( 'Booking has been deleted', 'solo-booking' ),
				'data'    => array(),
			),
			Response::OK
		);
	}

	public function cancel( Request $request ): Response {
		$this->bookingService->cancel( (int) $request->id );

		return Response::create()->json(
			array(
				'success' => true,
				'message' => __( 'Booking has been cancelled', 'solo-booking' ),
				'data'    => array(),
			),
			Response::OK
		);
	}

	public function book( Request $request ): Response {
		$data   = ( new PublicBookingRequest() )->validate( $request->get_body() );
		$result = $this->bookingService->createFromPublic( $data );

		return Response::create()->json(
			array(
				'success' => true,
				'message' => __( 'Booking has been created', 'solo-booking' ),
				'data'    => array(
					'booking_id'    => $result['booking_id'],
					'client_secret' => $result['client_secret'],
				),
			),
			Response::CREATED
		);
	}

	public function nonce( Request $request ): Response {
		return Response::create()->json(
			array(
				'success' => true,
				'data'    => array( 'nonce' => wp_create_nonce( 'solo_booking_public' ) ),
			),
			Response::OK
		);
	}

	public function availability_slots( Request $request ): Response {
		$now   = new DateTimeImmutable( 'now', $this->tzService->getBusinessTimezone() );
		$month = (int) ( $request->month ?? $now->format( 'n' ) );
		$year  = (int) ( $request->year ?? $now->format( 'Y' ) );

		return $this->slotsResponse( BookingType::find( (int) $request->type ), $month, $year );
	}

	public function admin_slots( Request $request ): Response {
		$now = new DateTimeImmutable( 'now', $this->tzService->getBusinessTimezone() );

		if ( null === $request->month ) {
			$year  = (int) $now->format( 'Y' );
			$month = (int) $now->format( 'n' );
		} elseif ( preg_match( '/^(\d{4})-(\d{2})$/', (string) $request->month, $parts ) ) {
			$year  = (int) $parts[1];
			$month = (int) $parts[2];
		} else {
			throw new ValidationException( esc_html__( 'Month must be in YYYY-MM format.', 'solo-booking' ) );
		}

		return $this->slotsResponse( BookingType::find( (int) $request->booking_type_id ), $month, $year );
	}

	private function slotsResponse( ?BookingType $bookingType, int $month, int $year ): Response {
		if ( ! $bookingType ) {
			return Response::create()->json(
				array(
					'success' => false,
					'message' => __( 'Unknown service.', 'solo-booking' ),
				),
				Response::NOT_FOUND
			);
		}

		$month = max( 1, min( 12, $month ) );
		$year  = max( 2020, min( 2100, $year ) );

		return Response::create()->json(
			array(
				'success'       => true,
				'data'          => $this->slotService->getMonthlySlots( $bookingType, $month, $year ),
				'business_tz'   => $this->tzService->getBusinessTimezone()->getName(),
				'timezone_mode' => $this->tzService->getMode(),
			),
			Response::OK
		);
	}

	public function webhook( Request $request ): Response {
		$payload = file_get_contents( 'php://input' );
		$sig     = $request->header( 'Stripe-Signature' );
		$sig     = is_array( $sig ) ? ( $sig[0] ?? '' ) : (string) ( $sig ?? '' );

		try {
			$this->webhookHandler->handle( $payload, $sig );
		} catch ( \Stripe\Exception\SignatureVerificationException $e ) {
			return Response::create()->json( array( 'message' => __( 'Invalid signature.', 'solo-booking' ) ), 400 );
		} catch ( \UnexpectedValueException $e ) {
			return Response::create()->json( array( 'message' => __( 'Invalid payload.', 'solo-booking' ) ), 400 );
		} catch ( Exception $e ) {
			Log::error( 'Webhook error: ' . $e->getMessage() );
			return Response::create()->json( array( 'message' => __( 'Internal error.', 'solo-booking' ) ), 500 );
		}

		return Response::create()->json(
			array(
				'success' => true,
				'message' => __( 'Webhook processed', 'solo-booking' ),
			),
			Response::OK
		);
	}
}
