<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Http\Controllers;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\App\Services\ClientService;
use Techimium\SoloBooking\Core\Contracts\Request;
use Techimium\SoloBooking\Core\Response;

class ClientController {

	private ClientService $clients;

	public function __construct( ClientService $clients ) {
		$this->clients = $clients;
	}

	public function index( Request $request ): Response {
		return Response::create()->json(
			array(
				'success' => true,
				'data'    => $this->clients->list( (int) ( $request->page ?? 1 ), trim( (string) ( $request->search ?? '' ) ) ),
			),
			Response::OK
		);
	}

	public function bookings( Request $request ): Response {
		return Response::create()->json(
			array(
				'success' => true,
				'data'    => $this->clients->bookings( trim( (string) ( $request->email ?? '' ) ) ),
			),
			Response::OK
		);
	}
}
