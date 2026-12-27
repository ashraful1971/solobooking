<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Http\Controllers;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\App\Http\Resources\ManagedBookingResource;
use Techimium\SoloBooking\App\Services\Booking\CustomerBookingService;
use Techimium\SoloBooking\Core\Http\Response;

/**
 * The card payment of the client's own booking.
 *
 * @since 1.0.0
 */
class ManagePaymentController {

	/**
	 * Checks and ends the payment.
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
	 * @param CustomerBookingService $customers Checks and ends the payment.
	 */
	public function __construct( CustomerBookingService $customers ) {
		$this->customers = $customers;
	}

	/**
	 * Record the payment if it has arrived, and show the booking.
	 *
	 * @since 1.0.0
	 *
	 * @param string $token Taken from the URL.
	 * @return Response
	 */
	public function store( string $token ): Response {
		return ManagedBookingResource::make( $this->customers->syncPayment( $token ) )->response();
	}

	/**
	 * Leave the checkout and free the time.
	 *
	 * @since 1.0.0
	 *
	 * @param string $token Taken from the URL.
	 * @return Response
	 */
	public function destroy( string $token ): Response {
		return ManagedBookingResource::make( $this->customers->abandonPayment( $token ) )->response();
	}
}
