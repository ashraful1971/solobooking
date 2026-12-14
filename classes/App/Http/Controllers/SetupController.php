<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Http\Controllers;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\App\Services\BookingPage;
use Techimium\SoloBooking\Core\Contracts\Request;
use Techimium\SoloBooking\Core\Response;

class SetupController {

	private BookingPage $page;

	public function __construct( BookingPage $page ) {
		$this->page = $page;
	}

	public function bookingPage( Request $request ): Response {
		return Response::create()->json(
			array(
				'success' => true,
				'data'    => $this->page->ensure(),
			),
			Response::OK
		);
	}
}
