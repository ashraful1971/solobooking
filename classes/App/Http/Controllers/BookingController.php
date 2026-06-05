<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Http\Controllers;

use Exception;
use Techimium\SoloBooking\App\Http\Requests\PublicBookingRequest;
use Techimium\SoloBooking\App\Http\Requests\StoreBookingRequest;
use Techimium\SoloBooking\App\Models\Booking;
use Techimium\SoloBooking\App\Models\BookingType;
use Techimium\SoloBooking\App\Models\Option;
use Techimium\SoloBooking\App\Services\BookingService;
use Techimium\SoloBooking\App\Services\SlotGenerator;
use Techimium\SoloBooking\Core\Contracts\Request;
use Techimium\SoloBooking\Core\Response;

class BookingController {

	/** @var BookingService */
	private $bookingService;

	public function __construct( BookingService $bookingService ) {
		$this->bookingService = $bookingService;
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
		$id   = (int) $request->id;
		$data = ( new StoreBookingRequest() )->validate( $request->get_body() );

		$bookingType   = BookingType::query()->find( (int) $data['booking_type_id'] );
		$startEndArray = explode( '-', $data['start_time'] );

		if ( count( $startEndArray ) > 1 ) {
			[$startTime, $endTime] = $startEndArray;
			$slotStart             = \DateTimeImmutable::createFromFormat( 'Y-m-d H:i:s', $data['date'] . ' ' . $startTime );
			$slotEnd               = \DateTimeImmutable::createFromFormat( 'Y-m-d H:i:s', $data['date'] . ' ' . $endTime );

			if ( Booking::isBooked( $slotStart, $slotStart->modify( "+{$bookingType->duration} minute" ) ) ) {
				throw new Exception( 'This time slot is already booked.', 409 );
			}

			$data['start_time'] = $slotStart->format( 'H:i' );
			$data['end_time']   = $slotEnd->format( 'H:i' );
		}

		$data['amount']      = $bookingType->price;
		$data['paid_amount'] = $bookingType->price == 0
			? 0
			: ( $bookingType->deposit_type === 'fixed'
				? $bookingType->deposit_amount
				: $bookingType->deposit_amount * $bookingType->price / 100 );

		Booking::query()->where( 'id', $id )->update( $data );

		return Response::create()->json(
			array(
				'success' => true,
				'message' => __( 'Booking has been updated', 'solo-booking' ),
				'data'    => $data,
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
		$month       = (int) ( $request->month ?? gmdate( 'n' ) );
		$year        = (int) ( $request->year ?? gmdate( 'Y' ) );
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

		$slots = new SlotGenerator( $availability, $customAvailability, $bookingType->duration, 0, $month, $year, $bookedSlots );
		$data  = $slots->generateMonthlySlots() ?? array();

		set_transient( $cacheKey, $data, 5 * MINUTE_IN_SECONDS );

		return Response::create()->json(
			array(
				'success' => true,
				'data'    => $data,
			),
			Response::OK
		);
	}

	public function webhook( Request $request ): Response {
		$payload   = file_get_contents( 'php://input' );
		$signature = $request->header( 'Stripe-Signature' );

		$this->bookingService->handleWebhook( $payload, $signature );

		return Response::create()->json(
			array(
				'success' => true,
				'message' => __( 'Webhook processed', 'solo-booking' ),
			),
			Response::OK
		);
	}
}
