<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Http\Controllers;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\App\Services\DashboardService;
use Techimium\SoloBooking\Core\Contracts\Request;
use Techimium\SoloBooking\Core\Response;

class DashboardController {

	private DashboardService $dashboard;

	public function __construct( DashboardService $dashboard ) {
		$this->dashboard = $dashboard;
	}

	public function index( Request $request ): Response {
		return Response::create()->json(
			array(
				'success' => true,
				'data'    => $this->dashboard->summary(),
			),
			Response::OK
		);
	}
}
