<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Http\Controllers;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\App\Http\Resources\ManagedBookingResource;
use Techimium\SoloBooking\App\Services\Booking\CustomerBookingService;
use Techimium\SoloBooking\Core\Http\Response;

/**
 * The client's own booking, opened with the link from their email.
 *
 * @since 1.0.0
 */
class ManageController {

	/**
	 * Shows and cancels the booking behind a link.
	 *
	 * @since 1.0.0
	 * @var CustomerBookingService
	 */
	private CustomerBookingService $customers;

	/**
	 * Constructor.
	 *
	 * @since 1.0.0
	 *
	 * @param CustomerBookingService $customers Shows and cancels the booking behind a link.
	 */
	public function __construct( CustomerBookingService $customers ) {
		$this->customers = $customers;
	}

	/**
	 * Show the booking.
	 *
	 * @since 1.0.0
	 *
	 * @param string $token Taken from the URL.
	 * @return Response
	 */
	public function show( string $token ): Response {
		return ManagedBookingResource::make( $this->customers->view( $token ) )->response();
	}

	/**
	 * Cancel the booking.
	 *
	 * @since 1.0.0
	 *
	 * @param string $token Taken from the URL.
	 * @return Response
	 */
	public function cancel( string $token ): Response {
		return ManagedBookingResource::make( $this->customers->cancel( $token ) )->response( __( 'Your booking has been cancelled.', 'solo-booking' ) );
	}
}
