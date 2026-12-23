<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Http\Controllers;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\App\Services\Settings\BookingPage;
use Techimium\SoloBooking\App\Services\Settings\SetupService;
use Techimium\SoloBooking\Core\Http\Request;
use Techimium\SoloBooking\Core\Http\Response;

class SetupController {

	private BookingPage $page;
	private SetupService $setup;

	public function __construct( BookingPage $page, SetupService $setup ) {
		$this->page  = $page;
		$this->setup = $setup;
	}

	public function show( Request $request ): Response {
		return Response::create()->json(
			array(
				'success' => true,
				'data'    => $this->setup->status(),
			),
			Response::OK
		);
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
