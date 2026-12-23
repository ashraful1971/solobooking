<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Http\Controllers;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\App\Services\Settings\BookingPage;
use Techimium\SoloBooking\App\Services\Settings\SetupService;
use Techimium\SoloBooking\Core\Http\Response;

/**
 * The Get started checklist.
 *
 * @since 1.0.0
 */
class SetupController {

	/**
	 * Finds or creates the booking page.
	 *
	 * @since 1.0.0
	 * @var BookingPage
	 */
	private BookingPage $page;

	/**
	 * Knows which steps are done.
	 *
	 * @since 1.0.0
	 * @var SetupService
	 */
	private SetupService $setup;

	/**
	 * Constructor.
	 *
	 * @since 1.0.0
	 *
	 * @param BookingPage  $page  Finds or creates the booking page.
	 * @param SetupService $setup Knows which steps are done.
	 */
	public function __construct( BookingPage $page, SetupService $setup ) {
		$this->page  = $page;
		$this->setup = $setup;
	}

	/**
	 * Get the state of each step.
	 *
	 * @since 1.0.0
	 *
	 * @return Response
	 */
	public function show(): Response {
		return Response::success( $this->setup->status() );
	}

	/**
	 * Create the booking page if there is none.
	 *
	 * @since 1.0.0
	 *
	 * @return Response
	 */
	public function bookingPage(): Response {
		return Response::success( $this->page->ensure() );
	}
}
