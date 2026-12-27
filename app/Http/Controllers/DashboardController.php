<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Http\Controllers;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\App\Http\Resources\DashboardBookingResource;
use Techimium\SoloBooking\App\Http\Resources\DashboardSummaryResource;
use Techimium\SoloBooking\App\Services\Dashboard\DashboardService;
use Techimium\SoloBooking\Core\Http\Request;
use Techimium\SoloBooking\Core\Http\Response;

/**
 * The dashboard.
 *
 * @since 1.0.0
 */
class DashboardController {

	/**
	 * Computes the figures.
	 *
	 * @since 1.0.0
	 * @var DashboardService
	 */
	private DashboardService $dashboard;

	/**
	 * Constructor.
	 *
	 * @since 1.0.0
	 *
	 * @param DashboardService $dashboard Computes the figures.
	 */
	public function __construct( DashboardService $dashboard ) {
		$this->dashboard = $dashboard;
	}

	/**
	 * Get today's and upcoming bookings.
	 *
	 * @since 1.0.0
	 *
	 * @return Response
	 */
	public function index(): Response {
		return DashboardSummaryResource::make( $this->dashboard->summary() )->response();
	}

	/**
	 * Get bookings and hours per day.
	 *
	 * @since 1.0.0
	 *
	 * @param Request $request The request.
	 * @return Response
	 */
	public function calendar( Request $request ): Response {
		return Response::success( $this->dashboard->calendar( $request->string( 'from' ), $request->string( 'to' ) ) );
	}

	/**
	 * Get the bookings of one day.
	 *
	 * @since 1.0.0
	 *
	 * @param Request $request The request.
	 * @return Response
	 */
	public function day( Request $request ): Response {
		$date = $request->string( 'date' );

		return Response::success(
			[
				'date'     => $date,
				'bookings' => DashboardBookingResource::collection( $this->dashboard->bookingsOn( $date ) ),
			]
		);
	}

	/**
	 * Get new bookings and money received per day.
	 *
	 * @since 1.0.0
	 *
	 * @param Request $request The request.
	 * @return Response
	 */
	public function statistics( Request $request ): Response {
		return Response::success( $this->dashboard->statistics( $request->string( 'range' ), $request->string( 'from' ), $request->string( 'to' ) ) );
	}
}
