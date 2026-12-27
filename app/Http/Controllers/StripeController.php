<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Http\Controllers;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\App\Services\Payment\StripeConnection;
use Techimium\SoloBooking\Core\Http\Response;

/**
 * The Stripe connection.
 *
 * @since 1.0.0
 */
class StripeController {

	/**
	 * Checks and removes the connection.
	 *
	 * @since 1.0.0
	 * @var StripeConnection
	 */
	private StripeConnection $stripe;

	/**
	 * Constructor.
	 *
	 * @since 1.0.0
	 *
	 * @param StripeConnection $stripe Checks and removes the connection.
	 */
	public function __construct( StripeConnection $stripe ) {
		$this->stripe = $stripe;
	}

	/**
	 * Check that the saved secret key works.
	 *
	 * @since 1.0.0
	 *
	 * @return Response
	 */
	public function check(): Response {
		return Response::success( $this->stripe->check() );
	}

	/**
	 * Remove the saved keys.
	 *
	 * @since 1.0.0
	 *
	 * @return Response
	 */
	public function disconnect(): Response {
		$this->stripe->disconnect();

		return Response::success( [], __( 'Stripe is disconnected.', 'solo-booking' ) );
	}
}
