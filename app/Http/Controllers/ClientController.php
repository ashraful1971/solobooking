<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Http\Controllers;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\App\Http\Requests\ClientListRequest;
use Techimium\SoloBooking\App\Http\Requests\ClientProfileRequest;
use Techimium\SoloBooking\App\Http\Resources\ClientProfileResource;
use Techimium\SoloBooking\App\Http\Resources\ClientResource;
use Techimium\SoloBooking\App\Services\Client\ClientExport;
use Techimium\SoloBooking\App\Services\Client\ClientService;
use Techimium\SoloBooking\Core\Http\Response;

/**
 * Clients, derived from bookings.
 *
 * @since 1.0.0
 */
class ClientController {

	/**
	 * Reads clients.
	 *
	 * @since 1.0.0
	 * @var ClientService
	 */
	private ClientService $clients;

	/**
	 * Builds the CSV.
	 *
	 * @since 1.0.0
	 * @var ClientExport
	 */
	private ClientExport $export;

	/**
	 * Constructor.
	 *
	 * @since 1.0.0
	 *
	 * @param ClientService $clients Reads clients.
	 * @param ClientExport  $export  Builds the CSV.
	 */
	public function __construct( ClientService $clients, ClientExport $export ) {
		$this->clients = $clients;
		$this->export  = $export;
	}

	/**
	 * List clients.
	 *
	 * @since 1.0.0
	 *
	 * @param ClientListRequest $request The request.
	 * @return Response
	 */
	public function index( ClientListRequest $request ): Response {
		return Response::success( ClientResource::page( $this->clients->list( $request->toDto(), $request->pagination() ) ) );
	}

	/**
	 * Get the CSV.
	 *
	 * @since 1.0.0
	 *
	 * @param ClientListRequest $request The request.
	 * @return Response
	 */
	public function export( ClientListRequest $request ): Response {
		return Response::success( $this->export->csv( $request->toDto() ) );
	}

	/**
	 * Show a client and their history.
	 *
	 * @since 1.0.0
	 *
	 * @param ClientProfileRequest $request The request.
	 * @return Response
	 */
	public function profile( ClientProfileRequest $request ): Response {
		return ClientProfileResource::make( $this->clients->profile( $request->string( 'email' ) ) )->response();
	}
}
