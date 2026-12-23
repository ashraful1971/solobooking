<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Http\Controllers;

defined( 'ABSPATH' ) || exit;

use DateTimeImmutable;
use Exception;
use Techimium\SoloBooking\App\Http\Requests\BookingFiltersRequest;
use Techimium\SoloBooking\App\Http\Requests\BookingScheduleRequest;
use Techimium\SoloBooking\App\Http\Requests\NextSlotRequest;
use Techimium\SoloBooking\App\Http\Requests\PublicBookingRequest;
use Techimium\SoloBooking\App\Http\Requests\StoreBookingRequest;
use Techimium\SoloBooking\App\Models\Booking;
use Techimium\SoloBooking\App\Models\BookingType;
use Techimium\SoloBooking\App\Services\Booking\BookingExport;
use Techimium\SoloBooking\App\Services\Booking\BookingScheduleService;
use Techimium\SoloBooking\App\Services\Booking\BookingService;
use Techimium\SoloBooking\App\Services\Booking\ManageLinks;
use Techimium\SoloBooking\App\Services\Payment\StripeWebhookHandler;
use Techimium\SoloBooking\App\Services\Schedule\SlotService;
use Techimium\SoloBooking\App\Services\Schedule\TimezoneService;
use Techimium\SoloBooking\App\Support\Period;
use Techimium\SoloBooking\Core\Exceptions\ValidationException;
use Techimium\SoloBooking\Core\Http\Request;
use Techimium\SoloBooking\Core\Http\Response;
use Techimium\SoloBooking\Core\Support\Log;

class BookingController {

	private BookingService $bookingService;
	private BookingExport $bookingExport;
	private StripeWebhookHandler $webhookHandler;
	private TimezoneService $tzService;
	private SlotService $slotService;
	private BookingScheduleService $scheduleService;
	private ManageLinks $manageLinks;

	public function __construct( BookingService $bookingService, StripeWebhookHandler $webhookHandler, TimezoneService $tzService, SlotService $slotService, BookingExport $bookingExport, BookingScheduleService $scheduleService, ManageLinks $manageLinks ) {
		$this->scheduleService = $scheduleService;
		$this->bookingService = $bookingService;
		$this->webhookHandler = $webhookHandler;
		$this->tzService      = $tzService;
		$this->slotService    = $slotService;
		$this->bookingExport  = $bookingExport;
		$this->manageLinks    = $manageLinks;
	}

	public function index( Request $request ): Response {
		$form    = new BookingFiltersRequest();
		$filters = $form->filters( $request->all() );
		$paging  = $form->paging( $request->all() );
		$located = null === $paging['locate'] ? null : Booking::pageOf( $paging['locate'], $filters, $paging['per_page'] );
		$today   = Period::preset( 'today', $this->tzService );

		return Response::create()->json(
			array(
				'success' => true,
				'data'    => array_merge(
					Booking::query()
						->filtered( $filters )
						->with( array( 'payment', 'bookingType' ) )
						->paginate( $located ?? $paging['page'], $paging['per_page'] ),
					array(
						'today'   => $today->startDate(),
						'summary' => Booking::agendaSummary( $filters->nowUtc, $today ),
					)
				),
			),
			Response::OK
		);
	}

	public function export( Request $request ): Response {
		return Response::create()->json(
			array(
				'success' => true,
				'data'    => $this->bookingExport->csv( ( new BookingFiltersRequest() )->filters( $request->all() ) ),
			),
			Response::OK
		);
	}

	public function schedule( Request $request ): Response {
		$data = ( new BookingScheduleRequest() )->validate( $request->all() );

		return Response::create()->json(
			array(
				'success' => true,
				'data'    => array_merge(
					array(
						'from'  => $data['from'],
						'to'    => $data['to'],
						'today' => Period::preset( 'today', $this->tzService )->startDate(),
					),
					$this->scheduleService->forPeriod( Period::between( $data['from'], $data['to'], $this->tzService ) )
				),
			),
			Response::OK
		);
	}

	public function show( Request $request ): Response {
		return Response::create()->json(
			array(
				'success' => true,
				'data'    => $this->detail( (int) $request->id ),
			),
			Response::OK
		);
	}

	private function detail( int $id ): Booking {
		return Booking::query()->with( array( 'payment', 'bookingType' ) )->findOrFail( $id );
	}

	public function store( Request $request ): Response {
		$data    = ( new StoreBookingRequest() )->validate( $request->get_body() );
		$booking = $this->bookingService->createFromAdmin( $data );

		return Response::create()->json(
			array(
				'success' => true,
				'message' => __( 'Booking has been created', 'solo-booking' ),
				'data'    => $this->detail( $booking->id ),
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
				'data'    => $this->detail( $booking->id ),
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
				'data'    => $this->detail( $updated->id ),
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
					'status'        => $result['status'],
					// Re-read so a seed already written by the confirmation email is reused.
					'manage_token'  => $this->manageLinks->token( Booking::findOrFail( (int) $result['booking_id'] ) ),
					'start_utc'     => $result['start_utc'],
					'end_utc'       => $result['end_utc'],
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

		$exclude = (int) ( $request->exclude_booking_id ?? 0 );

		return $this->slotsResponse( BookingType::find( (int) $request->booking_type_id ), $month, $year, $exclude > 0 ? $exclude : null );
	}

	public function next_slot( Request $request ): Response {
		$data        = ( new NextSlotRequest() )->validate( $request->all() );
		$bookingType = BookingType::find( (int) $data['booking_type_id'] );

		if ( ! $bookingType ) {
			return $this->unknownService();
		}

		$exclude = (int) ( $data['exclude_booking_id'] ?? 0 );

		return Response::create()->json(
			array(
				'success' => true,
				'data'    => array( 'date' => $this->slotService->nextAvailableDate( $bookingType, $data['after'], $exclude > 0 ? $exclude : null ) ),
			),
			Response::OK
		);
	}

	private function unknownService(): Response {
		return Response::create()->json(
			array(
				'success' => false,
				'message' => __( 'Unknown service.', 'solo-booking' ),
			),
			Response::NOT_FOUND
		);
	}

	private function slotsResponse( ?BookingType $bookingType, int $month, int $year, ?int $excludeBookingId = null ): Response {
		if ( ! $bookingType ) {
			return $this->unknownService();
		}

		$month = max( 1, min( 12, $month ) );
		$year  = max( 2020, min( 2100, $year ) );

		return Response::create()->json(
			array(
				'success'       => true,
				'data'          => $this->slotService->getMonthlySlots( $bookingType, $month, $year, $excludeBookingId ),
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
