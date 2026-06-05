<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Http\Controllers;

use DateTimeImmutable;
use Exception;
use Techimium\SoloBooking\App\Http\Requests\PublicBookingRequest;
use Techimium\SoloBooking\App\Http\Requests\StoreBookingRequest;
use Techimium\SoloBooking\App\Models\Booking;
use Techimium\SoloBooking\App\Models\BookingType;
use Techimium\SoloBooking\App\Models\Option;
use Techimium\SoloBooking\App\Services\BookingService;
use Techimium\SoloBooking\App\Services\SlotGenerator;
use Techimium\SoloBooking\App\Services\TimezoneService;
use Techimium\SoloBooking\Core\Contracts\Request;
use Techimium\SoloBooking\Core\Log;
use Techimium\SoloBooking\Core\Response;

class BookingController {

	private BookingService $bookingService;
	private TimezoneService $tzService;

	public function __construct( BookingService $bookingService, TimezoneService $tzService ) {
		$this->bookingService = $bookingService;
		$this->tzService      = $tzService;
	}

	public function index( Request $request ): Response {
		$page = (int) ( $request->page ?? 1 );

		return Response::create()->json(
			array(
				'success' => true,
				'data'    => Booking::query()->paginate( $page ),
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

	/**
	 * @return Response|\WP_REST_Response
	 */
	public function book( Request $request ) {
		$data   = ( new PublicBookingRequest() )->validate( $request->get_body() );
		$result = $this->bookingService->createFromPublic( $data );

		if ( $result['client_secret'] !== null ) {
			return rest_ensure_response( array( 'client_secret' => $result['client_secret'] ) );
		}

		return Response::create()->json(
			array(
				'success' => true,
				'message' => __( 'Booking has been created', 'solo-booking' ),
				'data'    => array( 'booking_id' => $result['booking_id'] ),
			),
			Response::CREATED
		);
	}

	public function availability_slots( Request $request ): Response {
		$now   = new DateTimeImmutable( 'now', $this->tzService->getBusinessTimezone() );
		$month = (int) ( $request->month ?? $now->format( 'n' ) );
		$year  = (int) ( $request->year ?? $now->format( 'Y' ) );

		$bookingType = BookingType::query()->find( (int) $request->type );

		$cacheKey = "sb_slots_{$bookingType->id}_{$year}_{$month}";
		$cached   = get_transient( $cacheKey );

		if ( $cached !== false ) {
			return Response::create()->json(
				array(
					'success' => true,
					'data'    => $cached,
				),
				Response::OK
			);
		}

		$defaultAvailability = array_fill_keys(
			array( 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday' ),
			array(
				array(
					'start' => '09:00:00',
					'end'   => '21:00:00',
				),
			)
		);

		$availability       = json_decode( Option::get( 'availability' ) ?? '', true ) ?? $defaultAvailability;
		$customAvailability = json_decode( Option::get( 'custom_availability' ) ?? '', true ) ?? array();
		$bookedSlots        = Booking::getBookedSlotsForMonth( $month, $year );
		$buffer             = (int) ( Option::get( 'buffer_after' ) ?? 0 );
		$minNotice          = (int) ( Option::get( 'min_notice' ) ?? 1 );
		$maxAdvance         = (int) ( Option::get( 'max_advance' ) ?? 30 );

		$slots = new SlotGenerator(
			$availability,
			$customAvailability,
			$bookingType->duration,
			$buffer,
			$month,
			$year,
			$bookedSlots,
			$this->tzService,
			$minNotice,
			$maxAdvance
		);
		$data  = $slots->generateMonthlySlots() ?? array();

		set_transient( $cacheKey, $data, 5 * MINUTE_IN_SECONDS );

		return Response::create()->json(
			array(
				'success'       => true,
				'data'          => $data,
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
			return Response::create()->json( array( 'message' => 'Invalid signature.' ), 400 );
		} catch ( \UnexpectedValueException $e ) {
			return Response::create()->json( array( 'message' => 'Invalid payload.' ), 400 );
		} catch ( Exception $e ) {
			Log::error( 'Webhook error: ' . $e->getMessage() );
			return Response::create()->json( array( 'message' => 'Internal error.' ), 500 );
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
