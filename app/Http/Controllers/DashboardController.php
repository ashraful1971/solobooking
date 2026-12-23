<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Http\Controllers;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\App\Services\Dashboard\DashboardService;
use Techimium\SoloBooking\Core\Http\Request;
use Techimium\SoloBooking\Core\Http\Response;

class DashboardController {

	private DashboardService $dashboard;

	public function __construct( DashboardService $dashboard ) {
		$this->dashboard = $dashboard;
	}

	public function index( Request $request ): Response {
		return $this->respond( $this->dashboard->summary() );
	}

	public function calendar( Request $request ): Response {
		return $this->respond( $this->dashboard->calendar( (string) ( $request->from ?? '' ), (string) ( $request->to ?? '' ) ) );
	}

	public function day( Request $request ): Response {
		return $this->respond( $this->dashboard->day( (string) ( $request->date ?? '' ) ) );
	}

	public function statistics( Request $request ): Response {
		return $this->respond(
			$this->dashboard->statistics(
				null !== $request->range ? (string) $request->range : null,
				null !== $request->from ? (string) $request->from : null,
				null !== $request->to ? (string) $request->to : null
			)
		);
	}

	private function respond( array $data ): Response {
		return Response::create()->json(
			array(
				'success' => true,
				'data'    => $data,
			),
			Response::OK
		);
	}
}
