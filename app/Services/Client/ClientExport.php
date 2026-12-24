<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Services\Client;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\App\DTOs\ClientFilters;
use Techimium\SoloBooking\App\Support\BusinessProfile;
use Techimium\SoloBooking\App\Support\Money;
use Techimium\SoloBooking\Core\Support\Csv;

/**
 * The clients CSV.
 *
 * @since 1.0.0
 */
class ClientExport {

	/**
	 * Rows handled per batch.
	 *
	 * @since 1.0.0
	 */
	private const CHUNK = 500;

	/**
	 * Reads clients.
	 *
	 * @since 1.0.0
	 * @var ClientService
	 */
	private ClientService $clients;

	/**
	 * Constructor.
	 *
	 * @since 1.0.0
	 *
	 * @param ClientService $clients Reads clients.
	 */
	public function __construct( ClientService $clients ) {
		$this->clients = $clients;
	}

	/**
	 * Every client the directory matches, in its order.
	 *
	 * @since 1.0.0
	 *
	 * @param ClientFilters $filters What to include.
	 * @return array{filename: string, csv: string, count: int}
	 */
	public function csv( ClientFilters $filters ): array {
		$rows = [];

		// One pass over the grouped query (OFFSET paging re-groups the table per chunk), then
		// the newest records' contact details in batches.
		$groups = $this->clients->directory( $filters, gmdate( 'Y-m-d H:i:s' ) )->get();

		foreach ( array_chunk( $groups, self::CHUNK ) as $batch ) {
			foreach ( $this->clients->rows( $batch ) as $client ) {
				$rows[] = [
					$client->name,
					$client->email,
					$client->phone,
					$client->bookingsCount,
					$this->date( $client->lastBooking ),
					$this->date( $client->nextBooking ),
					Money::toDecimal( $client->totalPaid ),
				];
			}
		}

		return [
			'filename' => 'solo-booking-clients-' . gmdate( 'Y-m-d' ) . '.csv',
			'csv'      => Csv::build( $this->header(), $rows ),
			'count'    => count( $rows ),
		];
	}

	/**
	 * Shorten a local time to the minute.
	 *
	 * @since 1.0.0
	 *
	 * @param string|null $local Local time, Y-m-d H:i:s.
	 * @return string
	 */
	private function date( ?string $local ): string {
		return $local === null ? '' : substr( $local, 0, 16 );
	}

	/**
	 * Get the column titles.
	 *
	 * @since 1.0.0
	 *
	 * @return string[]
	 */
	private function header(): array {
		return [
			__( 'Client', 'solo-booking' ),
			__( 'Email', 'solo-booking' ),
			__( 'Phone', 'solo-booking' ),
			__( 'Bookings', 'solo-booking' ),
			__( 'Last booking', 'solo-booking' ),
			__( 'Next booking', 'solo-booking' ),
			/* translators: %s: currency code, e.g. USD */
			sprintf( __( 'Total paid (%s)', 'solo-booking' ), BusinessProfile::currency() ),
		];
	}
}
