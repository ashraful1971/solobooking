<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Http\Controllers;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\App\Http\Requests\ClientListRequest;
use Techimium\SoloBooking\App\Http\Requests\ClientProfileRequest;
use Techimium\SoloBooking\App\Services\Client\ClientExport;
use Techimium\SoloBooking\App\Services\Client\ClientService;
use Techimium\SoloBooking\Core\Http\Request;
use Techimium\SoloBooking\Core\Http\Response;

class ClientController {

	private ClientService $clients;

	private ClientExport $clientExport;

	public function __construct( ClientService $clients, ClientExport $clientExport ) {
		$this->clients      = $clients;
		$this->clientExport = $clientExport;
	}

	public function index( Request $request ): Response {
		return $this->ok( $this->clients->list( ( new ClientListRequest() )->validate( $request->all() ) ) );
	}

	public function export( Request $request ): Response {
		return $this->ok( $this->clientExport->csv( ( new ClientListRequest() )->validate( $request->all() ) ) );
	}

	public function profile( Request $request ): Response {
		$valid = ( new ClientProfileRequest() )->validate( $request->all() );

		return $this->ok( $this->clients->profile( (string) $valid['email'] ) );
	}

	private function ok( array $data ): Response {
		return Response::create()->json(
			array(
				'success' => true,
				'data'    => $data,
			),
			Response::OK
		);
	}
}
