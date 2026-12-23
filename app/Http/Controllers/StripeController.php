<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Http\Controllers;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\App\Services\Payment\StripeConnection;
use Techimium\SoloBooking\Core\Http\Request;
use Techimium\SoloBooking\Core\Http\Response;

class StripeController {

	private StripeConnection $stripe;

	public function __construct( StripeConnection $stripe ) {
		$this->stripe = $stripe;
	}

	public function check( Request $request ) {
		return Response::create()->json(
			array(
				'success' => true,
				'data'    => $this->stripe->check(),
			),
			Response::OK
		);
	}

	public function disconnect( Request $request ) {
		$this->stripe->disconnect();

		return Response::create()->json(
			array(
				'success' => true,
				'message' => __( 'Stripe is disconnected.', 'solo-booking' ),
				'data'    => array(),
			),
			Response::OK
		);
	}
}
