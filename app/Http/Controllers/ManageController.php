<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Http\Controllers;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\App\Services\Booking\CustomerBookingService;
use Techimium\SoloBooking\Core\Http\Request;
use Techimium\SoloBooking\Core\Http\Response;

class ManageController {

	private CustomerBookingService $customers;

	public function __construct( CustomerBookingService $customers ) {
		$this->customers = $customers;
	}

	public function show( Request $request ): Response {
		return Response::create()->json(
			array(
				'success' => true,
				'data'    => $this->customers->view( (string) $request->token ),
			),
			Response::OK
		);
	}

	public function cancel( Request $request ): Response {
		return Response::create()->json(
			array(
				'success' => true,
				'message' => __( 'Your booking has been cancelled.', 'solo-booking' ),
				'data'    => $this->customers->cancel( (string) $request->token ),
			),
			Response::OK
		);
	}
}
