<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Http\Controllers;

defined( 'ABSPATH' ) || exit;

use DateTimeImmutable;
use Exception;
use Techimium\SoloBooking\App\Http\Requests\PublicBookingRequest;
use Techimium\SoloBooking\App\Http\Requests\StoreBookingRequest;
use Techimium\SoloBooking\App\Models\Booking;
use Techimium\SoloBooking\App\Models\BookingType;
use Techimium\SoloBooking\App\Services\BookingService;
use Techimium\SoloBooking\App\Services\SlotService;
use Techimium\SoloBooking\App\Services\TimezoneService;
use Techimium\SoloBooking\Core\Contracts\Request;
use Techimium\SoloBooking\Core\Log;
use Techimium\SoloBooking\Core\Response;

class BookingController {

	private BookingService $bookingService;
	private TimezoneService $tzService;
	private SlotService $slotService;

	public function __construct( BookingService $bookingService, TimezoneService $tzService, SlotService $slotService ) {
		$this->bookingService = $bookingService;
		$this->tzService      = $tzService;
		$this->slotService    = $slotService;
	}

	public function index( Request $request ): Response {
		$page   = (int) ( $request->page ?? 1 );
		$status = (string) ( $request->status ?? '' );
		$search = trim( (string) ( $request->search ?? '' ) );

		$query = Booking::query();

		if ( '' !== $status && 'all' !== $status ) {
			$query = $query->where( 'status', $status );
		}

		if ( '' !== $search ) {
			$ids = Booking::search( $search );

			// No matches: short-circuit instead of running `WHERE id IN ()`, which is
			// invalid SQL — return the same shape `paginate()` would for zero results.
			if ( empty( $ids ) ) {
				return Response::create()->json(
					array(
						'success' => true,
						'data'    => array(
							'results'      => array(),
							'count'        => 0,
							'total'        => 0,
							'limit'        => 10,
							'current_page' => $page,
							'has_more'     => false,
							'counts'       => Booking::countsByStatus(),
						),
					),
					Response::OK
				);
			}

			$query = $query->where_in( 'id', $ids );
		}

		return Response::create()->json(
			array(
				'success' => true,
				'data'    => array_merge( $query->paginate( $page ), array( 'counts' => Booking::countsByStatus() ) ),
			),
			Response::OK
		);
	}

	public function show( Request $request ): Response {
		$data = Booking::query()->find( (int) $request->id );

		return Response::create()->json(
			array(
				'success' => true,
				'data'    => $data,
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
				'data'    => $booking,
			),
			Response::CREATED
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
				'data'    => $updated,
			),
			Response::OK
		);
	}

	public function destroy( Request $request ): Response {
		Booking::query()->where( 'id', (int) $request->id )->delete();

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
		$month = max( 1, min( 12, $month ) );
		$year  = max( 2020, min( 2100, $year ) );

		$bookingType = BookingType::query()->find( (int) $request->type );

		if ( ! $bookingType ) {
			return Response::create()->json(
				array(
					'success' => false,
					'message' => __( 'Unknown booking type.', 'solo-booking' ),
				),
				Response::NOT_FOUND
			);
		}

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
			$this->bookingService->handleWebhook( $payload, $sig );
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
