<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Http\Controllers;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\App\Http\Middleware\PublicNonceMiddleware;
use Techimium\SoloBooking\App\Http\Requests\PublicBookingRequest;
use Techimium\SoloBooking\App\Http\Resources\BookingConfirmationResource;
use Techimium\SoloBooking\App\Services\Booking\PublicBookingService;
use Techimium\SoloBooking\Core\Http\Response;

/**
 * The visitor's booking form.
 *
 * @since 1.0.0
 */
class PublicBookingController {

	/**
	 * Books times for visitors.
	 *
	 * @since 1.0.0
	 * @var PublicBookingService
	 */
	private PublicBookingService $bookings;

	/**
	 * Constructor.
	 *
	 * @since 1.0.0
	 *
	 * @param PublicBookingService $bookings Books times for visitors.
	 */
	public function __construct( PublicBookingService $bookings ) {
		$this->bookings = $bookings;
	}

	/**
	 * Book a time.
	 *
	 * @since 1.0.0
	 *
	 * @param PublicBookingRequest $request The request.
	 * @return Response
	 */
	public function store( PublicBookingRequest $request ): Response {
		$confirmation = $this->bookings->book( $request->toDto() );

		return BookingConfirmationResource::make( $confirmation )->response( __( 'Booking has been created', 'solo-booking' ), Response::CREATED );
	}

	/**
	 * Issue a fresh nonce, for forms on cached pages.
	 *
	 * @since 1.0.0
	 *
	 * @return Response
	 */
	public function nonce(): Response {
		return Response::success( [ 'nonce' => wp_create_nonce( PublicNonceMiddleware::ACTION ) ] );
	}
}
